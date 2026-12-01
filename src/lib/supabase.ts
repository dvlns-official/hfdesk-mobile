import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SUPABASE_URL = "https://vhboykmaiexltzzwcius.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZoYm95a21haWV4bHR6endjaXVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MDkwMjYsImV4cCI6MjEwNzE4NTAyNn0.ibBA94GN1UdV9CHdf7IczGQZTGn5HqDGeg0_FdMKbpA";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
