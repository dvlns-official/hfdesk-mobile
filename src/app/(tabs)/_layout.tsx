/**
 * Custom navigation shell
 * ─ Floating bottom bar: Hamburger · Dashboard · FAB "+" · Thoughts
 * ─ Left sliding drawer: Setups · Review · Rules · Settings
 * ─ FAB opens the Log Setup modal (passes control to Setups screen via prop)
 *
 * Icons: clean monochrome SVG-style via Unicode / thin text symbols.
 * No emoji, no colour. Everything adapts to the dark theme automatically.
 */

import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DashboardScreen from "./dashboard";
import SetupScreen, { type SetupsHandle } from "./setups";
import ThoughtsScreen from "./thoughts";
import ReviewScreen from "./review";
import RulesScreen from "./rules";
import SettingsScreen from "./settings";

const DRAWER_WIDTH = Dimensions.get("window").width * 0.72;
const ANIM_MS = 260;
type Screen = "dashboard" | "setups" | "thoughts" | "review" | "rules" | "settings";

// ── Monochrome icon glyphs ──────────────────────────────────────────────────
// Using clean thin Unicode characters that read as icons in the dark theme.
const ICONS = {
  bars:     "≡",   // hamburger
  chart:    "▦",   // dashboard (bar-chart approximation)
  thought:  "◎",   // thoughts / circles
  plus:     "+",   // FAB
  camera:   "⬛",   // setups (use a custom path below)
  calendar: "▤",   // review
  check:    "✓",   // rules
  gear:     "⚙",   // settings
  close:    "×",   // drawer close
  arrow:    "›",   // active indicator
} as const;

// Better approach — custom SVG-ish drawn with Views for icons that matter
function IconBars({ color = "#737373" }: { color?: string }) {
  return (
    <View style={{ gap: 4, alignItems: "flex-start" }}>
      <View style={[styles.hLine, { backgroundColor: color, width: 20 }]} />
      <View style={[styles.hLine, { backgroundColor: color, width: 15 }]} />
      <View style={[styles.hLine, { backgroundColor: color, width: 11 }]} />
    </View>
  );
}

function IconGrid({ color = "#737373" }: { color?: string }) {
  // 2×2 grid = dashboard / charts
  return (
    <View style={{ gap: 3 }}>
      <View style={{ flexDirection: "row", gap: 3 }}>
        <View style={[styles.gridCell, { backgroundColor: color }]} />
        <View style={[styles.gridCell, { backgroundColor: color, opacity: 0.6 }]} />
      </View>
      <View style={{ flexDirection: "row", gap: 3 }}>
        <View style={[styles.gridCell, { backgroundColor: color, opacity: 0.4 }]} />
        <View style={[styles.gridCell, { backgroundColor: color, opacity: 0.8 }]} />
      </View>
    </View>
  );
}

function IconBubble({ color = "#737373" }: { color?: string }) {
  // Thought bubble — circle with a dot
  return (
    <View style={[styles.bubble, { borderColor: color }]}>
      <View style={[styles.bubbleDot, { backgroundColor: color }]} />
    </View>
  );
}

function IconCamera({ color = "#737373" }: { color?: string }) {
  return (
    <View style={[styles.cameraBody, { borderColor: color }]}>
      <View style={[styles.cameraLens, { borderColor: color }]} />
      <View style={[styles.cameraNotch, { backgroundColor: color }]} />
    </View>
  );
}

function IconCalendar({ color = "#737373" }: { color?: string }) {
  return (
    <View style={[styles.calBody, { borderColor: color }]}>
      <View style={styles.calLines}>
        <View style={[styles.calLine, { backgroundColor: color }]} />
        <View style={[styles.calLine, { backgroundColor: color, width: 10 }]} />
      </View>
    </View>
  );
}

function IconCheck({ color = "#737373" }: { color?: string }) {
  return (
    <View style={styles.checkWrap}>
      <View style={[styles.checkStem, { backgroundColor: color }]} />
      <View style={[styles.checkBar, { backgroundColor: color }]} />
    </View>
  );
}

function IconGear({ color = "#737373" }: { color?: string }) {
  // Simple circle with a ring — readable at small sizes
  return (
    <View style={[styles.gearOuter, { borderColor: color }]}>
      <View style={[styles.gearInner, { borderColor: color }]} />
    </View>
  );
}

// ── Drawer config ───────────────────────────────────────────────────────────
type DrawerItem = {
  id: Screen;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ color?: string }>;
};

