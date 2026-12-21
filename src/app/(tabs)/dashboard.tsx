import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";
import { parseNum } from "../../lib/deriv";
import { Icon } from "../../components/Icon";

type Trade = {
  id: number;
  symbol: string;
  direction: "long" | "short";
  entry_price: number;
  exit_price: number | null;
  quantity: number | null;
  pnl: number | null;
  status: string;
  opened_at: string;
  closed_at: string | null;
  notes: string | null;
  strategy: string | null;
  stop_loss: number | null;
  take_profit: number | null;
};

type Tag = { id: string; category: string; label: string };

type Stats = {
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  avgWin: number;
  avgLoss: number;
};

const COLUMNS =
  "id, symbol, contract_type, entry_price, exit_price, quantity, profit_loss, status, entry_time, exit_time, notes, strategy_tag, stop_loss, take_profit";

function toTrade(r: any): Trade {
  const ct = String(r.contract_type ?? "").toUpperCase();
  return {
    id: r.id,
    symbol: r.symbol,
    direction: /SELL|PUT|DOWN/.test(ct) ? "short" : "long",
    entry_price: Number(r.entry_price),
    exit_price: r.exit_price === null ? null : Number(r.exit_price),
    quantity: r.quantity === null ? null : Number(r.quantity),
    pnl: r.profit_loss === null ? null : Number(r.profit_loss),
    status: r.status ?? "open",
    opened_at: r.entry_time,
    closed_at: r.exit_time,
    notes: r.notes,
    strategy: r.strategy_tag,
    stop_loss: r.stop_loss === null ? null : Number(r.stop_loss),
    take_profit: r.take_profit === null ? null : Number(r.take_profit),
  };
}

function computeStats(trades: Trade[]): Stats {
  const closed = trades.filter((t) => t.status === "closed" && t.pnl !== null);
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) < 0);
  const totalPnl = closed.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const avgWin = wins.length ? wins.reduce((s, t) => s + (t.pnl ?? 0), 0) / wins.length : 0;
  const avgLoss = losses.length ? losses.reduce((s, t) => s + (t.pnl ?? 0), 0) / losses.length : 0;
  return {
    totalTrades: closed.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    totalPnl,
    avgWin,
    avgLoss,
  };
}

