import { createClient } from "@supabase/supabase-js";

const readEnv = (...keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = process.env[key];
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

const supabaseUrl = readEnv(
  "NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL",
  "WAR_ROOM_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
);

const supabaseAnonKey = readEnv(
  "NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
);

export const supabaseSchema =
  process.env.WAR_ROOM_DB_SCHEMA ??
  process.env.NEXT_PUBLIC_WAR_ROOM_DB_SCHEMA ??
  process.env.NEXT_PUBLIC_SUPABASE_SCHEMA ??
  "public";

const hasPlaceholderKey =
  !supabaseAnonKey ||
  supabaseAnonKey.includes("your_anon_key_here") ||
  supabaseAnonKey.includes("seu_anon_key_aqui");

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey && !hasPlaceholderKey);

export const supabaseClient = hasSupabaseConfig
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;