const DRAWER_ITEMS: DrawerItem[] = [
  { id: "setups",   label: "Setups",   desc: "Capture & grade setups",    Icon: IconCamera },
  { id: "review",   label: "Review",   desc: "Weekly reflection",          Icon: IconCalendar },
  { id: "rules",    label: "Rules",    desc: "Trading rule checklist",     Icon: IconCheck },
  { id: "settings", label: "Settings", desc: "Account & preferences",      Icon: IconGear },
];

// ── Main layout ─────────────────────────────────────────────────────────────
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<Screen>("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Ref to trigger the Log Setup form from FAB
  const setupsRef = useRef<SetupsHandle>(null);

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

  function handleFAB() {
    // If on setups screen, open form directly
    if (active === "setups") {
      setupsRef.current?.openForm();
    } else {
      // Navigate to setups and open form
      setActive("setups");
      // Small delay to let the screen mount before opening the form
      setTimeout(() => setupsRef.current?.openForm(), 80);
    }
  }

  // Bottom bar sits 16px above safe area, 68px tall
  const BAR_HEIGHT = 60;
  const BAR_BOTTOM = 16 + insets.bottom;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Screen content — padded so it clears the floating bar */}
      <View style={{ flex: 1, paddingBottom: BAR_HEIGHT + BAR_BOTTOM + 8 }}>
        {active === "dashboard" && <DashboardScreen />}
        {active === "setups"    && <SetupScreen ref={setupsRef} />}
        {active === "thoughts"  && <ThoughtsScreen />}
        {active === "review"    && <ReviewScreen />}
        {active === "rules"     && <RulesScreen />}
        {active === "settings"  && <SettingsScreen />}
      </View>

      {/* Overlay */}
      {drawerOpen && (
        <Animated.View style={[styles.overlay, { opacity: overlay }]} pointerEvents="auto">
          <Pressable style={StyleSheet.absoluteFill as any} onPress={closeDrawer} />
        </Animated.View>
      )}

      {/* Left drawer */}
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
        {/* Header */}
        <View style={styles.drawerHead}>
          <Text style={styles.drawerTitle}>HF Desk</Text>
          <TouchableOpacity onPress={closeDrawer} style={styles.closeBtn} hitSlop={12}>
            <Text style={styles.closeTxt}>×</Text>
          </TouchableOpacity>
        </View>

        {/* Items */}
        <View style={styles.drawerBody}>
          {DRAWER_ITEMS.map(({ id, label, desc, Icon }) => {
            const isActive = active === id;
            const color = isActive ? "#e5e5e5" : "#606060";
            return (
              <TouchableOpacity
                key={id}
                style={[styles.drawerItem, isActive && styles.drawerItemOn]}
                onPress={() => goTo(id)}
                activeOpacity={0.65}
              >
                <View style={[styles.drawerIconBox, isActive && styles.drawerIconBoxOn]}>
                  <Icon color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.drawerLabel, { color }]}>{label}</Text>
                  <Text style={styles.drawerDesc}>{desc}</Text>
                </View>
                {isActive && <View style={styles.activePip} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Footer */}
        <Text style={styles.drawerFooter}>Trading Journal</Text>
      </Animated.View>

      {/* ── Floating bottom bar ── */}
      <View
        style={[
          styles.bar,
          {
            height: BAR_HEIGHT,
            bottom: BAR_BOTTOM,
          },
        ]}
      >
        {/* Hamburger */}
        <TouchableOpacity
          style={styles.barBtn}
          onPress={openDrawer}
          activeOpacity={0.7}
          hitSlop={10}
        >
          <IconBars color="#888" />
        </TouchableOpacity>

        {/* Dashboard pill */}
        <TouchableOpacity
          style={[styles.pill, active === "dashboard" && styles.pillOn]}
          onPress={() => setActive("dashboard")}
          activeOpacity={0.75}
        >
          <IconGrid color={active === "dashboard" ? "#e5e5e5" : "#666"} />
          <Text style={[styles.pillTxt, active === "dashboard" && styles.pillTxtOn]}>
            Dashboard
          </Text>
        </TouchableOpacity>

        {/* FAB */}
        <TouchableOpacity style={styles.fab} onPress={handleFAB} activeOpacity={0.85}>
          <Text style={styles.fabTxt}>+</Text>
        </TouchableOpacity>

        {/* Thoughts pill */}
        <TouchableOpacity
          style={[styles.pill, active === "thoughts" && styles.pillOn]}
          onPress={() => setActive("thoughts")}
          activeOpacity={0.75}
        >
          <IconBubble color={active === "thoughts" ? "#e5e5e5" : "#666"} />
          <Text style={[styles.pillTxt, active === "thoughts" && styles.pillTxtOn]}>
            Thoughts
          </Text>
        </TouchableOpacity>

        {/* Spacer matching hamburger width */}
        <View style={styles.barBtn} />
      </View>
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },

  // Icon primitives
  hLine: { height: 1.5, borderRadius: 2 },
  gridCell: { width: 7, height: 7, borderRadius: 2 },
  bubble: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 1.5, alignItems: "center", justifyContent: "center",
  },
  bubbleDot: { width: 4, height: 4, borderRadius: 2 },
  cameraBody: {
    width: 18, height: 14, borderRadius: 3,
    borderWidth: 1.5, alignItems: "center", justifyContent: "center",
    flexDirection: "row", gap: 0,
  },
  cameraLens: { width: 7, height: 7, borderRadius: 4, borderWidth: 1.5 },
  cameraNotch: { position: "absolute", top: -1, left: 4, width: 4, height: 2, borderRadius: 1 },
  calBody: {
    width: 16, height: 16, borderRadius: 3,
    borderWidth: 1.5, padding: 3, justifyContent: "flex-end",
  },
  calLines: { gap: 2.5 },
  calLine: { height: 1.5, width: 12, borderRadius: 1 },
  checkWrap: { width: 18, height: 18, alignItems: "center", justifyContent: "center" },
  checkStem: { position: "absolute", width: 1.5, height: 10, borderRadius: 1, left: 10, top: 4, transform: [{ rotate: "40deg" }] },
  checkBar:  { position: "absolute", width: 1.5, height: 6,  borderRadius: 1, left: 4,  top: 10, transform: [{ rotate: "-50deg" }] },
  gearOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  gearInner: { width: 6, height: 6, borderRadius: 3, borderWidth: 1.5 },

  // Overlay
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 10 },

  // Drawer
  drawer: {
    position: "absolute", top: 0, left: 0, bottom: 0,
    backgroundColor: "#111", zIndex: 20,
    borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: "#222",
  },
  drawerHead: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 22, paddingBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#222",
    marginBottom: 10,
  },
  drawerTitle: { color: "#e5e5e5", fontSize: 18, fontWeight: "700", letterSpacing: -0.4 },
  closeBtn: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: "#1e1e1e", alignItems: "center", justifyContent: "center",
  },
  closeTxt: { color: "#888", fontSize: 18, lineHeight: 22 },
  drawerBody: { flex: 1, paddingHorizontal: 10, paddingTop: 4 },
  drawerItem: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 11, paddingHorizontal: 10, borderRadius: 12, marginBottom: 2,
  },
  drawerItemOn: { backgroundColor: "#1a1a1a" },
  drawerIconBox: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: "#1c1c1c", alignItems: "center", justifyContent: "center",
  },
  drawerIconBoxOn: { backgroundColor: "#252525" },
  drawerLabel: { fontSize: 14, fontWeight: "600", marginBottom: 1 },
  drawerDesc:  { fontSize: 11, color: "#484848" },
  activePip:   { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "#e5e5e5" },
  drawerFooter: { color: "#333", fontSize: 11, paddingHorizontal: 22, paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#1e1e1e" },

  // Bottom bar
  bar: {
    position: "absolute", left: 14, right: 14,
    backgroundColor: "#141414",
    borderRadius: 20,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth, borderColor: "#282828",
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 14,
    zIndex: 5,
  },
  barBtn: {
    width: 36, height: 36,
    alignItems: "center", justifyContent: "center",
  },
  pill: {
    flexDirection: "row", alignItems: "center", gap: 7,
    paddingVertical: 7, paddingHorizontal: 12, borderRadius: 16,
  },
  pillOn: { backgroundColor: "#212121" },
  pillTxt: { color: "#555", fontSize: 12, fontWeight: "600" },
  pillTxtOn: { color: "#d4d4d4" },
  fab: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: "#f0f0f0",
    alignItems: "center", justifyContent: "center",
    marginTop: -22, // lift above the bar
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 10,
  },
  fabTxt: {
    color: "#111", fontSize: 26, fontWeight: "300",
    lineHeight: 30,
    marginTop: Platform.OS === "android" ? -2 : 0,
  },
});
