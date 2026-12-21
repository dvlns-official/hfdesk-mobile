import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  Pressable,
  Modal,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "../../components/Icon";
import { LogTradeModal } from "../../components/LogTradeModal";

import DashboardScreen from "./dashboard";
import SetupScreen, { type SetupsHandle } from "./setups";
import ThoughtsScreen from "./thoughts";
import ReviewScreen from "./review";
import RulesScreen from "./rules";
import SettingsScreen from "./settings";

const DRAWER_WIDTH = Dimensions.get("window").width * 0.74;
const ANIM_MS = 260;

type Screen = "dashboard" | "setups" | "thoughts" | "review" | "rules" | "settings";

const C = {
  bg: "#0a0a0a",
  surface: "#141414",
  surfaceHi: "#1c1c1c",
  border: "#262626",
  text: "#f5f5f5",
  muted: "#737373",
  dim: "#525252",
};

const DRAWER_ITEMS: { id: Screen; label: string; desc: string; icon: IconName }[] = [
  { id: "setups", label: "Setups", desc: "Capture and grade setups", icon: "setups" },
  { id: "review", label: "Review", desc: "Weekly reflection", icon: "review" },
  { id: "rules", label: "Rules", desc: "Pre-trade checklist", icon: "rules" },
  { id: "settings", label: "Settings", desc: "Account and preferences", icon: "settings" },
];

