import { useEffect, useState, useCallback, useImperativeHandle, forwardRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Image,
  Alert,
  Modal,
  ScrollView,
  RefreshControl,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../../lib/supabase";
import { Icon } from "../../components/Icon";

export type SetupsHandle = { openForm: () => void };

type Setup = {
  id: string;
  symbol: string;
  session: string;
  setup_quality: string | null;
  description: string | null;
  screenshot_url: string | null;
  screenshot_path: string | null;
  created_at: string;
};

type Session = "asian" | "london" | "new_york" | "other";
type Grade = "a_plus" | "a" | "b" | "c";

const SESSIONS: { key: Session; label: string; color: string }[] = [
  { key: "asian", label: "Asian", color: "bg-violet-900 text-violet-300" },
  { key: "london", label: "London", color: "bg-sky-900 text-sky-300" },
  { key: "new_york", label: "New York", color: "bg-emerald-900 text-emerald-300" },
  { key: "other", label: "Other", color: "bg-neutral-800 text-neutral-400" },
];

const GRADES: { key: Grade; label: string; color: string }[] = [
  { key: "a_plus", label: "A+", color: "bg-emerald-900 text-emerald-300" },
  { key: "a", label: "A", color: "bg-sky-900 text-sky-300" },
  { key: "b", label: "B", color: "bg-amber-900 text-amber-300" },
  { key: "c", label: "C", color: "bg-neutral-800 text-neutral-400" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sessionStyle(key: string) {
  return SESSIONS.find((s) => s.key === key)?.color ?? "bg-neutral-800 text-neutral-400";
}

function gradeStyle(key: string | null) {
  return GRADES.find((g) => g.key === key)?.color ?? "bg-neutral-800 text-neutral-400";
}

// Deriv-first quick picks (synthetic indices first)
const SYMBOL_PICKS = [
  "Volatility 25",
  "Volatility 75",
  "Volatility 100",
  "V25 (1s)",
  "Step Index",
  "Boom 1000",
  "Crash 1000",
  "Jump 50",
];

const PAGE = 20;

const SetupsScreen = forwardRef<SetupsHandle>(function SetupsScreen(_, ref) {
  useImperativeHandle(ref, () => ({ openForm: () => setShowForm(true) }));
  const [setups, setSetups] = useState<Setup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [symbol, setSymbol] = useState("");
  const [session, setSession] = useState<Session>("london");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [description, setDescription] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function fetchSetups(before?: string, replace = false) {
    let query = supabase
      .from("trade_setups")
      .select("id, symbol, session, setup_quality, description, screenshot_path, created_at")
      .order("created_at", { ascending: false })
      .limit(PAGE + 1);
    if (before) query = query.lt("created_at", before);

    const { data } = await query;
    const rows = data ?? [];
    const page = rows.slice(0, PAGE);

    // Generate signed URLs
    const withUrls: Setup[] = await Promise.all(
      page.map(async (row: any) => {
        if (!row.screenshot_path) return { ...row, screenshot_url: null };
        const { data: signed } = await supabase.storage
          .from("setup-screenshots")
          .createSignedUrl(row.screenshot_path, 3600);
        return { ...row, screenshot_url: signed?.signedUrl ?? null };
      })
    );

    if (replace) setSetups(withUrls);
    else setSetups((prev) => [...prev, ...withUrls]);
    setCursor(withUrls.length ? withUrls[withUrls.length - 1].created_at : null);
    setHasMore(rows.length > PAGE);
  }

  useEffect(() => {
    fetchSetups(undefined, true).finally(() => setLoading(false));
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchSetups(undefined, true);
    setRefreshing(false);
  }, []);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow photo library access.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      const filename = result.assets[0].uri.split("/").pop() ?? "photo.jpg";
      setImageName(filename);
    }
  }

  async function handleSave() {
    if (!symbol.trim()) { Alert.alert("Symbol required"); return; }
    setSaving(true);
    try {
      let screenshotPath: string | null = null;

      if (imageUri && imageName) {
        // Upload directly to Supabase Storage from React Native
        const ext = imageName.split(".").pop() ?? "jpg";
        const { data: { user } } = await supabase.auth.getUser();
        const path = `${user!.id}/${Date.now()}.${ext}`;

        const resp = await fetch(imageUri);
        const blob = await resp.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);

        const { error: uploadErr } = await supabase.storage
          .from("setup-screenshots")
          .upload(path, uint8, {
            contentType: blob.type || `image/${ext}`,
            upsert: false,
          });

        if (uploadErr) throw uploadErr;
        screenshotPath = path;
      }

      const { data, error } = await supabase
        .from("trade_setups")
        .insert({
          symbol: symbol.trim().toUpperCase(),
          session,
          setup_quality: grade,
          description: description.trim() || null,
          screenshot_path: screenshotPath,
        })
        .select("id, symbol, session, setup_quality, description, screenshot_path, created_at")
        .single();

      if (error) throw error;

      let screenshot_url: string | null = null;
      if (data.screenshot_path) {
        const { data: signed } = await supabase.storage
          .from("setup-screenshots")
          .createSignedUrl(data.screenshot_path, 3600);
        screenshot_url = signed?.signedUrl ?? null;
      }

      setSetups((prev) => [{ ...data, screenshot_url }, ...prev]);
      // Reset form
      setSymbol(""); setSession("london"); setGrade(null);
      setDescription(""); setImageUri(null); setImageName(null);
      setShowForm(false);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, path: string | null) {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setConfirmDelete(null);
    if (path) await supabase.storage.from("setup-screenshots").remove([path]);
    await supabase.from("trade_setups").delete().eq("id", id);
    setSetups((prev) => prev.filter((s) => s.id !== id));
  }

  const renderSetup = ({ item }: { item: Setup }) => {
    const sesStyle = sessionStyle(item.session).split(" ");
    const grStyle = gradeStyle(item.setup_quality).split(" ");
    const isConfirming = confirmDelete === item.id;
    return (
      <View className="mx-4 mt-3 flex-row gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-3">
        {/* Thumbnail */}
        {item.screenshot_url ? (
          <Image
            source={{ uri: item.screenshot_url }}
            className="h-16 w-16 rounded-xl bg-neutral-800"
            resizeMode="cover"
          />
        ) : (
          <View className="h-16 w-16 items-center justify-center rounded-xl bg-neutral-800">
            <Icon name="camera" size={22} color="#525252" />
          </View>
        )}
        <View className="flex-1">
          <View className="flex-row items-center gap-2 mb-1">
            <Text className="font-semibold text-neutral-100">{item.symbol}</Text>
            <View className={`rounded-full px-2 py-0.5 ${sesStyle[0]}`}>
              <Text className={`text-xs ${sesStyle[1]}`}>
                {SESSIONS.find((s) => s.key === item.session)?.label ?? item.session}
              </Text>
            </View>
            {item.setup_quality && (
              <View className={`rounded-full px-2 py-0.5 ${grStyle[0]}`}>
                <Text className={`text-xs ${grStyle[1]}`}>
                  {GRADES.find((g) => g.key === item.setup_quality)?.label}
                </Text>
              </View>
            )}
          </View>
          {item.description && (
            <Text className="text-xs text-neutral-400" numberOfLines={2}>{item.description}</Text>
          )}
          <View className="mt-1 flex-row justify-between">
            <Text className="text-xs text-neutral-600">{formatDate(item.created_at)}</Text>
            <TouchableOpacity onPress={() => handleDelete(item.id, item.screenshot_path)}>
              <Text className={`text-xs ${isConfirming ? "text-red-400" : "text-neutral-700"}`}>
                {isConfirming ? "Tap again" : "Delete"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-neutral-950">
      {/* Log form modal */}
      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <ScrollView className="flex-1 bg-neutral-950" contentContainerStyle={{ padding: 20, paddingTop: 48 }}>
          <View className="mb-6 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-neutral-100">Log setup</Text>
            <TouchableOpacity onPress={() => setShowForm(false)}>
              <Text className="text-neutral-400">Cancel</Text>
            </TouchableOpacity>
          </View>

          <Text className="mb-1.5 text-xs font-medium text-neutral-500">Symbol</Text>
          <TextInput
            className="mb-4 rounded-lg bg-neutral-900 px-4 py-3 text-neutral-100"
            placeholder="Volatility 75, Step Index, Boom 1000…"
            placeholderTextColor="#525252"
            autoCapitalize="characters"
            value={symbol}
            onChangeText={(v) => setSymbol(v.toUpperCase())}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 -mt-2" contentContainerStyle={{ gap: 8 }}>
            {SYMBOL_PICKS.map((p) => {
              const on = symbol === p.toUpperCase();
              return (
                <TouchableOpacity
                  key={p}
                  className={`rounded-full border px-3 py-1.5 ${on ? "border-neutral-100 bg-neutral-100" : "border-neutral-800 bg-neutral-900"}`}
                  onPress={() => setSymbol(p.toUpperCase())}
                >
                  <Text className={`text-xs font-medium ${on ? "text-neutral-950" : "text-neutral-400"}`}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text className="mb-1.5 text-xs font-medium text-neutral-500">Session</Text>
          <View className="mb-4 flex-row gap-2">
            {SESSIONS.map((s) => {
              const [bg, fg] = s.color.split(" ");
              const active = session === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  className={`flex-1 rounded-lg py-2 items-center ${active ? bg : "bg-neutral-900 border border-neutral-800"}`}
                  onPress={() => setSession(s.key)}
                >
                  <Text className={`text-xs font-medium ${active ? fg : "text-neutral-500"}`}>{s.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text className="mb-1.5 text-xs font-medium text-neutral-500">Grade</Text>
          <View className="mb-4 flex-row gap-2">
            {GRADES.map((g) => {
              const [bg, fg] = g.color.split(" ");
              const active = grade === g.key;
              return (
                <TouchableOpacity
                  key={g.key}
                  className={`flex-1 rounded-lg py-2 items-center ${active ? bg : "bg-neutral-900 border border-neutral-800"}`}
                  onPress={() => setGrade(active ? null : g.key)}
                >
                  <Text className={`text-xs font-semibold ${active ? fg : "text-neutral-500"}`}>{g.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text className="mb-1.5 text-xs font-medium text-neutral-500">Description</Text>
          <TextInput
            className="mb-4 rounded-lg bg-neutral-900 px-4 py-3 text-sm text-neutral-100"
            placeholder="e.g. V75 liquidity sweep into 15m order block, entered on CHoCH"
            placeholderTextColor="#525252"
            multiline
            numberOfLines={3}
            value={description}
            onChangeText={setDescription}
          />

          <Text className="mb-1.5 text-xs font-medium text-neutral-500">Screenshot</Text>
          <TouchableOpacity
            className="mb-6 items-center rounded-lg border border-dashed border-neutral-700 py-6"
            onPress={pickImage}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} className="h-32 w-full rounded-lg" resizeMode="contain" />
            ) : (
              <Text className="text-sm text-neutral-600">Tap to pick an image</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            className={`items-center rounded-lg py-3 ${!symbol.trim() || saving ? "bg-neutral-800" : "bg-neutral-100"}`}
            onPress={handleSave}
            disabled={!symbol.trim() || saving}
          >
            <Text className={`font-semibold ${!symbol.trim() || saving ? "text-neutral-600" : "text-neutral-950"}`}>
              {saving ? "Saving…" : "Save setup"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>

      {/* Main list */}
      <FlatList
        data={setups}
        keyExtractor={(s) => s.id}
        renderItem={renderSetup}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a3a3a3" />}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListHeaderComponent={
          <View className="border-b border-neutral-800 px-4 pb-4 pt-12">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-2xl font-bold text-neutral-100">Setups</Text>
              <TouchableOpacity
                className="rounded-full bg-neutral-100 px-4 py-1.5"
                onPress={() => setShowForm(true)}
              >
                <View className="flex-row items-center gap-1"><Icon name="add" size={14} color="#0a0a0a" /><Text className="text-sm font-semibold text-neutral-950">Log</Text></View>
              </TouchableOpacity>
            </View>
            <Text className="text-sm text-neutral-500">Screenshot and grade your setups.</Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="items-center py-12">
              <ActivityIndicator color="#a3a3a3" />
            </View>
          ) : (
            <View className="items-center py-12">
              <Text className="text-neutral-500">No setups logged yet</Text><Text className="mt-1 text-xs text-neutral-700">Tap + to capture your first V75 or Step Index setup</Text>
            </View>
          )
        }
        ListFooterComponent={
          hasMore ? (
            <TouchableOpacity className="items-center py-4" onPress={() => fetchSetups(cursor ?? undefined)}>
              <Text className="text-sm text-neutral-500">Load more</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
    </View>
  );
});

export default SetupsScreen;
