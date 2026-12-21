import { describe, expect, it } from "vitest";
import { batchSchema, centreSchema, inviteManagerSchema, updateManagerSchema, updateProfileSchema } from "@/lib/validation/admin";
import { normalizeIndianMobile } from "@/lib/validation/common";

describe("normalizeIndianMobile", () => {
  it.each([
    ["9812345678", "+919812345678"],
    ["98123 45678", "+919812345678"],
    ["+91 98123-45678", "+919812345678"],
    ["09812345678", "+919812345678"],
    ["919812345678", "+919812345678"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeIndianMobile(input)).toBe(expected);
  });

  it.each(["12345", "5812345678", "+1 415 555 0100", "98123456789", ""])("rejects %s", (input) => {
    expect(normalizeIndianMobile(input)).toBeNull();
  });
});

describe("centreSchema", () => {
  it("upper-cases the code and turns empty optional fields into null", () => {
    const result = centreSchema.parse({ code: " c01 ", name: "Salt Lake Dojo", pincode: "", phone: "", email: "" });
    expect(result).toMatchObject({ code: "C01", pincode: null, phone: null, email: null, status: "active" });
  });

  it("normalises the centre phone", () => {
    expect(centreSchema.parse({ code: "C02", name: "Behala", phone: "98000 00002" }).phone).toBe("+919800000002");
  });

  it("rejects a bad PIN code and a bad code", () => {
    const result = centreSchema.safeParse({ code: "C 01", name: "X Dojo", pincode: "01234" });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["code", "pincode"]));
  });
});

describe("batchSchema", () => {
  const base = { centre_id: "c0000000-0000-4000-8000-000000000001", name: "Juniors Evening" };

  it("accepts a batch with schedules and coerces numbers", () => {
    const result = batchSchema.parse({
      ...base,
      capacity: "30",
      mentor_id: "",
      schedules: [{ weekday: "2", start_time: "17:30", end_time: "18:30" }],
    });
    expect(result.capacity).toBe(30);
    expect(result.mentor_id).toBeNull();
    expect(result.schedules[0].weekday).toBe(2);
  });

  it("treats an empty capacity as no limit", () => {
    expect(batchSchema.parse({ ...base, capacity: "" }).capacity).toBeNull();
  });

  it("rejects a class that ends before it starts", () => {
    const result = batchSchema.safeParse({ ...base, schedules: [{ weekday: 1, start_time: "19:00", end_time: "18:00" }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["schedules", 0, "end_time"]);
  });

  it("rejects the same class listed twice", () => {
    const slot = { weekday: 3, start_time: "06:30", end_time: "07:45" };
    const result = batchSchema.safeParse({ ...base, schedules: [slot, slot] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("This class is listed twice.");
  });
});

describe("manager schemas", () => {
  it("requires at least one centre when inviting", () => {
    const result = inviteManagerSchema.safeParse({
      email: "Coach@Example.com",
      full_name: "Ravi Kumar",
      title: "Instructor",
      centre_ids: [],
    });
    expect(result.success).toBe(false);
  });

  it("lower-cases the invite email", () => {
    const result = inviteManagerSchema.parse({
      email: " Coach@Example.com ",
      full_name: "Ravi Kumar",
      title: "Mentor",
      centre_ids: ["c0000000-0000-4000-8000-000000000001"],
    });
    expect(result.email).toBe("coach@example.com");
  });

  it("rejects an empty update", () => {
    expect(updateManagerSchema.safeParse({}).success).toBe(false);
  });
});

describe("updateProfileSchema", () => {
  it("trims the name and normalises the mobile number", () => {
    expect(updateProfileSchema.parse({ full_name: "  Demo Admin ", phone: "98123 45678" })).toEqual({ full_name: "Demo Admin", phone: "+919812345678" });
  });

  it("asks for a mobile number when it is left empty or missing", () => {
    const message = (input: unknown) => updateProfileSchema.safeParse(input).error?.issues.find((i) => i.path[0] === "phone")?.message;
    expect(message({ full_name: "Demo Admin", phone: "" })).toBe("Enter your mobile number.");
    expect(message({ full_name: "Demo Admin", phone: "   " })).toBe("Enter your mobile number.");
    expect(message({ full_name: "Demo Admin" })).toBe("Enter your mobile number.");
  });

  it("asks for a name and a real mobile number", () => {
    const result = updateProfileSchema.safeParse({ full_name: " ", phone: "12345" });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((i) => i.path.join(".")) ?? [];
    expect(fields).toEqual(expect.arrayContaining(["full_name", "phone"]));
    expect(result.error?.issues.find((i) => i.path[0] === "phone")?.message).toBe("Enter a 10-digit Indian mobile number.");
  });
});
