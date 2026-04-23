import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseSchema = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA ?? "public";

const hasPlaceholderKey =
  !supabaseAnonKey ||
  supabaseAnonKey.includes("your_anon_key_here") ||
  supabaseAnonKey.includes("seu_anon_key_aqui");

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey && !hasPlaceholderKey);

export const supabaseClient = hasSupabaseConfig
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;
