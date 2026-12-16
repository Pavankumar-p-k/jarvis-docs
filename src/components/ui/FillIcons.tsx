import Svg, { Path } from "react-native-svg";

// Stroke-style tab icons: house (Home) and magnifier (Explore).
// SVG, so they render identically on every device — no font involved.
export function HomeIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 9.5 12 3l9 6.5V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-10.5zM9 22v-8h6v8"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PlusCircleIcon({ size = 28, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v8M8 12h8"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SearchIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Own message-bubble glyph: rounded bubble with a bottom-left tail and two
// text lines inside. Drawn as SVG so it can never render blank (Ionicons
// chatbubbles-outline clips on some devices).
export function MessagesIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 3h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-8l-2 4V17a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.5 8h9M7.5 12h5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function LayersIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Custom filled-outline icons: Ionicons *filled* glyphs render blank on
// some devices, so like/save use these SVG shapes instead. Active = solid
// purple fill; inactive = gray outline with transparent fill.
export function FillHeart({
  size = 20,
  activeColor,
  inactiveColor,
  filled,
}: {
  size?: number;
  activeColor: string;
  inactiveColor: string;
  filled: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2 4.5 6 4.5c2.2 0 3.9 1.3 4.8 3 .9-1.7 2.6-3 4.8-3 4 0 5.6 4.1 4 7.2C19.5 16.1 12 21 12 21z"
        fill={filled ? activeColor : "none"}
        stroke={filled ? activeColor : inactiveColor}
        strokeWidth={filled ? 0 : 2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FillBookmark({
  size = 20,
  activeColor,
  inactiveColor,
  filled,
}: {
  size?: number;
  activeColor: string;
  inactiveColor: string;
  filled: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1z"
        fill={filled ? activeColor : "none"}
        stroke={filled ? activeColor : inactiveColor}
        strokeWidth={filled ? 0 : 2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
