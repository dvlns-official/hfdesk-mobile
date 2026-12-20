import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { supabase } from "../../lib/supabase";

type Thought = {
  id: string;
  body: string;
  tag: string | null;
  created_at: string;
};

type Tag = "market" | "mindset" | "idea" | "observation" | "other";

const TAGS: Tag[] = ["market", "mindset", "idea", "observation", "other"];

const TAG_COLORS: Record<Tag, string> = {
  market: "bg-sky-900 text-sky-300",
  mindset: "bg-amber-900 text-amber-300",
  idea: "bg-violet-900 text-violet-300",
  observation: "bg-emerald-900 text-emerald-300",
  other: "bg-neutral-800 text-neutral-400",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function ThoughtsScreen() {
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [selectedTag, setSelectedTag] = useState<Tag | null>(null);
  const [filterTag, setFilterTag] = useState<Tag | null>(null);
  const [saving, setSaving] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const PAGE = 40;

  async function fetchThoughts(before?: string, tag?: Tag | null, replace = false) {
    let query = supabase
      .from("thoughts")
      .select("id, body, tag, created_at")
      .order("created_at", { ascending: false })
      .limit(PAGE + 1);
    if (before) query = query.lt("created_at", before);
    if (tag) query = query.eq("tag", tag);
    else if (tag === null && replace && filterTag !== null) {
      // "all" filter — no filter applied
    }

    const { data } = await query;
    const rows = data ?? [];
    const page = rows.slice(0, PAGE);
    if (replace) setThoughts(page);
    else setThoughts((prev) => [...prev, ...page]);
    setCursor(page.length ? page[page.length - 1].created_at : null);
    setHasMore(rows.length > PAGE);
  }

  useEffect(() => {
    fetchThoughts(undefined, filterTag, true).finally(() => setLoading(false));
  }, [filterTag]);

  async function handleSave() {
    if (!body.trim()) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("thoughts")
      .insert({ body: body.trim(), tag: selectedTag })
      .select("id, body, tag, created_at")
      .single();
    setSaving(false);
    if (error) { Alert.alert("Error", error.message); return; }
    setThoughts((prev) => [data, ...prev]);
    setBody("");
    setSelectedTag(null);
  }

  async function handleDelete(id: string) {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setConfirmDelete(null);
    setDeleting(id);
    await supabase.from("thoughts").delete().eq("id", id);
    setThoughts((prev) => prev.filter((t) => t.id !== id));
    setDeleting(null);
  }

  const renderThought = ({ item }: { item: Thought }) => {
    const tagStyle = item.tag ? TAG_COLORS[item.tag as Tag] : "bg-neutral-800 text-neutral-500";
    const isConfirming = confirmDelete === item.id;
    return (
      <View className="mx-4 mt-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-3.5">
        <Text className="text-sm text-neutral-200">{item.body}</Text>
        <View className="mt-2 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            {item.tag && (
              <View className={`rounded-full px-2 py-0.5 ${tagStyle.split(" ")[0]}`}>
                <Text className={`text-xs ${tagStyle.split(" ")[1]}`}>{item.tag}</Text>
              </View>
            )}
            <Text className="text-xs text-neutral-600">{relativeTime(item.created_at)}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item.id)} disabled={deleting === item.id}>
            <Text className={`text-xs ${isConfirming ? "text-red-400" : "text-neutral-700"}`}>
              {isConfirming ? "Tap again to delete" : deleting === item.id ? "…" : "Delete"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-neutral-950"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={80}
    >
      <View className="flex-1">
        {/* Header */}
        <View className="border-b border-neutral-800 px-4 pb-3 pt-12">
          <Text className="mb-4 text-2xl font-bold text-neutral-100">Thoughts</Text>
          {/* Capture input */}
          <TextInput
            className="rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-sm text-neutral-100"
            placeholder="V75 kept sweeping highs before the drop. Note it…"
            placeholderTextColor="#525252"
            multiline
            value={body}
            onChangeText={setBody}
            style={{ maxHeight: 100 }}
          />
          {/* Tag chips */}
          <View className="mt-2 flex-row flex-wrap gap-2">
            {TAGS.map((tag) => {
              const active = selectedTag === tag;
              const [bg, fg] = TAG_COLORS[tag].split(" ");
              return (
                <TouchableOpacity
                  key={tag}
                  className={`rounded-full px-3 py-1 ${active ? bg : "bg-neutral-900 border border-neutral-800"}`}
                  onPress={() => setSelectedTag(active ? null : tag)}
                >
                  <Text className={`text-xs ${active ? fg : "text-neutral-500"}`}>{tag}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              className={`ml-auto rounded-full px-4 py-1 ${body.trim() ? "bg-neutral-100" : "bg-neutral-800"}`}
              onPress={handleSave}
              disabled={saving || !body.trim()}
            >
              <Text className={`text-xs font-semibold ${body.trim() ? "text-neutral-950" : "text-neutral-600"}`}>
                {saving ? "…" : "Save"}
              </Text>
            </TouchableOpacity>
          </View>
          {/* Filter chips */}
          <View className="mt-3 flex-row gap-2">
            <TouchableOpacity
              className={`rounded-full px-3 py-1 ${filterTag === null ? "bg-neutral-700" : "bg-neutral-900 border border-neutral-800"}`}
              onPress={() => setFilterTag(null)}
            >
              <Text className="text-xs text-neutral-300">All</Text>
            </TouchableOpacity>
            {TAGS.map((tag) => (
              <TouchableOpacity
                key={tag}
                className={`rounded-full px-3 py-1 ${filterTag === tag ? "bg-neutral-700" : "bg-neutral-900 border border-neutral-800"}`}
                onPress={() => setFilterTag(tag)}
              >
                <Text className="text-xs text-neutral-300">{tag}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#a3a3a3" />
          </View>
        ) : (
          <FlatList
            data={thoughts}
            keyExtractor={(t) => t.id}
            renderItem={renderThought}
            ListEmptyComponent={
              <View className="items-center py-12">
                <Text className="text-neutral-600">No thoughts yet</Text>
              </View>
            }
            ListFooterComponent={
              hasMore ? (
                <TouchableOpacity
                  className="items-center py-4"
                  onPress={() => fetchThoughts(cursor ?? undefined, filterTag)}
                >
                  <Text className="text-sm text-neutral-500">Load more</Text>
                </TouchableOpacity>
              ) : undefined
            }
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
