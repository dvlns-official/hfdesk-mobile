import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Icon } from "../../components/Icon";
import { supabase } from "../../lib/supabase";

type ReviewPrompt = {
  key: string;
  category: string;
  question: string;
};

type WeekOption = { label: string; iso: string };

function mondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function weekLabel(mondayISO: string): string {
  const monday = new Date(mondayISO + "T00:00:00Z");
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", timeZone: "UTC" });
  return `${fmt(monday)} – ${fmt(friday)}`;
}

function offsetWeek(mondayISO: string, offset: number): string {
  const d = new Date(mondayISO + "T00:00:00Z");
  d.setDate(d.getDate() + offset * 7);
  return isoDate(d);
}

// Static prompts — a simplified set for mobile (full engine runs on web)
const STATIC_PROMPTS: ReviewPrompt[] = [
  { key: "best_trade", category: "Wins", question: "What was your best trade this week, and why did it work?" },
  { key: "worst_trade", category: "Losses", question: "What was your worst trade or biggest mistake? What would you do differently?" },
  { key: "emotional_state", category: "Psychology", question: "How did emotions affect your trading this week?" },
  { key: "rule_breaks", category: "Discipline", question: "Did you break any of your trading rules? Which ones, and why?" },
  { key: "one_thing", category: "Improvement", question: "What is the one thing you will do differently next week?" },
  { key: "carry_forward", category: "Improvement", question: "What insight do you want to carry into next week?" },
];

export default function ReviewScreen() {
  const thisMonday = isoDate(mondayOfWeek(new Date()));
  const [week, setWeek] = useState(thisMonday);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const debounceRefs = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  async function loadResponses(w: string) {
    setLoading(true);
    const { data } = await supabase
      .from("weekly_reviews")
      .select("prompt_key, response")
      .eq("week_start", w);
    const map: Record<string, string> = {};
    (data ?? []).forEach((r: any) => { map[r.prompt_key] = r.response; });
    setResponses(map);
    setLoading(false);
  }

  useEffect(() => { loadResponses(week); }, [week]);

  function handleChange(key: string, value: string) {
    setResponses((prev) => ({ ...prev, [key]: value }));
    if (debounceRefs.current[key]) clearTimeout(debounceRefs.current[key]);
    debounceRefs.current[key] = setTimeout(() => save(key, value), 1500);
  }

  async function save(key: string, value: string) {
    setSavingKey(key);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSavingKey(null); return; }
    await supabase.from("weekly_reviews").upsert(
      { user_id: user.id, week_start: week, prompt_key: key, response: value },
      { onConflict: "user_id,week_start,prompt_key" }
    );
    setSavingKey(null);
    setSavedKey(key);
    setTimeout(() => setSavedKey((prev) => (prev === key ? null : prev)), 2000);
  }

  const answered = STATIC_PROMPTS.filter((p) => (responses[p.key] ?? "").trim().length > 0).length;
  const isThisWeek = week === thisMonday;

  const categories = [...new Set(STATIC_PROMPTS.map((p) => p.category))];

  return (
    <ScrollView className="flex-1 bg-neutral-950" contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Header */}
      <View className="border-b border-neutral-800 px-4 pb-4 pt-12">
        <Text className="mb-4 text-xl font-bold text-neutral-100">Weekly Review</Text>

        {/* Week navigator */}
        <View className="mb-3 flex-row items-center justify-between">
          <TouchableOpacity
            className="rounded-lg bg-neutral-900 px-3 py-2"
            onPress={() => setWeek(offsetWeek(week, -1))}
          >
            <View className="flex-row items-center gap-1"><Icon name="chevronLeft" size={16} color="#d4d4d4" /><Text className="text-neutral-300">Prev</Text></View>
          </TouchableOpacity>
          <View className="items-center">
            <Text className="text-sm font-medium text-neutral-200">{weekLabel(week)}</Text>
            {!isThisWeek && (
              <TouchableOpacity onPress={() => setWeek(thisMonday)}>
                <Text className="text-xs text-neutral-500">This week</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            className={`rounded-lg px-3 py-2 ${isThisWeek ? "bg-neutral-800" : "bg-neutral-900"}`}
            onPress={() => !isThisWeek && setWeek(offsetWeek(week, 1))}
            disabled={isThisWeek}
          >
            <View className="flex-row items-center gap-1"><Text className={isThisWeek ? "text-neutral-700" : "text-neutral-300"}>Next</Text><Icon name="chevronRight" size={16} color={isThisWeek ? "#404040" : "#d4d4d4"} /></View>
          </TouchableOpacity>
        </View>

        {/* Progress */}
        <View className="rounded-lg bg-neutral-900 p-3">
          <View className="mb-1.5 flex-row justify-between">
            <Text className="text-xs text-neutral-500">{answered} of {STATIC_PROMPTS.length} answered</Text>
            {answered === STATIC_PROMPTS.length && (
              <Text className="text-xs text-emerald-400">Review complete</Text>
            )}
          </View>
          <View className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
            <View
              className={`h-full rounded-full ${answered === STATIC_PROMPTS.length ? "bg-emerald-500" : "bg-neutral-400"}`}
              style={{ width: `${(answered / STATIC_PROMPTS.length) * 100}%` }}
            />
          </View>
        </View>
      </View>

      {loading ? (
        <View className="items-center py-12">
          <ActivityIndicator color="#a3a3a3" />
        </View>
      ) : (
        <View className="px-4 pt-4 gap-6">
          {categories.map((cat) => (
            <View key={cat}>
              <Text className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-600">
                {cat}
              </Text>
              {STATIC_PROMPTS.filter((p) => p.category === cat).map((prompt) => {
                const isSaving = savingKey === prompt.key;
                const isSaved = savedKey === prompt.key;
                const hasContent = (responses[prompt.key] ?? "").trim().length > 0;
                return (
                  <View key={prompt.key} className="mb-4 rounded-xl bg-neutral-900 p-4">
                    <Text className="mb-2 text-sm text-neutral-300">{prompt.question}</Text>
                    <TextInput
                      className="text-sm text-neutral-100"
                      placeholder="Your answer…"
                      placeholderTextColor="#525252"
                      multiline
                      style={{ minHeight: 60 }}
                      value={responses[prompt.key] ?? ""}
                      onChangeText={(v) => handleChange(prompt.key, v)}
                    />
                    <View className="mt-2 flex-row justify-end">
                      {isSaving && <Text className="text-xs text-neutral-600">Saving…</Text>}
                      {isSaved && !isSaving && <Text className="text-xs text-emerald-500">Saved</Text>}
                      {!isSaving && !isSaved && hasContent && (
                        <Icon name="check" size={12} color="#404040" />
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
