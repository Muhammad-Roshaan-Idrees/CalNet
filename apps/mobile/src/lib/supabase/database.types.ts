export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_activity_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_name: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_label: string | null
          entity_type: string
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_label?: string | null
          entity_type: string
          id?: never
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_label?: string | null
          entity_type?: string
          id?: never
        }
        Relationships: []
      }
      admin_members: {
        Row: {
          added_by: string | null
          created_at: string
          email: string
          full_name: string
          is_active: boolean
          last_seen_at: string | null
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          email: string
          full_name?: string
          is_active?: boolean
          last_seen_at?: string | null
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string
          full_name?: string
          is_active?: boolean
          last_seen_at?: string | null
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_releases: {
        Row: {
          apk_url: string | null
          created_at: string
          created_by: string | null
          id: string
          is_published: boolean
          min_android: string
          notes: string[]
          play_store_url: string | null
          released_at: string
          size_mb: number | null
          updated_at: string
          updated_by: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          apk_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean
          min_android?: string
          notes?: string[]
          play_store_url?: string | null
          released_at?: string
          size_mb?: number | null
          updated_at?: string
          updated_by?: string | null
          version: string
        }
        Update: {
          apk_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean
          min_android?: string
          notes?: string[]
          play_store_url?: string | null
          released_at?: string
          size_mb?: number | null
          updated_at?: string
          updated_by?: string | null
          version?: string
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arm_cm: number | null
          created_at: string
          height_cm: number | null
          hips_cm: number | null
          id: string
          recorded_at: string
          source: string
          user_id: string
          waist_cm: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          arm_cm?: number | null
          created_at?: string
          height_cm?: number | null
          hips_cm?: number | null
          id: string
          recorded_at?: string
          source?: string
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          arm_cm?: number | null
          created_at?: string
          height_cm?: number | null
          hips_cm?: number | null
          id?: string
          recorded_at?: string
          source?: string
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      catalog_exercises: {
        Row: {
          created_at: string
          created_by: string | null
          demo_thumb_url: string | null
          demo_video_url: string | null
          equipment: string
          id: string
          instructions: string[]
          is_published: boolean
          level: string
          measure: string
          met_value: number
          muscle_group: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          demo_thumb_url?: string | null
          demo_video_url?: string | null
          equipment?: string
          id?: string
          instructions?: string[]
          is_published?: boolean
          level?: string
          measure?: string
          met_value: number
          muscle_group: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          demo_thumb_url?: string | null
          demo_video_url?: string | null
          equipment?: string
          id?: string
          instructions?: string[]
          is_published?: boolean
          level?: string
          measure?: string
          met_value?: number
          muscle_group?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      catalog_foods: {
        Row: {
          alternate_name: string | null
          calories_100g: number
          carbs_100g: number
          category: string
          created_at: string
          created_by: string | null
          fat_100g: number
          id: string
          is_published: boolean
          name: string
          protein_100g: number
          servings: NonNullable<Json>
          slug: string
          updated_at: string
          updated_by: string | null
          urdu_name: string | null
        }
        ComputedFields: never
        Insert: {
          alternate_name?: string | null
          calories_100g: number
          carbs_100g: number
          category: string
          created_at?: string
          created_by?: string | null
          fat_100g: number
          id?: string
          is_published?: boolean
          name: string
          protein_100g: number
          servings?: NonNullable<Json>
          slug: string
          updated_at?: string
          updated_by?: string | null
          urdu_name?: string | null
        }
        Update: {
          alternate_name?: string | null
          calories_100g?: number
          carbs_100g?: number
          category?: string
          created_at?: string
          created_by?: string | null
          fat_100g?: number
          id?: string
          is_published?: boolean
          name?: string
          protein_100g?: number
          servings?: NonNullable<Json>
          slug?: string
          updated_at?: string
          updated_by?: string | null
          urdu_name?: string | null
        }
        Relationships: []
      }
      diary_entries: {
        Row: {
          calories: number
          carbs_g: number | null
          catalog_food_id: string | null
          created_at: string
          entry_date: string
          fat_g: number | null
          food_name: string
          id: string
          logged_at: string
          meal: string
          protein_g: number | null
          quantity: number
          serving_label: string
          source: string
          updated_at: string
          user_food_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calories: number
          carbs_g?: number | null
          catalog_food_id?: string | null
          created_at?: string
          entry_date: string
          fat_g?: number | null
          food_name: string
          id: string
          logged_at?: string
          meal: string
          protein_g?: number | null
          quantity: number
          serving_label: string
          source?: string
          updated_at?: string
          user_food_id?: string | null
          user_id?: string
        }
        Update: {
          calories?: number
          carbs_g?: number | null
          catalog_food_id?: string | null
          created_at?: string
          entry_date?: string
          fat_g?: number | null
          food_name?: string
          id?: string
          logged_at?: string
          meal?: string
          protein_g?: number | null
          quantity?: number
          serving_label?: string
          source?: string
          updated_at?: string
          user_food_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_entries_catalog_food_id_fkey"
            columns: ["catalog_food_id"]
            isOneToOne: false
            referencedRelation: "catalog_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_entries_user_food_id_fkey"
            columns: ["user_food_id"]
            isOneToOne: false
            referencedRelation: "user_foods"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_applications: {
        Row: {
          documents: string[]
          id: string
          profession: string
          qualification: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          specializations: string[]
          status: string
          submitted_at: string
          user_id: string
          years_experience: number
        }
        ComputedFields: never
        Insert: {
          documents: string[]
          id?: string
          profession: string
          qualification: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          specializations: string[]
          status?: string
          submitted_at?: string
          user_id?: string
          years_experience: number
        }
        Update: {
          documents?: string[]
          id?: string
          profession?: string
          qualification?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          specializations?: string[]
          status?: string
          submitted_at?: string
          user_id?: string
          years_experience?: number
        }
        Relationships: []
      }
      fit_activities: {
        Row: {
          activity_date: string
          calories: number
          created_at: string
          distance_km: number | null
          id: string
          kind: string
          minutes: number
          name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_date: string
          calories?: number
          created_at?: string
          distance_km?: number | null
          id: string
          kind: string
          minutes: number
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          activity_date?: string
          calories?: number
          created_at?: string
          distance_km?: number | null
          id?: string
          kind?: string
          minutes?: number
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fit_goals: {
        Row: {
          created_at: string
          current_value: number
          exercise_slug: string | null
          id: string
          kind: string
          start_value: number
          status: string
          target_date: string | null
          target_value: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_value?: number
          exercise_slug?: string | null
          id: string
          kind: string
          start_value?: number
          status?: string
          target_date?: string | null
          target_value: number
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          current_value?: number
          exercise_slug?: string | null
          id?: string
          kind?: string
          start_value?: number
          status?: string
          target_date?: string | null
          target_value?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fit_plan_exercises: {
        Row: {
          exercise_name: string
          exercise_slug: string
          id: string
          plan_id: string
          position: number
          rest_seconds: number
          sets: number
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_name: string
          exercise_slug: string
          id: string
          plan_id: string
          position: number
          rest_seconds?: number
          sets: number
          target: number
          user_id?: string
        }
        Update: {
          exercise_name?: string
          exercise_slug?: string
          id?: string
          plan_id?: string
          position?: number
          rest_seconds?: number
          sets?: number
          target?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fit_plan_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "fit_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      fit_plans: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: []
      }
      fit_profiles: {
        Row: {
          created_at: string
          days_per_week: number
          equipment: string[]
          goal: string
          level: string
          limitations: string[]
          notes: string | null
          session_minutes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_per_week: number
          equipment?: string[]
          goal: string
          level: string
          limitations?: string[]
          notes?: string | null
          session_minutes: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          days_per_week?: number
          equipment?: string[]
          goal?: string
          level?: string
          limitations?: string[]
          notes?: string | null
          session_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fit_schedule: {
        Row: {
          created_at: string
          duration_minutes: number
          id: string
          plan_id: string
          scheduled_date: string
          start_minutes: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number
          id: string
          plan_id: string
          scheduled_date: string
          start_minutes: number
          user_id?: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          id?: string
          plan_id?: string
          scheduled_date?: string
          start_minutes?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fit_schedule_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "fit_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      fit_session_sets: {
        Row: {
          duration_seconds: number | null
          exercise_name: string
          exercise_slug: string
          id: string
          is_done: boolean
          reps: number | null
          session_id: string
          set_number: number
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          duration_seconds?: number | null
          exercise_name: string
          exercise_slug: string
          id: string
          is_done?: boolean
          reps?: number | null
          session_id: string
          set_number: number
          user_id?: string
          weight_kg?: number | null
        }
        Update: {
          duration_seconds?: number | null
          exercise_name?: string
          exercise_slug?: string
          id?: string
          is_done?: boolean
          reps?: number | null
          session_id?: string
          set_number?: number
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fit_session_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "fit_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      fit_sessions: {
        Row: {
          calories: number
          created_at: string
          duration_seconds: number
          ended_at: string | null
          id: string
          plan_id: string | null
          plan_name: string
          schedule_id: string | null
          session_date: string
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calories?: number
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id: string
          plan_id?: string | null
          plan_name: string
          schedule_id?: string | null
          session_date: string
          started_at: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          calories?: number
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          plan_id?: string | null
          plan_name?: string
          schedule_id?: string | null
          session_date?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fit_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "fit_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fit_sessions_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "fit_schedule"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plan_days: {
        Row: {
          added_to_diary_at: string | null
          created_at: string
          plan_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_to_diary_at?: string | null
          created_at?: string
          plan_date: string
          user_id?: string
        }
        Update: {
          added_to_diary_at?: string | null
          created_at?: string
          plan_date?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_plan_items: {
        Row: {
          calories: number
          carbs_g: number | null
          catalog_food_id: string | null
          created_at: string
          fat_g: number | null
          food_name: string
          id: string
          meal: string
          plan_date: string
          protein_g: number | null
          quantity: number
          serving_label: string
          user_food_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calories: number
          carbs_g?: number | null
          catalog_food_id?: string | null
          created_at?: string
          fat_g?: number | null
          food_name: string
          id: string
          meal: string
          plan_date: string
          protein_g?: number | null
          quantity: number
          serving_label: string
          user_food_id?: string | null
          user_id?: string
        }
        Update: {
          calories?: number
          carbs_g?: number | null
          catalog_food_id?: string | null
          created_at?: string
          fat_g?: number | null
          food_name?: string
          id?: string
          meal?: string
          plan_date?: string
          protein_g?: number | null
          quantity?: number
          serving_label?: string
          user_food_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plan_items_catalog_food_id_fkey"
            columns: ["catalog_food_id"]
            isOneToOne: false
            referencedRelation: "catalog_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plan_items_user_food_id_fkey"
            columns: ["user_food_id"]
            isOneToOne: false
            referencedRelation: "user_foods"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      nutrition_target_history: {
        Row: {
          calories: number
          carbs_g: number | null
          changed_at: string
          fat_g: number | null
          goal: string | null
          id: number
          protein_g: number | null
          source: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          calories: number
          carbs_g?: number | null
          changed_at?: string
          fat_g?: number | null
          goal?: string | null
          id?: never
          protein_g?: number | null
          source?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          calories?: number
          carbs_g?: number | null
          changed_at?: string
          fat_g?: number | null
          goal?: string | null
          id?: never
          protein_g?: number | null
          source?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          activity_level: string | null
          avatar_url: string | null
          bmr_kcal: number | null
          calorie_target: number | null
          carbs_target_g: number | null
          city: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          deletion_requested_at: string | null
          email: string | null
          failed_login_attempts: number
          fat_target_g: number | null
          formula_version: string | null
          full_name: string
          gender: string | null
          goal: string | null
          height_cm: number | null
          id: string
          is_approved_expert: boolean
          locked_until: string | null
          maintenance_kcal: number | null
          phone: string | null
          phone_number: string | null
          protein_target_g: number | null
          role: string
          setup_completed_at: string | null
          sex: string | null
          suspended_at: string | null
          suspension_reason: string | null
          targets_source: string
          targets_updated_at: string | null
          updated_at: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          activity_level?: string | null
          avatar_url?: string | null
          bmr_kcal?: number | null
          calorie_target?: number | null
          carbs_target_g?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          deletion_requested_at?: string | null
          email?: string | null
          failed_login_attempts?: number
          fat_target_g?: number | null
          formula_version?: string | null
          full_name: string
          gender?: string | null
          goal?: string | null
          height_cm?: number | null
          id: string
          is_approved_expert?: boolean
          locked_until?: string | null
          maintenance_kcal?: number | null
          phone?: string | null
          phone_number?: string | null
          protein_target_g?: number | null
          role?: string
          setup_completed_at?: string | null
          sex?: string | null
          suspended_at?: string | null
          suspension_reason?: string | null
          targets_source?: string
          targets_updated_at?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          account_status?: string
          activity_level?: string | null
          avatar_url?: string | null
          bmr_kcal?: number | null
          calorie_target?: number | null
          carbs_target_g?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          deletion_requested_at?: string | null
          email?: string | null
          failed_login_attempts?: number
          fat_target_g?: number | null
          formula_version?: string | null
          full_name?: string
          gender?: string | null
          goal?: string | null
          height_cm?: number | null
          id?: string
          is_approved_expert?: boolean
          locked_until?: string | null
          maintenance_kcal?: number | null
          phone?: string | null
          phone_number?: string | null
          protein_target_g?: number | null
          role?: string
          setup_completed_at?: string | null
          sex?: string | null
          suspended_at?: string | null
          suspension_reason?: string | null
          targets_source?: string
          targets_updated_at?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          last_seen: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_seen?: string
          platform: string
          token: string
          user_id?: string
        }
        Update: {
          created_at?: string
          last_seen?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      site_feedback: {
        Row: {
          category: string
          created_at: string
          email: string | null
          id: string
          message: string
          rating: number | null
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          email?: string | null
          id?: string
          message: string
          rating?: number | null
          source?: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          rating?: number | null
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          announcement: string | null
          contact_email: string
          id: boolean
          privacy_email: string
          support_email: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          announcement?: string | null
          contact_email?: string
          id?: boolean
          privacy_email?: string
          support_email?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          announcement?: string | null
          contact_email?: string
          id?: boolean
          privacy_email?: string
          support_email?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      user_foods: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          servings: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id: string
          name: string
          servings: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          servings?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          appearance: string
          created_at: string
          measurement_units: string
          notify_announcements: boolean
          notify_consultations: boolean
          notify_expert_messages: boolean
          notify_nutrition: boolean
          notify_workouts: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          appearance?: string
          created_at?: string
          measurement_units?: string
          notify_announcements?: boolean
          notify_consultations?: boolean
          notify_expert_messages?: boolean
          notify_nutrition?: boolean
          notify_workouts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          appearance?: string
          created_at?: string
          measurement_units?: string
          notify_announcements?: boolean
          notify_consultations?: boolean
          notify_expert_messages?: boolean
          notify_nutrition?: boolean
          notify_workouts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_suspensions: {
        Row: {
          reason: string
          suspended_at: string
          suspended_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          reason: string
          suspended_at?: string
          suspended_by?: string | null
          user_id: string
        }
        Update: {
          reason?: string
          suspended_at?: string
          suspended_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      waitlist_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          interests: string[]
          name: string | null
          notified_at: string | null
          wish: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          interests?: string[]
          name?: string | null
          notified_at?: string | null
          wish?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          interests?: string[]
          name?: string | null
          notified_at?: string | null
          wish?: string | null
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          glasses: number
          log_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          glasses?: number
          log_date: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          glasses?: number
          log_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      fit_personal_records: {
        Row: {
          duration_seconds: number | null
          exercise_name: string | null
          exercise_slug: string | null
          reps: number | null
          session_date: string | null
          user_id: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_meal_plan_to_diary: { Args: { p_date: string }; Returns: number }
      admin_add_member: {
        Args: { p_email: string; p_role: string }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_list_users: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: string
        }
        Returns: {
          avatar_url: string
          calorie_target: number
          city: string
          country: string
          created_at: string
          email: string
          full_name: string
          goal: string
          id: string
          is_admin: boolean
          last_sign_in_at: string
          setup_completed: boolean
          status: string
          suspended_at: string
          suspended_reason: string
          total_count: number
        }[]
      }
      admin_record_export: {
        Args: { p_entity: string; p_row_count: number }
        Returns: undefined
      }
      admin_remove_member: { Args: { p_user_id: string }; Returns: undefined }
      admin_review_expert_application: {
        Args: {
          p_application_id: string
          p_approve: boolean
          p_reason?: string
        }
        Returns: undefined
      }
      admin_role: { Args: Record<PropertyKey, never>; Returns: string }
      admin_send_announcement: {
        Args: { p_body: string; p_link?: string; p_title: string }
        Returns: number
      }
      admin_set_user_suspended: {
        Args: { p_reason?: string; p_suspend: boolean; p_user_id: string }
        Returns: undefined
      }
      admin_update_member: {
        Args: { p_is_active?: boolean; p_role?: string; p_user_id: string }
        Returns: undefined
      }
      clear_failed_logins: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      complete_profile_setup: {
        Args: {
          p_activity_level: string
          p_bmr_kcal: number
          p_calorie_target: number
          p_carbs_target_g: number
          p_date_of_birth: string
          p_fat_target_g: number
          p_formula_version?: string
          p_goal: string
          p_height_cm: number
          p_maintenance_kcal: number
          p_measurement_id: string
          p_protein_target_g: number
          p_sex: string
          p_weight_kg: number
        }
        Returns: undefined
      }
      copy_meal_plan: {
        Args: { p_from: string; p_to: string }
        Returns: number
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      export_all_tables_as_json: {
        Args: Record<PropertyKey, never>
        Returns: {
          row_data: Json
          table_name: string
        }[]
      }
      fit_schedule_overlaps: {
        Args: {
          p_date: string
          p_duration_minutes: number
          p_ignore_id?: string
          p_start_minutes: number
        }
        Returns: {
          plan_name: string
          schedule_id: string
          start_minutes: number
        }[]
      }
      has_admin_perm: { Args: { perm_column: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_editor: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_any_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      join_waitlist: {
        Args: {
          p_email: string
          p_interests?: string[]
          p_name?: string
          p_wish?: string
        }
        Returns: undefined
      }
      login_lock_status: { Args: { p_email: string }; Returns: string }
      mark_notifications_read: { Args: { p_ids?: string[] }; Returns: number }
      my_admin_profile: { Args: { p_record_sign_in?: boolean }; Returns: Json }
      recalculate_user_fitness_goals: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      record_failed_login: { Args: { p_email: string }; Returns: string }
      register_push_token: {
        Args: { p_platform: string; p_token: string }
        Returns: undefined
      }
      save_fit_plan: {
        Args: {
          p_exercises: Json
          p_name: string
          p_plan_id: string
          p_weekdays: number[]
        }
        Returns: undefined
      }
      submit_app_feedback: {
        Args: { p_category: string; p_message: string }
        Returns: undefined
      }
      submit_expert_application: {
        Args: {
          p_documents: string[]
          p_profession: string
          p_qualification: string
          p_specializations: string[]
          p_years: number
        }
        Returns: string
      }
      submit_feedback: {
        Args: {
          p_category: string
          p_email?: string
          p_message: string
          p_rating?: number
        }
        Returns: undefined
      }
      update_my_preferences: { Args: { p_changes: Json }; Returns: undefined }
      update_my_profile: {
        Args: { p_changes: Json; p_measurement_id?: string }
        Returns: undefined
      }
      withdraw_expert_application: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type UserPreferencesRow = Database['public']['Tables']['user_preferences']['Row'];
