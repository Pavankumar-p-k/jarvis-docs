import { View, Animated, StyleSheet } from "react-native";
import { useEffect, useRef } from "react";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

function SkeletonPulse({ style }: { style?: object }) {
  const { theme } = useAuth();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.15,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ backgroundColor: theme.line, borderRadius: radius.sm, opacity }, style]}
    />
  );
}

export function PostCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <SkeletonPulse style={styles.avatar} />
        <View style={styles.headerText}>
          <SkeletonPulse style={{ width: 100, height: 13 }} />
          <SkeletonPulse style={{ width: 60, height: 11, marginTop: 6 }} />
        </View>
      </View>
      <SkeletonPulse style={styles.bodyText} />
      <SkeletonPulse style={styles.bodyText2} />
      <SkeletonPulse style={styles.imagePlaceholder} />
      <View style={styles.footer}>
        <SkeletonPulse style={{ width: 56, height: 18, borderRadius: radius.full }} />
        <SkeletonPulse style={{ width: 40, height: 18, borderRadius: radius.full }} />
      </View>
    </View>
  );
}

export function FeedLoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </View>
  );
}

export function LoadingState() {
  return <FeedLoadingSkeleton count={3} />;
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
  },
  avatar: {
    height: 40,
    width: 40,
  },
  headerText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  bodyText: {
    height: 13,
    marginTop: spacing.md,
    width: "90%",
  },
  bodyText2: {
    height: 13,
    marginTop: 6,
    width: "60%",
  },
  imagePlaceholder: {
    height: 200,
    marginTop: spacing.md,
    width: "100%",
    borderRadius: radius.md,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
