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

// --- Screen imports ---
import DashboardScreen from "./dashboard";
import SetupScreen from "./setups";
import ThoughtsScreen from "./thoughts";
import ReviewScreen from "./review";
import RulesScreen from "./rules";
import SettingsScreen from "./settings";

const DRAWER_WIDTH = Dimensions.get("window").width * 0.75;
const ANIM_DURATION = 280;

type Screen = "dashboard" | "setups" | "thoughts" | "review" | "rules" | "settings";

const DRAWER_ITEMS: { id: Screen; label: string; icon: string; desc: string }[] = [
  { id: "setups",   label: "Setups",   icon: "📸", desc: "Chart patterns & screenshots" },
  { id: "review",   label: "Review",   icon: "📝", desc: "Weekly reflection prompts" },
  { id: "rules",    label: "Rules",    icon: "✓",  desc: "Trading rule checklist" },
  { id: "settings", label: "Settings", icon: "⚙",  desc: "Account & preferences" },
];

function ScreenRenderer({ screen }: { screen: Screen }) {
  switch (screen) {
    case "dashboard": return <DashboardScreen />;
    case "setups":    return <SetupScreen />;
    case "thoughts":  return <ThoughtsScreen />;
    case "review":    return <ReviewScreen />;
    case "rules":     return <RulesScreen />;
    case "settings":  return <SettingsScreen />;
  }
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const [activeScreen, setActiveScreen] = useState<Screen>("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: ANIM_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: ANIM_DURATION,
        useNativeDriver: true,
      }),
    ]).start();
  }, [drawerAnim, overlayAnim]);

  const closeDrawer = useCallback(() => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -DRAWER_WIDTH,
        duration: ANIM_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: ANIM_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => setDrawerOpen(false));
  }, [drawerAnim, overlayAnim]);

  function navigateTo(screen: Screen) {
    setActiveScreen(screen);
    closeDrawer();
  }

  const bottomBarHeight = 72 + insets.bottom;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Main content — padded so it doesn't sit under the bottom bar */}
      <View style={[styles.content, { paddingBottom: bottomBarHeight }]}>
        <ScreenRenderer screen={activeScreen} />
      </View>

      {/* Overlay behind drawer */}
      {drawerOpen && (
        <Animated.View
          style={[styles.overlay, { opacity: overlayAnim }]}
          pointerEvents="auto"
        >
          <Pressable style={StyleSheet.absoluteFill as any} onPress={closeDrawer} />
        </Animated.View>
      )}

      {/* Left drawer */}
      <Animated.View
        style={[
          styles.drawer,
          { width: DRAWER_WIDTH, transform: [{ translateX: drawerAnim }] },
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
        pointerEvents={drawerOpen ? "auto" : "none"}
      >
        {/* Drawer header */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>HF Desk</Text>
          <TouchableOpacity onPress={closeDrawer} hitSlop={12} style={styles.drawerClose}>
            <Text style={styles.drawerCloseText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Drawer items */}
        <View style={styles.drawerItems}>
          {DRAWER_ITEMS.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.drawerItem, isActive && styles.drawerItemActive]}
                onPress={() => navigateTo(item.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.drawerIconWrap, isActive && styles.drawerIconWrapActive]}>
                  <Text style={styles.drawerIcon}>{item.icon}</Text>
                </View>
                <View style={styles.drawerItemText}>
                  <Text style={[styles.drawerItemLabel, isActive && styles.drawerItemLabelActive]}>
                    {item.label}
                  </Text>
                  <Text style={styles.drawerItemDesc}>{item.desc}</Text>
                </View>
                {isActive && <View style={styles.drawerActiveDot} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Drawer footer */}
        <View style={styles.drawerFooter}>
          <Text style={styles.drawerFooterText}>Trading Journal</Text>
        </View>
      </Animated.View>

      {/* Floating bottom bar */}
      <View
        style={[
          styles.bottomBar,
          { height: bottomBarHeight, paddingBottom: insets.bottom + 8 },
        ]}
      >
        {/* Hamburger / menu button */}
        <TouchableOpacity
          style={styles.menuButton}
          onPress={openDrawer}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <View style={styles.hamburgerLine} />
          <View style={[styles.hamburgerLine, { width: 16 }]} />
          <View style={[styles.hamburgerLine, { width: 12 }]} />
        </TouchableOpacity>

        {/* Dashboard pill */}
        <TouchableOpacity
          style={[styles.navPill, activeScreen === "dashboard" && styles.navPillActive]}
          onPress={() => setActiveScreen("dashboard")}
          activeOpacity={0.8}
        >
          <Text style={styles.navPillIcon}>📊</Text>
          <Text style={[styles.navPillLabel, activeScreen === "dashboard" && styles.navPillLabelActive]}>
            Dashboard
          </Text>
        </TouchableOpacity>

        {/* Central FAB */}
        <TouchableOpacity style={styles.fab} activeOpacity={0.85}>
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>

        {/* Thoughts pill */}
        <TouchableOpacity
          style={[styles.navPill, activeScreen === "thoughts" && styles.navPillActive]}
          onPress={() => setActiveScreen("thoughts")}
          activeOpacity={0.8}
        >
          <Text style={styles.navPillIcon}>💭</Text>
          <Text style={[styles.navPillLabel, activeScreen === "thoughts" && styles.navPillLabelActive]}>
            Thoughts
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  content: {
    flex: 1,
  },

  /* Overlay */
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.6)",
    zIndex: 10,
  },

  /* Drawer */
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: "#111111",
    zIndex: 20,
    borderRightWidth: 1,
    borderRightColor: "#1f1f1f",
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#1f1f1f",
    marginBottom: 8,
  },
  drawerTitle: {
    color: "#f5f5f5",
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  drawerClose: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#1f1f1f",
    alignItems: "center",
    justifyContent: "center",
  },
  drawerCloseText: {
    color: "#a3a3a3",
    fontSize: 14,
  },
  drawerItems: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 4,
    gap: 12,
  },
  drawerItemActive: {
    backgroundColor: "#1a1a1a",
  },
  drawerIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#1f1f1f",
    alignItems: "center",
    justifyContent: "center",
  },
  drawerIconWrapActive: {
    backgroundColor: "#2a2a2a",
  },
  drawerIcon: {
    fontSize: 20,
  },
  drawerItemText: {
    flex: 1,
  },
  drawerItemLabel: {
    color: "#a3a3a3",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  drawerItemLabelActive: {
    color: "#f5f5f5",
  },
  drawerItemDesc: {
    color: "#525252",
    fontSize: 12,
  },
  drawerActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#f5f5f5",
  },
  drawerFooter: {
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#1f1f1f",
  },
  drawerFooterText: {
    color: "#404040",
    fontSize: 12,
  },

  /* Bottom bar */
  bottomBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 12,
    backgroundColor: "#161616",
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 16,
    zIndex: 5,
  },
  menuButton: {
    width: 36,
    height: 36,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 5,
    paddingLeft: 2,
  },
  hamburgerLine: {
    width: 20,
    height: 2,
    backgroundColor: "#737373",
    borderRadius: 2,
  },
  navPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  navPillActive: {
    backgroundColor: "#262626",
  },
  navPillIcon: {
    fontSize: 16,
  },
  navPillLabel: {
    color: "#525252",
    fontSize: 13,
    fontWeight: "600",
  },
  navPillLabelActive: {
    color: "#e5e5e5",
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -20, // lift above bar
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
  fabIcon: {
    color: "#0a0a0a",
    fontSize: 28,
    fontWeight: "300",
    lineHeight: 32,
    marginTop: Platform.OS === "android" ? -2 : 0,
  },
});
