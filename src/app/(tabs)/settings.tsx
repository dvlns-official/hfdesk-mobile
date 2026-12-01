import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import { supabase } from "../../lib/supabase";

function SettingRow({
  label,
  value,
  onPress,
  destructive,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
}) {
  return (
    <TouchableOpacity
      className="flex-row items-center justify-between border-b border-neutral-900 py-4 px-4"
      onPress={onPress}
      disabled={!onPress}
    >
      <Text className={`text-sm ${destructive ? "text-red-400" : "text-neutral-200"}`}>{label}</Text>
      {value && <Text className="text-sm text-neutral-500">{value}</Text>}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const [userEmail, setUserEmail] = useState<string | null>(null);

  supabase.auth.getUser().then(({ data: { user } }) => {
    setUserEmail(user?.email ?? null);
  });

  async function handleSignOut() {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await supabase.auth.signOut();
        },
      },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-neutral-950" contentContainerStyle={{ paddingBottom: 40 }}>
      <View className="px-4 pt-12 pb-4">
        <Text className="text-xl font-bold text-neutral-100">Settings</Text>
      </View>

      {/* Account section */}
      <View className="mb-6">
        <Text className="mb-1 px-4 text-xs font-semibold uppercase tracking-widest text-neutral-600">
          Account
        </Text>
        <View className="bg-neutral-950">
          <SettingRow label="Email" value={userEmail ?? "…"} />
          <SettingRow label="Sign out" onPress={handleSignOut} destructive />
        </View>
      </View>

      {/* App info */}
      <View className="mb-6">
        <Text className="mb-1 px-4 text-xs font-semibold uppercase tracking-widest text-neutral-600">
          App
        </Text>
        <View className="bg-neutral-950">
          <SettingRow label="Version" value="1.0.0" />
          <SettingRow label="Backend" value="Supabase (EU West)" />
        </View>
      </View>

      {/* About */}
      <View className="mx-4 rounded-xl bg-neutral-900 p-4">
        <Text className="mb-1 text-sm font-medium text-neutral-300">HF Desk</Text>
        <Text className="text-xs text-neutral-500">
          Your personal trading journal. Log trades, capture setups, review your week, and enforce your rules — all in one place.
        </Text>
      </View>
    </ScrollView>
  );
}
