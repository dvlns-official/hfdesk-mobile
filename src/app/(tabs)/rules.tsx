import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  SectionList,
} from "react-native";
import { Icon } from "../../components/Icon";
import { supabase } from "../../lib/supabase";

type Rule = {
  id: string;
  rule_text: string;
  note: string | null;
  category: string;
  position: number;
  active: boolean;
};

const CATEGORIES = ["entry", "exit", "risk", "psychology", "other"];

export default function RulesScreen() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"checklist" | "edit">("checklist");
  const [ticked, setTicked] = useState<Set<string>>(new Set());

  // Edit mode
  const [newText, setNewText] = useState("");
  const [newCategory, setNewCategory] = useState("entry");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("trading_rules")
      .select("id, rule_text, note, category, position, active")
      .order("category")
      .order("position")
      .then(({ data }) => {
        setRules(data ?? []);
        setLoading(false);
      });
  }, []);

  const activeRules = rules.filter((r) => r.active);

  function toggleTick(id: string) {
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function addRule() {
    if (!newText.trim()) return;
    const maxPos = rules.filter((r) => r.category === newCategory).reduce((m, r) => Math.max(m, r.position), 0);
    const { data, error } = await supabase
      .from("trading_rules")
      .insert({ rule_text: newText.trim(), category: newCategory, position: maxPos + 1 })
      .select("id, rule_text, note, category, position, active")
      .single();
    if (error) { Alert.alert("Error", error.message); return; }
    setRules((prev) => [...prev, data]);
    setNewText("");
  }

  async function deleteRule(id: string) {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setConfirmDelete(null);
    await supabase.from("trading_rules").delete().eq("id", id);
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from("trading_rules").update({ active: !current }).eq("id", id);
    setRules((prev) => prev.map((r) => r.id === id ? { ...r, active: !current } : r));
  }

  const sections = CATEGORIES
    .map((cat) => ({
      title: cat,
      data: activeRules.filter((r) => r.category === cat),
    }))
    .filter((s) => s.data.length > 0);

  const allTicked = activeRules.length > 0 && activeRules.every((r) => ticked.has(r.id));

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <ActivityIndicator color="#a3a3a3" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-950">
      {/* Header */}
      <View className="border-b border-neutral-800 px-4 pb-4 pt-12">
        <Text className="mb-4 text-xl font-bold text-neutral-100">Rules</Text>
        <View className="flex-row gap-2">
          {(["checklist", "edit"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              className={`rounded-full px-4 py-1.5 ${mode === m ? "bg-neutral-100" : "bg-neutral-900 border border-neutral-800"}`}
              onPress={() => setMode(m)}
            >
              <Text className={`text-sm font-medium capitalize ${mode === m ? "text-neutral-950" : "text-neutral-400"}`}>
                {m === "checklist" ? "Checklist" : "Edit rules"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {mode === "checklist" ? (
        <SectionList
          sections={sections}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            activeRules.length > 0 ? (
              <View className="px-4 pt-4 pb-2">
                {/* Progress bar */}
                <View className="mb-1 flex-row justify-between">
                  <Text className="text-xs text-neutral-500">
                    {ticked.size} / {activeRules.length} checked
                  </Text>
                  {allTicked && <Text className="text-xs text-emerald-400">All done</Text>}
                </View>
                <View className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
                  <View
                    className={`h-full rounded-full transition-all ${allTicked ? "bg-emerald-500" : "bg-neutral-400"}`}
                    style={{ width: `${activeRules.length ? (ticked.size / activeRules.length) * 100 : 0}%` }}
                  />
                </View>
                {ticked.size > 0 && (
                  <TouchableOpacity className="mt-2 self-end" onPress={() => setTicked(new Set())}>
                    <Text className="text-xs text-neutral-600">Reset</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View className="items-center py-12 px-4">
              <Text className="text-neutral-600">No active rules. Add some in Edit mode.</Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View className="px-4 pt-4 pb-1 bg-neutral-950">
              <Text className="text-xs font-semibold uppercase tracking-widest text-neutral-600">
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const checked = ticked.has(item.id);
            return (
              <TouchableOpacity
                className={`flex-row items-start gap-3 border-b border-neutral-900 px-4 py-3 ${checked ? "opacity-50" : ""}`}
                onPress={() => toggleTick(item.id)}
              >
                <View className={`mt-0.5 h-5 w-5 rounded-full border-2 items-center justify-center ${checked ? "bg-emerald-500 border-emerald-500" : "border-neutral-700"}`}>
                  {checked && <Icon name="check" size={12} color="#ffffff" />}
                </View>
                <View className="flex-1">
                  <Text className={`text-sm ${checked ? "line-through text-neutral-600" : "text-neutral-200"}`}>
                    {item.rule_text}
                  </Text>
                  {item.note && (
                    <Text className="mt-0.5 text-xs text-neutral-600">{item.note}</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <SectionList
          sections={CATEGORIES.map((cat) => ({
            title: cat,
            data: rules.filter((r) => r.category === cat),
          })).filter((s) => s.data.length > 0)}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            <View className="px-4 pt-4 pb-3 border-b border-neutral-900">
              <Text className="mb-2 text-xs font-medium text-neutral-500">Add rule</Text>
              <TextInput
                className="mb-2 rounded-lg bg-neutral-900 px-4 py-3 text-sm text-neutral-100"
                placeholder="Rule text…"
                placeholderTextColor="#525252"
                value={newText}
                onChangeText={setNewText}
                onSubmitEditing={addRule}
                returnKeyType="done"
              />
              <View className="flex-row flex-wrap gap-2 mb-2">
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    className={`rounded-full px-3 py-1 ${newCategory === cat ? "bg-neutral-700" : "bg-neutral-900 border border-neutral-800"}`}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text className={`text-xs capitalize ${newCategory === cat ? "text-neutral-100" : "text-neutral-500"}`}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                className={`rounded-lg py-2 items-center ${newText.trim() ? "bg-neutral-100" : "bg-neutral-800"}`}
                onPress={addRule}
                disabled={!newText.trim()}
              >
                <Text className={`text-sm font-semibold ${newText.trim() ? "text-neutral-950" : "text-neutral-600"}`}>
                  Add
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-neutral-600">No rules yet</Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View className="px-4 pt-4 pb-1 bg-neutral-950">
              <Text className="text-xs font-semibold uppercase tracking-widest text-neutral-600">
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const isConfirming = confirmDelete === item.id;
            return (
              <View className={`flex-row items-start gap-3 border-b border-neutral-900 px-4 py-3 ${!item.active ? "opacity-40" : ""}`}>
                <TouchableOpacity
                  className={`mt-0.5 h-5 w-5 rounded-full border-2 items-center justify-center ${item.active ? "border-neutral-400" : "border-neutral-700"}`}
                  onPress={() => toggleActive(item.id, item.active)}
                >
                  {item.active && <View className="h-2 w-2 rounded-full bg-neutral-400" />}
                </TouchableOpacity>
                <Text className="flex-1 text-sm text-neutral-200">{item.rule_text}</Text>
                <TouchableOpacity onPress={() => deleteRule(item.id)}>
                  <Text className={`text-xs ${isConfirming ? "text-red-400" : "text-neutral-700"}`}>
                    {isConfirming ? "Confirm" : "Delete"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
