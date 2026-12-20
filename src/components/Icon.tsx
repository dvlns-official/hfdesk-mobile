import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";

// Curated icon set (Feather: thin, monochrome line icons). Colour is always
// passed in from the theme, never baked in.
const GLYPHS = {
  menu: "menu",
  dashboard: "grid",
  thoughts: "message-circle",
  setups: "image",
  review: "book-open",
  rules: "check-square",
  settings: "settings",
  add: "plus",
  close: "x",
  check: "check",
  chevronRight: "chevron-right",
  chevronLeft: "chevron-left",
  trendUp: "trending-up",
  trendDown: "trending-down",
  activity: "activity",
  target: "target",
  clock: "clock",
  calendar: "calendar",
  camera: "camera",
  trash: "trash-2",
  edit: "edit-2",
  logout: "log-out",
  user: "user",
  filter: "sliders",
} as const satisfies Record<string, ComponentProps<typeof Feather>["name"]>;

export type IconName = keyof typeof GLYPHS;

export function Icon({
  name,
  size = 20,
  color = "#a3a3a3",
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <Feather name={GLYPHS[name]} size={size} color={color} />;
}