function formatPnl(val: number) {
  const sign = val >= 0 ? "+" : "";
  return `${sign}${val.toFixed(2)}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-900 p-3.5">
      <Text className="text-xs text-neutral-500">{label}</Text>
      <Text className="mt-1 text-lg font-semibold text-neutral-100">{value}</Text>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-sm text-neutral-500">{label}</Text>
      <Text className="text-sm text-neutral-200">{value}</Text>
    </View>
  );
}

function TradeDetailModal({
  trade,
  tags,
  onClose,
  onChanged,
}: {
  trade: Trade;
  tags: Tag[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const pnlColor = (trade.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-red-400";
  const dirColor = trade.direction === "long" ? "text-emerald-400" : "text-red-400";
  const isOpen = trade.status === "open";

  const [exit, setExit] = useState("");
  const [outcome, setOutcome] = useState<"win" | "loss">("win");
  const [amount, setAmount] = useState("");
  const [closing, setClosing] = useState(false);

  async function closeTrade() {
    const exitN = parseNum(exit);
    const amountN = parseNum(amount);
    if (amountN === null || Number.isNaN(amountN)) {
      Alert.alert("P&L amount required", "Enter what the trade made or lost, e.g. 2.02");
      return;
    }
    if (exitN !== null && Number.isNaN(exitN)) {
      Alert.alert("Invalid exit price");
      return;
    }
    setClosing(true);
    const pnl = outcome === "win" ? Math.abs(amountN) : -Math.abs(amountN);
    const { error } = await supabase
      .from("trades")
      .update({
        exit_price: exitN,
        profit_loss: pnl,
        win: pnl > 0,
        status: "closed",
        exit_time: new Date().toISOString(),
      })
      .eq("id", trade.id);
    setClosing(false);
    if (error) {
      Alert.alert("Could not close trade", error.message);
      return;
    }
    onChanged();
    onClose();
  }

  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-neutral-950">
        <View className="flex-row items-center justify-between border-b border-neutral-800 px-4 py-4">
          <Text className="flex-1 pr-3 text-lg font-semibold text-neutral-100" numberOfLines={1}>
            {trade.symbol}
          </Text>
          <TouchableOpacity onPress={onClose} hitSlop={12}>
            <Icon name="close" size={20} color="#a3a3a3" />
          </TouchableOpacity>
        </View>
        <ScrollView
          className="flex-1 px-4 py-4"
          contentContainerStyle={{ gap: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
              <Text className="text-xs text-neutral-500">Direction</Text>
              <Text className={`mt-1 font-semibold capitalize ${dirColor}`}>{trade.direction}</Text>
            </View>
            <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
              <Text className="text-xs text-neutral-500">Status</Text>
              <Text className="mt-1 font-semibold capitalize text-neutral-300">{trade.status}</Text>
            </View>
            {trade.pnl !== null && (
              <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
                <Text className="text-xs text-neutral-500">P&L</Text>
                <Text className={`mt-1 font-semibold ${pnlColor}`}>{formatPnl(trade.pnl)}</Text>
              </View>
            )}
          </View>

          <View className="gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <Row label="Entry" value={String(trade.entry_price)} />
            {trade.exit_price !== null && <Row label="Exit" value={String(trade.exit_price)} />}
            {trade.quantity !== null && <Row label="Lots" value={String(trade.quantity)} />}
            {trade.stop_loss !== null && <Row label="Stop loss" value={String(trade.stop_loss)} />}
            {trade.take_profit !== null && <Row label="Take profit" value={String(trade.take_profit)} />}
            {trade.strategy && <Row label="Strategy" value={trade.strategy} />}
            <Row label="Opened" value={formatDate(trade.opened_at)} />
            {trade.closed_at && <Row label="Closed" value={formatDate(trade.closed_at)} />}
          </View>

          {tags.length > 0 && (
            <View>
              <Text className="mb-2 text-xs font-medium text-neutral-500">Tags</Text>
              <View className="flex-row flex-wrap gap-2">
                {tags.map((tag) => (
                  <View key={tag.id} className="rounded-full bg-neutral-800 px-3 py-1">
                    <Text className="text-xs text-neutral-300">
                      {tag.category}: {tag.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {trade.notes && (
            <View className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
              <Text className="mb-1 text-xs text-neutral-500">Notes</Text>
              <Text className="text-sm text-neutral-300">{trade.notes}</Text>
            </View>
          )}

          {isOpen && (
            <View className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
              <Text className="mb-3 text-sm font-semibold text-neutral-100">Close this trade</Text>
              <TextInput
                className="mb-3 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-neutral-100"
                placeholder="Exit price (optional)"
                placeholderTextColor="#525252"
                keyboardType="decimal-pad"
                value={exit}
                onChangeText={setExit}
              />
              <View className="mb-3 flex-row gap-2">
                {(["win", "loss"] as const).map((o) => {
                  const on = outcome === o;
                  const bg = o === "win" ? "bg-emerald-600" : "bg-red-600";
                  return (
                    <TouchableOpacity
                      key={o}
                      className={`flex-1 items-center rounded-xl border py-3 ${on ? bg + " border-transparent" : "border-neutral-800 bg-neutral-950"}`}
                      onPress={() => setOutcome(o)}
                    >
                      <Text className={`text-sm font-semibold capitalize ${on ? "text-white" : "text-neutral-500"}`}>
                        {o}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                className="mb-3 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-neutral-100"
                placeholder="Amount in USD, e.g. 2.02"
                placeholderTextColor="#525252"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
              <TouchableOpacity
                className={`items-center rounded-xl py-3 ${closing ? "bg-neutral-800" : "bg-neutral-100"}`}
                onPress={closeTrade}
                disabled={closing}
              >
                <Text className={`font-semibold ${closing ? "text-neutral-600" : "text-neutral-950"}`}>
                  {closing ? "Closing…" : "Close trade"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function TradeRow({ trade, onPress }: { trade: Trade; onPress: () => void }) {
  const pnlColor = (trade.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-red-400";
  const isLong = trade.direction === "long";

  return (
    <TouchableOpacity
      className="mb-2.5 flex-row items-center justify-between rounded-2xl border border-neutral-800 bg-neutral-900 p-3.5"
      onPress={onPress}
    >
      <View className="flex-1 flex-row items-center gap-3 pr-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-neutral-800">
          <Icon name={isLong ? "trendUp" : "trendDown"} size={18} color={isLong ? "#34d399" : "#f87171"} />
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-neutral-100" numberOfLines={1}>
            {trade.symbol}
          </Text>
          <Text className="text-xs text-neutral-500">{formatDate(trade.opened_at)}</Text>
        </View>
      </View>
      <View className="items-end">
        {trade.pnl !== null ? (
          <Text className={`font-semibold ${pnlColor}`}>{formatPnl(trade.pnl)}</Text>
        ) : (
          <Text className="text-sm text-amber-400">open</Text>
        )}
        <Text className="text-xs capitalize text-neutral-600">{trade.direction}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function DashboardScreen() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [tradeTags, setTradeTags] = useState<Tag[]>([]);

  const fetchTrades = useCallback(async () => {
    const { data, error } = await supabase
      .from("trades")
      .select(COLUMNS)
      .order("entry_time", { ascending: false })
      .limit(200);
    if (error) {
      setLoadError(error.message);
      return;
    }
    setLoadError(null);
    setTrades((data ?? []).map(toTrade));
  }, []);

  useEffect(() => {
    fetchTrades().finally(() => setLoading(false));
  }, [fetchTrades]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTrades();
    setRefreshing(false);
  }, [fetchTrades]);

  async function openTrade(trade: Trade) {
    setSelectedTrade(trade);
    const { data } = await supabase
      .from("trade_tags")
      .select("setup_quality, execution, emotional_state, exit_reason")
      .eq("trade_id", trade.id)
      .maybeSingle();
    const labels: Tag[] = [];
    if (data) {
      for (const [category, label] of Object.entries(data)) {
        if (label) labels.push({ id: category, category: category.replace("_", " "), label: String(label) });
      }
    }
    setTradeTags(labels);
  }

  const stats = computeStats(trades);
  const recentClosed = trades.filter((t) => t.status === "closed").slice(0, 30);
  const openTrades = trades.filter((t) => t.status === "open");

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <ActivityIndicator color="#a3a3a3" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-950">
      <FlatList
        data={recentClosed}
        keyExtractor={(t) => String(t.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a3a3a3" />}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListHeaderComponent={
          <View className="px-4 pt-12">
            <Text className="mb-5 text-2xl font-bold text-neutral-100">Dashboard</Text>

            {loadError && (
              <View className="mb-3 rounded-2xl border border-red-900 bg-red-950 p-3">
                <Text className="text-xs text-red-300">Could not load trades: {loadError}</Text>
              </View>
            )}

            <View className="mb-3 rounded-3xl border border-neutral-800 bg-neutral-900 p-5">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-medium uppercase tracking-wider text-neutral-500">Total P&L</Text>
                <Icon
                  name={stats.totalPnl >= 0 ? "trendUp" : "trendDown"}
                  size={18}
                  color={stats.totalPnl >= 0 ? "#34d399" : "#f87171"}
                />
              </View>
              <Text className={`mt-2 text-4xl font-bold ${stats.totalPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {formatPnl(stats.totalPnl)}
              </Text>
              <Text className="mt-1 text-xs text-neutral-500">{stats.totalTrades} closed trades</Text>
            </View>

            <View className="mb-6 flex-row gap-3">
              <StatCard label="Win rate" value={`${stats.winRate.toFixed(0)}%`} />
              <StatCard label="Avg win" value={formatPnl(stats.avgWin)} />
              <StatCard label="Avg loss" value={formatPnl(stats.avgLoss)} />
            </View>

            {openTrades.length > 0 && (
              <View className="mb-6">
                <Text className="mb-3 text-xs font-medium uppercase tracking-wider text-amber-400">
                  Open positions
                </Text>
                {openTrades.map((t) => (
                  <TradeRow key={t.id} trade={t} onPress={() => openTrade(t)} />
                ))}
              </View>
            )}

            <Text className="mb-3 text-xs font-medium uppercase tracking-wider text-neutral-500">Recent closed</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-4">
            <TradeRow trade={item} onPress={() => openTrade(item)} />
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center px-4 py-8">
            <Text className="text-neutral-500">No closed trades yet</Text>
          </View>
        }
      />

      {selectedTrade && (
        <TradeDetailModal
          trade={selectedTrade}
          tags={tradeTags}
          onChanged={fetchTrades}
          onClose={() => {
            setSelectedTrade(null);
            setTradeTags([]);
          }}
        />
      )}
    </View>
  );
}
