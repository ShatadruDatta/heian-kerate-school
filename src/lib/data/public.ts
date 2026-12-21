import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { todayIST } from "@/lib/dates";
import { GALLERY_COLUMNS, galleryItemFromRow, type GalleryItem } from "@/lib/gallery";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Website reads. They run as an anonymous visitor (no cookies), so row-level security shows only
 * active centres and batches, and they're cached for a few minutes. Admin changes to centres and
 * batches call revalidateTag("website").
 */

function visitorClient() {
  const env = publicEnv();
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type WebsiteSlot = { weekday: number; start_time: string; end_time: string };
export type WebsiteBatch = {
  id: string;
  name: string;
  ageGroup: string | null;
  skillLevel: string | null;
  capacity: number | null;
  instructor: string | null;
  slots: WebsiteSlot[];
};
export type WebsiteCentre = {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  mapUrl: string | null;
  batches: WebsiteBatch[];
};
export type WebsiteInstructor = {
  id: string;
  name: string;
  title: string;
  rank: string | null;
  qualifications: string | null;
  bio: string | null;
  centres: string[];
};

export type WebsiteData = { centres: WebsiteCentre[]; instructors: WebsiteInstructor[]; unavailable: boolean };

export async function getWebsiteData(): Promise<WebsiteData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("website");
  try {
    return await loadWebsiteData();
  } catch (error) {
    // Builds without a database (CI) and short outages render the pages with a notice instead
    // of failing; the entry refreshes within minutes.
    console.error("Website data unavailable", error instanceof Error ? error.message : error);
    return { centres: [], instructors: [], unavailable: true };
  }
}

async function loadWebsiteData(): Promise<WebsiteData> {
  const supabase = visitorClient();
  const [centres, instructors] = await Promise.all([
    supabase
      .from("centres")
      .select(
        "id, code, name, address_line, city, pincode, phone, email, map_url, batches(id, name, age_group, skill_level, capacity, mentor_id, batch_schedules(weekday, start_time, end_time))",
      )
      .eq("status", "active")
      .order("code"),
    supabase.rpc("website_instructors"),
  ]);
  if (centres.error) throw new Error(`Couldn't load centres: ${centres.error.message}`);

  const people = (instructors.data ?? []).map((row) => ({
    id: row.user_id,
    name: row.full_name,
    title: row.title,
    rank: row.rank_title,
    qualifications: row.qualifications,
    bio: row.bio,
    centres: row.centres ?? [],
  }));
  const nameById = new Map(people.map((p) => [p.id, p.name]));

  return {
    unavailable: false,
    instructors: people,
    centres: centres.data
      .map((centre) => ({
        id: centre.id,
        code: centre.code,
        name: centre.name,
        address: centre.address_line,
        city: centre.city,
        pincode: centre.pincode,
        phone: centre.phone,
        email: centre.email,
        mapUrl: centre.map_url,
        batches: centre.batches
          .map((batch) => ({
            id: batch.id,
            name: batch.name,
            ageGroup: batch.age_group,
            skillLevel: batch.skill_level,
            capacity: batch.capacity,
            instructor: batch.mentor_id ? (nameById.get(batch.mentor_id) ?? null) : null,
            slots: [...batch.batch_schedules].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time)),
          }))
          .sort((a, b) => (a.slots[0]?.start_time ?? "").localeCompare(b.slots[0]?.start_time ?? "")),
      })),
  };
}

/**
 * The public gallery, newest first. Cached like the rest of the website; uploads and removals call
 * revalidateTag("gallery").
 */
export async function getWebsiteGallery(): Promise<{ items: GalleryItem[]; unavailable: boolean }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("gallery");
  try {
    const { data, error } = await visitorClient()
      .from("gallery_items")
      .select(GALLERY_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(`Couldn't load the gallery: ${error.message}`);
    const url = publicEnv().NEXT_PUBLIC_SUPABASE_URL;
    return { items: data.map((row) => galleryItemFromRow(row, url)), unavailable: false };
  } catch (error) {
    console.error("Gallery unavailable", error instanceof Error ? error.message : error);
    return { items: [], unavailable: true };
  }
}

/** Today's date for public pages (upcoming events), refreshed hourly. */
export async function websiteToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return todayIST();
}

/** URL-friendly centre code: "DD" -> "dd". */
export const centreSlug = (code: string) => code.toLowerCase();
