import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { supabase } from "../lib/supabase";
import { DERIV_SYMBOLS, parseNum } from "../lib/deriv";
import { Icon } from "./Icon";

type Side = "buy" | "sell";
type State = "closed" | "open";
type Outcome = "win" | "loss";

function Label({ children }: { children: string }) {
  return <Text className="mb-1.5 text-xs font-medium text-neutral-500">{children}</Text>;
}

function Seg<T extends string>({
  options,
  value,
  onChange,
  tone,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  tone?: Partial<Record<T, string>>;
}) {
  return (
    <View className="mb-4 flex-row gap-2">
      {options.map((o) => {
        const on = value === o.key;
        const onCls = tone?.[o.key] ?? "bg-neutral-100";
        return (
          <TouchableOpacity
            key={o.key}
            className={`flex-1 items-center rounded-xl border py-3 ${on ? onCls + " border-transparent" : "border-neutral-800 bg-neutral-900"}`}
            onPress={() => onChange(o.key)}
          >
            <Text className={`text-sm font-semibold ${on ? (tone?.[o.key] ? "text-white" : "text-neutral-950") : "text-neutral-500"}`}>
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const INPUT = "mb-4 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-neutral-100";

export function LogTradeModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [symbol, setSymbol] = useState(DERIV_SYMBOLS[0].value);
  const [side, setSide] = useState<Side>("buy");
  const [state, setState] = useState<State>("closed");
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [lots, setLots] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("win");
  const [amount, setAmount] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [strategy, setStrategy] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  function reset() {
    setSymbol(DERIV_SYMBOLS[0].value);
    setSide("buy");
    setState("closed");
    setEntry(""); setExit(""); setLots(""); setAmount("");
    setOutcome("win"); setSl(""); setTp(""); setStrategy(""); setNotes("");
  }

  async function save() {
    const entryN = parseNum(entry);
    const exitN = parseNum(exit);
    const lotsN = parseNum(lots);
    const amountN = parseNum(amount);
    const slN = parseNum(sl);
    const tpN = parseNum(tp);

    if (!symbol.trim()) return Alert.alert("Symbol required");
    if (entryN === null || Number.isNaN(entryN)) return Alert.alert("Enter a valid entry price");
    for (const [name, v] of [["exit price", exitN], ["lot size", lotsN], ["P&L amount", amountN], ["stop loss", slN], ["take profit", tpN]] as const) {
      if (v !== null && Number.isNaN(v)) return Alert.alert(`Invalid ${name}`);
    }
    if (state === "closed" && (amountN === null || Number.isNaN(amountN))) {
      return Alert.alert("P&L amount required", "Enter what the trade made or lost, e.g. 2.02");
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const now = new Date().toISOString();
      const closed = state === "closed";
      const pnl = closed ? (outcome === "win" ? Math.abs(amountN!) : -Math.abs(amountN!)) : null;

      const { error } = await supabase.from("trades").insert({
        user_id: user.id,
        symbol: symbol.trim(),
        contract_type: side === "buy" ? "DEAL_TYPE_BUY" : "DEAL_TYPE_SELL",
        entry_price: entryN,
        exit_price: closed ? exitN : null,
        quantity: lotsN,
        stop_loss: slN,
        take_profit: tpN,
        profit_loss: pnl,
        win: closed ? pnl! > 0 : null,
        status: closed ? "closed" : "open",
        entry_time: now,
        exit_time: closed ? now : null,
        strategy_tag: strategy.trim() || null,
        notes: notes.trim() || null,
        broker: "manual",
      });
      if (error) throw error;

      reset();
      onSaved();
      onClose();
    } catch (e: any) {
      Alert.alert("Could not save trade", e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView className="flex-1 bg-neutral-950" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View className="flex-row items-center justify-between border-b border-neutral-800 px-5 py-4">
          <Text className="text-lg font-semibold text-neutral-100">Log trade</Text>
          <TouchableOpacity onPress={onClose} hitSlop={12}>
            <Icon name="close" size={20} color="#a3a3a3" />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Label>Symbol</Label>
          <TextInput
            className={INPUT.replace("mb-4", "mb-2")}
            placeholder="Volatility 25 (1s) Index"
            placeholderTextColor="#525252"
            value={symbol}
            onChangeText={setSymbol}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4" contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            {DERIV_SYMBOLS.map((s) => {
              const on = symbol === s.value;
              return (
                <TouchableOpacity
                  key={s.value}
                  className={`rounded-full border px-3 py-1.5 ${on ? "border-neutral-100 bg-neutral-100" : "border-neutral-800 bg-neutral-900"}`}
                  onPress={() => setSymbol(s.value)}
                >
                  <Text className={`text-xs font-medium ${on ? "text-neutral-950" : "text-neutral-400"}`}>{s.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Label>Direction</Label>
          <Seg<Side>
            options={[{ key: "buy", label: "Buy" }, { key: "sell", label: "Sell" }]}
            value={side}
            onChange={setSide}
            tone={{ buy: "bg-emerald-600", sell: "bg-red-600" }}
          />

          <Label>Status</Label>
          <Seg<State>
            options={[{ key: "closed", label: "Closed" }, { key: "open", label: "Still open" }]}
            value={state}
            onChange={setState}
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Label>Entry price</Label>
              <TextInput className={INPUT} placeholder="905190.33" placeholderTextColor="#525252" keyboardType="decimal-pad" value={entry} onChangeText={setEntry} />
            </View>
            {state === "closed" && (
              <View className="flex-1">
                <Label>Exit price</Label>
                <TextInput className={INPUT} placeholder="905595.05" placeholderTextColor="#525252" keyboardType="decimal-pad" value={exit} onChangeText={setExit} />
              </View>
            )}
          </View>

          <Label>Lot size</Label>
          <TextInput className={INPUT} placeholder="0.005" placeholderTextColor="#525252" keyboardType="decimal-pad" value={lots} onChangeText={setLots} />

          {state === "closed" && (
            <>
              <Label>Result</Label>
              <Seg<Outcome>
                options={[{ key: "win", label: "Win" }, { key: "loss", label: "Loss" }]}
                value={outcome}
                onChange={setOutcome}
                tone={{ win: "bg-emerald-600", loss: "bg-red-600" }}
              />
              <Label>Amount (USD)</Label>
              <TextInput className={INPUT} placeholder="2.02" placeholderTextColor="#525252" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
            </>
          )}

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Label>Stop loss</Label>
              <TextInput className={INPUT} placeholder="optional" placeholderTextColor="#525252" keyboardType="decimal-pad" value={sl} onChangeText={setSl} />
            </View>
            <View className="flex-1">
              <Label>Take profit</Label>
              <TextInput className={INPUT} placeholder="optional" placeholderTextColor="#525252" keyboardType="decimal-pad" value={tp} onChangeText={setTp} />
            </View>
          </View>

          <Label>Strategy</Label>
          <TextInput className={INPUT} placeholder="e.g. SMC liquidity zone reversal" placeholderTextColor="#525252" value={strategy} onChangeText={setStrategy} />

          <Label>Notes</Label>
          <TextInput
            className={INPUT + " min-h-[80px]"}
            placeholder="Swept the Asian high, entered on 1m CHoCH…"
            placeholderTextColor="#525252"
            multiline
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
          />

          <TouchableOpacity
            className={`items-center rounded-xl py-3.5 ${saving ? "bg-neutral-800" : "bg-neutral-100"}`}
            onPress={save}
            disabled={saving}
          >
            <Text className={`font-semibold ${saving ? "text-neutral-600" : "text-neutral-950"}`}>{saving ? "Saving…" : "Save trade"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
