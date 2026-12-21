export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      attendance_records: {
        Row: {
          marked_at: string;
          marked_by: string | null;
          organization_id: string;
          session_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          marked_at?: string;
          marked_by?: string | null;
          organization_id?: string;
          session_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          student_id: string;
        };
        Update: {
          marked_at?: string;
          marked_by?: string | null;
          organization_id?: string;
          session_id?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_records_marked_by_fkey";
            columns: ["marked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_records_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_records_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "attendance_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance_sessions: {
        Row: {
          batch_id: string;
          centre_id: string;
          created_at: string;
          end_time: string;
          id: string;
          organization_id: string;
          saved_at: string | null;
          saved_by: string | null;
          session_date: string;
          start_time: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          batch_id: string;
          centre_id: string;
          created_at?: string;
          end_time: string;
          id?: string;
          organization_id?: string;
          saved_at?: string | null;
          saved_by?: string | null;
          session_date: string;
          start_time: string;
          updated_at?: string;
        };
        Update: {
          batch_id?: string;
          centre_id?: string;
          created_at?: string;
          end_time?: string;
          id?: string;
          organization_id?: string;
          saved_at?: string | null;
          saved_by?: string | null;
          session_date?: string;
          start_time?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_sessions_batch_id_centre_id_fkey";
            columns: ["batch_id", "centre_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id", "centre_id"];
          },
          {
            foreignKeyName: "attendance_sessions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_sessions_saved_by_fkey";
            columns: ["saved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          context: Json | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: number;
          new_data: Json | null;
          old_data: Json | null;
          organization_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          context?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          organization_id?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          context?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          organization_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      batch_schedules: {
        Row: {
          batch_id: string;
          end_time: string;
          id: string;
          organization_id: string;
          start_time: string;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          batch_id: string;
          end_time: string;
          id?: string;
          organization_id?: string;
          start_time: string;
          weekday: number;
        };
        Update: {
          batch_id?: string;
          end_time?: string;
          id?: string;
          organization_id?: string;
          start_time?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "batch_schedules_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "batch_schedules_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      batches: {
        Row: {
          age_group: string | null;
          capacity: number | null;
          centre_id: string;
          created_at: string;
          id: string;
          mentor_id: string | null;
          name: string;
          organization_id: string;
          skill_level: string | null;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          age_group?: string | null;
          capacity?: number | null;
          centre_id: string;
          created_at?: string;
          id?: string;
          mentor_id?: string | null;
          name: string;
          organization_id?: string;
          skill_level?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          age_group?: string | null;
          capacity?: number | null;
          centre_id?: string;
          created_at?: string;
          id?: string;
          mentor_id?: string | null;
          name?: string;
          organization_id?: string;
          skill_level?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "batches_centre_id_fkey";
            columns: ["centre_id"];
            isOneToOne: false;
            referencedRelation: "centres";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "batches_mentor_id_fkey";
            columns: ["mentor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "batches_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      centres: {
        Row: {
          address_line: string;
          city: string;
          code: string;
          created_at: string;
          email: string | null;
          id: string;
          map_url: string | null;
          name: string;
          organization_id: string;
          phone: string | null;
          pincode: string | null;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address_line?: string;
          city?: string;
          code: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          map_url?: string | null;
          name: string;
          organization_id?: string;
          phone?: string | null;
          pincode?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          address_line?: string;
          city?: string;
          code?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          map_url?: string | null;
          name?: string;
          organization_id?: string;
          phone?: string | null;
          pincode?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "centres_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          batch_id: string;
          centre_id: string;
          created_at: string;
          created_by: string | null;
          end_date: string | null;
          end_reason: string | null;
          id: string;
          organization_id: string;
          start_date: string;
          status: Database["public"]["Enums"]["enrollment_status"];
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          batch_id: string;
          centre_id: string;
          created_at?: string;
          created_by?: string | null;
          end_date?: string | null;
          end_reason?: string | null;
          id?: string;
          organization_id?: string;
          start_date?: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
          student_id: string;
          updated_at?: string;
        };
        Update: {
          batch_id?: string;
          centre_id?: string;
          created_at?: string;
          created_by?: string | null;
          end_date?: string | null;
          end_reason?: string | null;
          id?: string;
          organization_id?: string;
          start_date?: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_batch_id_centre_id_fkey";
            columns: ["batch_id", "centre_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id", "centre_id"];
          },
          {
            foreignKeyName: "enrollments_centre_id_fkey";
            columns: ["centre_id"];
            isOneToOne: false;
            referencedRelation: "centres";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      gallery_items: {
        Row: {
          album: Database["public"]["Enums"]["gallery_album"];
          caption: string | null;
          consent_confirmed: boolean;
          content_type: string;
          created_at: string;
          created_by: string | null;
          id: string;
          media: Database["public"]["Enums"]["gallery_media"];
          organization_id: string;
          size_bytes: number;
          storage_path: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          album: Database["public"]["Enums"]["gallery_album"];
          caption?: string | null;
          consent_confirmed: boolean;
          content_type: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          media: Database["public"]["Enums"]["gallery_media"];
          organization_id?: string;
          size_bytes: number;
          storage_path: string;
          title: string;
        };
        Update: {
          album?: Database["public"]["Enums"]["gallery_album"];
          caption?: string | null;
          consent_confirmed?: boolean;
          content_type?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          media?: Database["public"]["Enums"]["gallery_media"];
          organization_id?: string;
          size_bytes?: number;
          storage_path?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gallery_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gallery_items_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      guardians: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          organization_id: string;
          phone: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: string;
          organization_id?: string;
          phone: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          organization_id?: string;
          phone?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "guardians_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "guardians_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_outbox: {
        Row: {
          attempts: number;
          channel: Database["public"]["Enums"]["notification_channel"];
          created_at: string;
          id: string;
          idempotency_key: string;
          last_error: string | null;
          locked_until: string | null;
          max_attempts: number;
          next_attempt_at: string;
          organization_id: string;
          payload: NonNullable<Json>;
          provider_message_id: string | null;
          recipient_address: string;
          recipient_user_id: string | null;
          sent_at: string | null;
          status: Database["public"]["Enums"]["notification_status"];
          template: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          channel: Database["public"]["Enums"]["notification_channel"];
          created_at?: string;
          id?: string;
          idempotency_key: string;
          last_error?: string | null;
          locked_until?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          organization_id?: string;
          payload?: NonNullable<Json>;
          provider_message_id?: string | null;
          recipient_address: string;
          recipient_user_id?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["notification_status"];
          template: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          channel?: Database["public"]["Enums"]["notification_channel"];
          created_at?: string;
          id?: string;
          idempotency_key?: string;
          last_error?: string | null;
          locked_until?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          organization_id?: string;
          payload?: NonNullable<Json>;
          provider_message_id?: string | null;
          recipient_address?: string;
          recipient_user_id?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["notification_status"];
          template?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_outbox_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notification_outbox_recipient_user_id_fkey";
            columns: ["recipient_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      number_sequences: {
        Row: {
          last_value: number;
          organization_id: string;
          period: number;
          scope: string;
        };
        ComputedFields: never;
        Insert: {
          last_value?: number;
          organization_id: string;
          period: number;
          scope: string;
        };
        Update: {
          last_value?: number;
          organization_id?: string;
          period?: number;
          scope?: string;
        };
        Relationships: [
          {
            foreignKeyName: "number_sequences_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          is_active: boolean;
          organization_id: string;
          password_set_at: string | null;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id: string;
          is_active?: boolean;
          organization_id: string;
          password_set_at?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          organization_id?: string;
          password_set_at?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      settings: {
        Row: {
          description: string | null;
          key: string;
          organization_id: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          key: string;
          organization_id: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          description?: string | null;
          key?: string;
          organization_id?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "settings_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_centre_assignments: {
        Row: {
          assigned_by: string | null;
          centre_id: string;
          created_at: string;
          organization_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_by?: string | null;
          centre_id: string;
          created_at?: string;
          organization_id?: string;
          user_id: string;
        };
        Update: {
          assigned_by?: string | null;
          centre_id?: string;
          created_at?: string;
          organization_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "staff_centre_assignments_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_centre_assignments_centre_id_fkey";
            columns: ["centre_id"];
            isOneToOne: false;
            referencedRelation: "centres";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_centre_assignments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_centre_assignments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_profiles: {
        Row: {
          bio: string | null;
          created_at: string;
          organization_id: string;
          photo_path: string | null;
          qualifications: string | null;
          rank_title: string | null;
          show_on_website: boolean;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string | null;
          created_at?: string;
          organization_id?: string;
          photo_path?: string | null;
          qualifications?: string | null;
          rank_title?: string | null;
          show_on_website?: boolean;
          title?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          organization_id?: string;
          photo_path?: string | null;
          qualifications?: string | null;
          rank_title?: string | null;
          show_on_website?: boolean;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "staff_profiles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_guardians: {
        Row: {
          created_at: string;
          guardian_id: string;
          is_primary: boolean;
          organization_id: string;
          relationship: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          guardian_id: string;
          is_primary?: boolean;
          organization_id?: string;
          relationship: string;
          student_id: string;
        };
        Update: {
          created_at?: string;
          guardian_id?: string;
          is_primary?: boolean;
          organization_id?: string;
          relationship?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_guardians_guardian_id_fkey";
            columns: ["guardian_id"];
            isOneToOne: false;
            referencedRelation: "guardians";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_guardians_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_guardians_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      student_medical_info: {
        Row: {
          allergies: string | null;
          conditions: string | null;
          emergency_contact_name: string;
          emergency_contact_phone: string;
          emergency_contact_relationship: string | null;
          organization_id: string;
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allergies?: string | null;
          conditions?: string | null;
          emergency_contact_name: string;
          emergency_contact_phone: string;
          emergency_contact_relationship?: string | null;
          organization_id?: string;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          allergies?: string | null;
          conditions?: string | null;
          emergency_contact_name?: string;
          emergency_contact_phone?: string;
          emergency_contact_relationship?: string | null;
          organization_id?: string;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_medical_info_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_medical_info_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: true;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: {
          address_line: string | null;
          admitted_on: string | null;
          blood_group: string | null;
          city: string | null;
          created_at: string;
          date_of_birth: string;
          email: string | null;
          full_name: string;
          gender: string | null;
          id: string;
          organization_id: string;
          phone: string | null;
          photo_path: string | null;
          pincode: string | null;
          prior_experience: string | null;
          state: string | null;
          status: Database["public"]["Enums"]["student_status"];
          student_code: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_line?: string | null;
          admitted_on?: string | null;
          blood_group?: string | null;
          city?: string | null;
          created_at?: string;
          date_of_birth: string;
          email?: string | null;
          full_name: string;
          gender?: string | null;
          id?: string;
          organization_id?: string;
          phone?: string | null;
          photo_path?: string | null;
          pincode?: string | null;
          prior_experience?: string | null;
          state?: string | null;
          status?: Database["public"]["Enums"]["student_status"];
          student_code?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          address_line?: string | null;
          admitted_on?: string | null;
          blood_group?: string | null;
          city?: string | null;
          created_at?: string;
          date_of_birth?: string;
          email?: string | null;
          full_name?: string;
          gender?: string | null;
          id?: string;
          organization_id?: string;
          phone?: string | null;
          photo_path?: string | null;
          pincode?: string | null;
          prior_experience?: string | null;
          state?: string | null;
          status?: Database["public"]["Enums"]["student_status"];
          student_code?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "students_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          granted_by: string | null;
          organization_id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          granted_by?: string | null;
          organization_id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          granted_by?: string | null;
          organization_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_notifications: {
        Args: {
          p_channels: Database["public"]["Enums"]["notification_channel"][];
          p_lease_seconds?: number;
          p_limit?: number;
        };
        Returns: {
          attempts: number;
          channel: Database["public"]["Enums"]["notification_channel"];
          created_at: string;
          id: string;
          idempotency_key: string;
          last_error: string | null;
          locked_until: string | null;
          max_attempts: number;
          next_attempt_at: string;
          organization_id: string;
          payload: NonNullable<Json>;
          provider_message_id: string | null;
          recipient_address: string;
          recipient_user_id: string | null;
          sent_at: string | null;
          status: Database["public"]["Enums"]["notification_status"];
          template: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "notification_outbox";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      complete_notification: {
        Args: {
          p_error?: string;
          p_id: string;
          p_provider_message_id?: string;
          p_success: boolean;
        };
        Returns: Database["public"]["Enums"]["notification_status"];
      };
      save_attendance: {
        Args: { p_batch_id: string; p_records: Json; p_session_date: string; p_start_time: string };
        Returns: string;
      };
      save_batch: {
        Args: {
          p_age_group: string;
          p_batch_id: string;
          p_capacity: number;
          p_centre_id: string;
          p_mentor_id: string;
          p_name: string;
          p_schedules: Json;
          p_skill_level: string;
          p_status: Database["public"]["Enums"]["record_status"];
        };
        Returns: string;
      };
      set_manager_centres: {
        Args: { p_centre_ids: string[]; p_user_id: string };
        Returns: undefined;
      };
      setup_centre_manager: {
        Args: { p_centre_ids: string[]; p_full_name: string; p_title: string; p_user_id: string };
        Returns: undefined;
      };
      website_instructors: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bio: string;
          centres: string[];
          full_name: string;
          photo_path: string;
          qualifications: string;
          rank_title: string;
          title: string;
          user_id: string;
        }[];
      };
    };
    Enums: {
      app_role: "super_admin" | "centre_manager" | "guardian" | "student" | "accountant";
      attendance_status: "present" | "absent";
      enrollment_status: "active" | "ended";
      gallery_album: "class" | "grading" | "tournament" | "event";
      gallery_media: "photo" | "video";
      notification_channel: "email" | "whatsapp" | "sms";
      notification_status: "pending" | "sending" | "sent" | "failed" | "cancelled";
      record_status: "active" | "inactive";
      student_status:
        | "applicant"
        | "pending_approval"
        | "active"
        | "suspended"
        | "inactive"
        | "rejected";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "centre_manager", "guardian", "student", "accountant"],
      attendance_status: ["present", "absent"],
      enrollment_status: ["active", "ended"],
      gallery_album: ["class", "grading", "tournament", "event"],
      gallery_media: ["photo", "video"],
      notification_channel: ["email", "whatsapp", "sms"],
      notification_status: ["pending", "sending", "sent", "failed", "cancelled"],
      record_status: ["active", "inactive"],
      student_status: [
        "applicant",
        "pending_approval",
        "active",
        "suspended",
        "inactive",
        "rejected",
      ],
    },
  },
} as const;
