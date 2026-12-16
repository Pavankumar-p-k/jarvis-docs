import { useEffect, useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import type { ChatDecor, ChatTheme } from "@/shared/chat-themes";

const AnimatedG = Animated.createAnimatedComponent(G);

interface Seed {
  x: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
}

function Shape({
  kind,
  color,
  seed,
}: {
  kind: ChatDecor["kind"];
  color: string;
  seed: Seed;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      seed.delay * 1000,
      withRepeat(withTiming(1, { duration: seed.duration * 1000 }), -1, false)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedProps = useAnimatedProps(() => {
    const p = progress.value;
    const y = 220 - p * 260;
    const opacity = p < 0.12 ? p / 0.12 : p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1;
    const x = seed.x + Math.sin(p * Math.PI * 2) * seed.drift;
    return { x, y, opacity: opacity * 0.55 };
  });

  const s = seed.size;
  return (
    <AnimatedG animatedProps={animatedProps}>
      {kind === "hearts" ? (
        <Path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill={color}
          scale={s / 24}
        />
      ) : kind === "petals" ? (
        <Ellipse cx={s / 2} cy={s / 2} rx={s * 0.25} ry={s * 0.42} fill={color} rotation={35} />
      ) : kind === "bubbles" ? (
        <Circle cx={s / 2} cy={s / 2} r={s * 0.38} fill="none" stroke={color} strokeWidth={2} />
      ) : (
        <Path
          d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
          fill={color}
          scale={s / 24}
        />
      )}
    </AnimatedG>
  );
}

/**
 * Insta-style floating decorations behind chat messages.
 * react-native-svg shapes driven by Reanimated loops; pointer-events-none.
 */
export function ChatDecorations({
  theme,
  isDark,
}: {
  theme: { decor?: ChatDecor };
  isDark: boolean;
}) {
  const decor = (theme as ChatTheme).decor;
  const seeds = useMemo<Seed[]>(() => {
    if (!decor) return [];
    return Array.from({ length: decor.count }, (_, i) => {
      const seed = (i + 1) * 137.5;
      return {
        x: 4 + ((seed * 37) % 88),
        size: 10 + ((seed * 13) % 10),
        duration: 9 + ((seed * 7) % 8),
        delay: (seed * 11) % 10,
        drift: 3 + ((seed * 5) % 5),
      };
    });
  }, [decor]);

  if (!decor) return null;
  const color = isDark ? decor.darkColor : decor.color;

  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice">
        {seeds.map((seed, i) => (
          <Shape key={i} kind={decor.kind} color={color} seed={seed} />
        ))}
      </Svg>
    </View>
  );
}
