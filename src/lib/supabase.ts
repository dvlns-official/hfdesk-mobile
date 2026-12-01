import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

const SUPABASE_URL = "https://vhboykmaiexltzzwcius.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZoYm95a21haWV4bHR6endjaXVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MDkwMjYsImV4cCI6MjEwNzE4NTAyNn0.ibBA94GN1UdV9CHdf7IczGQZTGn5HqDGeg0_FdMKbpA";

// expo-secure-store is bundled in Expo Go (unlike AsyncStorage),
// so this lets the app run via QR code scan without a dev build.
const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