function BarTab({
  icon,
  label,
  active,
  onPress,
}: {
  icon: IconName;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.tab} onPress={onPress} activeOpacity={0.7}>
      <Icon name={icon} size={21} color={active ? C.text : C.dim} />
      <Text style={[styles.tabLabel, active && styles.tabLabelOn]}>{label}</Text>
      <View style={[styles.tabDot, active && styles.tabDotOn]} />
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<Screen>("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const setupsRef = useRef<SetupsHandle>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [dashKey, setDashKey] = useState(0);

  const drawerX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlay = useRef(new Animated.Value(0)).current;

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerX, { toValue: 0, duration: ANIM_MS, useNativeDriver: true }),
      Animated.timing(overlay, { toValue: 1, duration: ANIM_MS, useNativeDriver: true }),
    ]).start();
  }, [drawerX, overlay]);

  const closeDrawer = useCallback(() => {
    Animated.parallel([
      Animated.timing(drawerX, { toValue: -DRAWER_WIDTH, duration: ANIM_MS, useNativeDriver: true }),
      Animated.timing(overlay, { toValue: 0, duration: ANIM_MS, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  }, [drawerX, overlay]);

  function goTo(screen: Screen) {
    setActive(screen);
    closeDrawer();
  }

  function chooseSetup() {
    setSheetOpen(false);
    if (active === "setups") {
      setupsRef.current?.openForm();
    } else {
      setActive("setups");
      setTimeout(() => setupsRef.current?.openForm(), 120);
    }
  }

  function chooseTrade() {
    setSheetOpen(false);
    setTradeOpen(true);
  }

  const BAR_HEIGHT = 64;
  const BAR_BOTTOM = 14 + insets.bottom;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={{ flex: 1, paddingBottom: BAR_HEIGHT + BAR_BOTTOM + 8 }}>
        {active === "dashboard" && <DashboardScreen key={dashKey} />}
        {active === "setups" && <SetupScreen ref={setupsRef} />}
        {active === "thoughts" && <ThoughtsScreen />}
        {active === "review" && <ReviewScreen />}
        {active === "rules" && <RulesScreen />}
        {active === "settings" && <SettingsScreen />}
      </View>

      {drawerOpen && (
        <Animated.View style={[styles.overlay, { opacity: overlay }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.drawer,
          {
            width: DRAWER_WIDTH,
            transform: [{ translateX: drawerX }],
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 20,
          },
        ]}
        pointerEvents={drawerOpen ? "auto" : "none"}
      >
        <View style={styles.drawerHead}>
          <View>
            <Text style={styles.drawerTitle}>HF Desk</Text>
            <Text style={styles.drawerSub}>Deriv trading journal</Text>
          </View>
          <TouchableOpacity onPress={closeDrawer} style={styles.closeBtn} hitSlop={12}>
            <Icon name="close" size={18} color={C.muted} />
          </TouchableOpacity>
        </View>

        <View style={styles.drawerBody}>
          {DRAWER_ITEMS.map(({ id, label, desc, icon }) => {
            const on = active === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.drawerItem, on && styles.drawerItemOn]}
                onPress={() => goTo(id)}
                activeOpacity={0.7}
              >
                <View style={[styles.drawerIconBox, on && styles.drawerIconBoxOn]}>
                  <Icon name={icon} size={20} color={on ? C.text : C.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.drawerLabel, on && { color: C.text }]}>{label}</Text>
                  <Text style={styles.drawerDesc}>{desc}</Text>
                </View>
                <Icon name="chevronRight" size={16} color={on ? C.muted : C.border} />
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>

      {/* Floating bar: five equal slots so it stays symmetrical */}
      <View style={[styles.bar, { height: BAR_HEIGHT, bottom: BAR_BOTTOM }]}>
        <TouchableOpacity style={styles.tab} onPress={openDrawer} activeOpacity={0.7}>
          <Icon name="menu" size={22} color={C.muted} />
          <Text style={styles.tabLabel}>More</Text>
          <View style={styles.tabDot} />
        </TouchableOpacity>

        <BarTab
          icon="dashboard"
          label="Dashboard"
          active={active === "dashboard"}
          onPress={() => setActive("dashboard")}
        />

        <View style={styles.fabSlot}>
          <TouchableOpacity style={styles.fab} onPress={() => setSheetOpen(true)} activeOpacity={0.85}>
            <Icon name="add" size={28} color="#0a0a0a" />
          </TouchableOpacity>
        </View>

        <BarTab
          icon="thoughts"
          label="Thoughts"
          active={active === "thoughts"}
          onPress={() => setActive("thoughts")}
        />
        <BarTab
          icon="rules"
          label="Rules"
          active={active === "rules"}
          onPress={() => setActive("rules")}
        />
      </View>

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={() => setSheetOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheetOpen(false)}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.sheetGrab} />
            <TouchableOpacity style={styles.sheetItem} onPress={chooseTrade} activeOpacity={0.7}>
              <View style={styles.sheetIcon}>
                <Icon name="trendUp" size={20} color={C.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetLabel}>Log trade</Text>
                <Text style={styles.sheetDesc}>Entry, exit, lots and result</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetItem} onPress={chooseSetup} activeOpacity={0.7}>
              <View style={styles.sheetIcon}>
                <Icon name="camera" size={20} color={C.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetLabel}>Log setup</Text>
                <Text style={styles.sheetDesc}>Screenshot and grade a setup</Text>
              </View>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      <LogTradeModal
        visible={tradeOpen}
        onClose={() => setTradeOpen(false)}
        onSaved={() => {
          setActive("dashboard");
          setDashKey((k) => k + 1);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  overlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 10 },

  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: "#101010",
    zIndex: 20,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: C.border,
  },
  drawerHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
    marginBottom: 12,
  },
  drawerTitle: { color: C.text, fontSize: 20, fontWeight: "700", letterSpacing: -0.4 },
  drawerSub: { color: C.dim, fontSize: 12, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.surfaceHi,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerBody: { flex: 1, paddingHorizontal: 12 },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "transparent",
  },
  drawerItemOn: { backgroundColor: C.surface, borderColor: C.border },
  drawerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.surfaceHi,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerIconBoxOn: { backgroundColor: "#262626" },
  drawerLabel: { color: "#a3a3a3", fontSize: 15, fontWeight: "600" },
  drawerDesc: { color: C.dim, fontSize: 12, marginTop: 1 },

  bar: {
    position: "absolute",
    left: 14,
    right: 14,
    backgroundColor: C.surface,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 14,
    zIndex: 5,
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabLabel: { color: C.dim, fontSize: 10, fontWeight: "600" },
  tabLabelOn: { color: C.text },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "transparent" },
  tabDotOn: { backgroundColor: C.text },

  sheetBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  sheetGrab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#333", marginBottom: 12 },
  sheetItem: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 8 },
  sheetIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.surfaceHi, alignItems: "center", justifyContent: "center" },
  sheetLabel: { color: C.text, fontSize: 16, fontWeight: "600" },
  sheetDesc: { color: C.dim, fontSize: 12, marginTop: 2 },

  fabSlot: { flex: 1, alignItems: "center", justifyContent: "center" },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: C.text,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -26,
    borderWidth: 4,
    borderColor: C.bg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 12,
  },
});
