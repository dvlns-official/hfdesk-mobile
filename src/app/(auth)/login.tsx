import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  async function handleSubmit() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) Alert.alert("Sign in failed", error.message);
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) Alert.alert("Sign up failed", error.message);
        else Alert.alert("Check your email", "A confirmation link has been sent.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-neutral-950"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View className="flex-1 justify-center px-6">
        {/* Logo / wordmark */}
        <View className="mb-10">
          <Text className="text-2xl font-bold text-neutral-100">HF Desk</Text>
          <Text className="mt-1 text-sm text-neutral-500">Your trading journal</Text>
        </View>

        {/* Mode toggle */}
        <View className="mb-6 flex-row rounded-lg bg-neutral-900 p-1">
          <TouchableOpacity
            className={`flex-1 rounded-md py-2 ${mode === "signin" ? "bg-neutral-700" : ""}`}
            onPress={() => setMode("signin")}
          >
            <Text className={`text-center text-sm font-medium ${mode === "signin" ? "text-neutral-100" : "text-neutral-500"}`}>
              Sign in
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`flex-1 rounded-md py-2 ${mode === "signup" ? "bg-neutral-700" : ""}`}
            onPress={() => setMode("signup")}
          >
            <Text className={`text-center text-sm font-medium ${mode === "signup" ? "text-neutral-100" : "text-neutral-500"}`}>
              Sign up
            </Text>
          </TouchableOpacity>
        </View>

        {/* Email */}
        <View className="mb-3">
          <Text className="mb-1.5 text-xs font-medium text-neutral-400">Email</Text>
          <TextInput
            className="rounded-lg bg-neutral-900 px-4 py-3 text-neutral-100"
            placeholder="you@example.com"
            placeholderTextColor="#737373"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        {/* Password */}
        <View className="mb-6">
          <Text className="mb-1.5 text-xs font-medium text-neutral-400">Password</Text>
          <TextInput
            className="rounded-lg bg-neutral-900 px-4 py-3 text-neutral-100"
            placeholder="••••••••"
            placeholderTextColor="#737373"
            secureTextEntry
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleSubmit}
          />
        </View>

        {/* Submit */}
        <TouchableOpacity
          className="items-center rounded-lg bg-neutral-100 py-3"
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#0a0a0a" />
          ) : (
            <Text className="font-semibold text-neutral-950">
              {mode === "signin" ? "Sign in" : "Create account"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
