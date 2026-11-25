/**
 * Types for the tables and functions in `supabase/migrations`. Keep in sync with the SQL;
 * later this file can be generated with `npx supabase gen types typescript`.
 */
export type ProfileRow = {
  id: string;
  full_name: string;
  date_of_birth: string | null;
  sex: 'female' | 'male' | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive' | null;
  goal: 'lose' | 'maintain' | 'gain' | null;
  calorie_target: number | null;
  protein_target_g: number | null;
  carbs_target_g: number | null;
  fat_target_g: number | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  avatar_url: string | null;
  setup_completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type UserPreferencesRow = {
  user_id: string;
  measurement_units: 'metric' | 'imperial';
  appearance: 'light' | 'dark' | 'system';
  notify_nutrition: boolean;
  notify_workouts: boolean;
  notify_consultations: boolean;
  notify_expert_messages: boolean;
  notify_announcements: boolean;
  created_at: string;
  updated_at: string;
};

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, 'id'>;
      user_preferences: Table<UserPreferencesRow, 'user_id'>;
    };
    Views: Record<string, never>;
    Functions: {
      login_lock_status: { Args: { p_email: string }; Returns: string | null };
      record_failed_login: { Args: { p_email: string }; Returns: string | null };
      clear_failed_logins: { Args: Record<string, never>; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
