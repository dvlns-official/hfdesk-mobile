import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";

type Trade = {
  id: number;
  symbol: string;
  direction: string;
  entry_price: number;
  exit_price: number | null;
  quantity: number;
  pnl: number | null;
  status: string;
  opened_at: string;
  closed_at: string | null;
  notes: string | null;
};

type Tag = {
  id: number;
  category: string;
  label: string;
};

type Stats = {
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  avgWin: number;
  avgLoss: number;
};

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

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View className="flex-1 rounded-xl bg-neutral-900 p-4">
      <Text className="text-xs text-neutral-500">{label}</Text>
      <Text className="mt-1 text-lg font-semibold text-neutral-100">{value}</Text>
      {sub ? <Text className="text-xs text-neutral-600">{sub}</Text> : null}
    </View>
  );
}

function TradeDetailModal({
  trade,
  tags,
  onClose,
}: {
  trade: Trade;
  tags: Tag[];
  onClose: () => void;
}) {
  const pnlColor = (trade.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-red-400";
  const dirColor = trade.direction === "long" ? "text-emerald-400" : "text-red-400";

  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-neutral-950">
        <View className="flex-row items-center justify-between border-b border-neutral-800 px-4 py-4">
          <Text className="text-lg font-semibold text-neutral-100">{trade.symbol}</Text>
          <TouchableOpacity onPress={onClose}>
            <Text className="text-neutral-400">Close</Text>
          </TouchableOpacity>
        </View>
        <ScrollView className="flex-1 px-4 py-4" contentContainerStyle={{ gap: 16 }}>
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-xl bg-neutral-900 p-4">
              <Text className="text-xs text-neutral-500">Direction</Text>
              <Text className={`mt-1 font-semibold capitalize ${dirColor}`}>{trade.direction}</Text>
            </View>
            <View className="flex-1 rounded-xl bg-neutral-900 p-4">
              <Text className="text-xs text-neutral-500">Status</Text>
              <Text className="mt-1 font-semibold capitalize text-neutral-300">{trade.status}</Text>
            </View>
            {trade.pnl !== null && (
              <View className="flex-1 rounded-xl bg-neutral-900 p-4">
                <Text className="text-xs text-neutral-500">P&L</Text>
                <Text className={`mt-1 font-semibold ${pnlColor}`}>{formatPnl(trade.pnl)}</Text>
              </View>
            )}
          </View>

          <View className="rounded-xl bg-neutral-900 p-4 gap-3">
            <Row label="Entry" value={`$${trade.entry_price}`} />
            {trade.exit_price !== null && <Row label="Exit" value={`$${trade.exit_price}`} />}
            <Row label="Qty" value={String(trade.quantity)} />
            <Row label="Opened" value={formatDate(trade.opened_at)} />
            {trade.closed_at && <Row label="Closed" value={formatDate(trade.closed_at)} />}
          </View>

          {tags.length > 0 && (
            <View>
              <Text className="mb-2 text-xs font-medium text-neutral-500">Tags</Text>
              <View className="flex-row flex-wrap gap-2">
                {tags.map((tag) => (
                  <View key={tag.id} className="rounded-full bg-neutral-800 px-3 py-1">
                    <Text className="text-xs text-neutral-300">{tag.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {trade.notes && (
            <View className="rounded-xl bg-neutral-900 p-4">
              <Text className="mb-1 text-xs text-neutral-500">Notes</Text>
              <Text className="text-sm text-neutral-300">{trade.notes}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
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

function TradeRow({ trade, onPress }: { trade: Trade; onPress: () => void }) {
  const pnlColor = (trade.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-red-400";
  const statusDot = trade.status === "open" ? "bg-amber-400" : "bg-neutral-700";

  return (
    <TouchableOpacity
      className="flex-row items-center justify-between border-b border-neutral-900 py-3"
      onPress={onPress}
    >
      <View className="flex-row items-center gap-3">
        <View className={`h-2 w-2 rounded-full ${statusDot}`} />
        <View>
          <Text className="font-semibold text-neutral-100">{trade.symbol}</Text>
          <Text className="text-xs text-neutral-500">{formatDate(trade.opened_at)}</Text>
        </View>
      </View>
      <View className="items-end">
        {trade.pnl !== null ? (
          <Text className={`font-semibold ${pnlColor}`}>{formatPnl(trade.pnl)}</Text>
        ) : (
          <Text className="text-sm text-neutral-600">open</Text>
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
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [tradeTags, setTradeTags] = useState<Tag[]>([]);

  const fetchTrades = useCallback(async () => {
    const { data } = await supabase
      .from("trades")
      .select("id,symbol,direction,entry_price,exit_price,quantity,pnl,status,opened_at,closed_at,notes")
      .order("opened_at", { ascending: false })
      .limit(50);
    setTrades(data ?? []);
  }, []);

  useEffect(() => {
    fetchTrades().finally(() => setLoading(false));
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTrades();
    setRefreshing(false);
  }, [fetchTrades]);

  async function openTrade(trade: Trade) {
    setSelectedTrade(trade);
    const { data } = await supabase
      .from("trade_tags")
      .select("id, category, label")
      .eq("trade_id", trade.id);
    setTradeTags(data ?? []);
  }

  const stats = computeStats(trades);
  const recentClosed = trades.filter((t) => t.status === "closed").slice(0, 20);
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
            <Text className="mb-6 text-xl font-bold text-neutral-100">Dashboard</Text>

            {/* Stats row 1 */}
            <View className="mb-3 flex-row gap-3">
              <StatCard
                label="Total P&L"
                value={formatPnl(stats.totalPnl)}
                sub={`${stats.totalTrades} closed trades`}
              />
              <StatCard
                label="Win rate"
                value={`${stats.winRate.toFixed(0)}%`}
              />
            </View>
            {/* Stats row 2 */}
            <View className="mb-6 flex-row gap-3">
              <StatCard label="Avg win" value={formatPnl(stats.avgWin)} />
              <StatCard label="Avg loss" value={formatPnl(stats.avgLoss)} />
            </View>

            {/* Open trades */}
            {openTrades.length > 0 && (
              <View className="mb-6">
                <Text className="mb-3 text-sm font-medium text-amber-400">Open positions</Text>
                {openTrades.map((t) => (
                  <TradeRow key={t.id} trade={t} onPress={() => openTrade(t)} />
                ))}
              </View>
            )}

            <Text className="mb-3 text-sm font-medium text-neutral-500">Recent closed</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-4">
            <TradeRow trade={item} onPress={() => openTrade(item)} />
          </View>
        )}
        ListEmptyComponent={
          <View className="px-4 py-8 items-center">
            <Text className="text-neutral-600">No closed trades yet</Text>
          </View>
        }
      />

      {selectedTrade && (
        <TradeDetailModal
          trade={selectedTrade}
          tags={tradeTags}
          onClose={() => { setSelectedTrade(null); setTradeTags([]); }}
        />
      )}
    </View>
  );
}
