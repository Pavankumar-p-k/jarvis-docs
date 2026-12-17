// In-app audio preview using expo-audio: artwork-free player with play/pause,
// seek bar and elapsed/total time. Local files only.

import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { formatDuration } from "@/lib/files/format";

export function AudioPreview({ uri, name, theme }: { uri: string; name: string; theme: any }) {
  const player = useAudioPlayer({ uri }, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [scrub, setScrub] = useState<number | null>(null);
  const barWidth = useRef(1);

  // No manual pause on unmount: useAudioPlayer's own cleanup releases the
  // native player first, so a pause() here would hit an already-released
  // shared object and log "Cannot use shared object that was already released".
  // Releasing the player stops playback anyway.

  const duration = status?.duration ?? 0;
  const current = scrub ?? status?.currentTime ?? 0;
  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;

  const seekTo = (fraction: number) => {
    if (duration > 0) player.seekTo(fraction * duration);
    setScrub(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <View style={[styles.art, { backgroundColor: theme.surface2 }]}>
        <Icon name="musical-notes" size={64} color={theme.muted} />
      </View>

      <Text style={[styles.name, { color: theme.ink }]} numberOfLines={2}>
        {name}
      </Text>

      <View
        style={styles.barHit}
        onLayout={(e) => (barWidth.current = e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderRelease={(e) => {
          const x = e.nativeEvent.locationX;
          seekTo(Math.max(0, Math.min(1, x / barWidth.current)));
        }}
        onResponderMove={(e) => {
          const x = e.nativeEvent.locationX;
          setScrub(Math.max(0, Math.min(1, x / barWidth.current)) * duration);
        }}
        accessibilityRole="adjustable"
        accessibilityLabel="Seek"
      >
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { backgroundColor: theme.accent, width: `${ratio * 100}%` }]} />
          <View
            style={[
              styles.knob,
              { backgroundColor: theme.accent, left: `${ratio * 100}%` },
            ]}
          />
        </View>
      </View>

      <View style={styles.times}>
        <Text style={[styles.time, { color: theme.faint }]}>{formatDuration(current * 1000)}</Text>
        <Text style={[styles.time, { color: theme.faint }]}>
          {formatDuration(duration * 1000)}
        </Text>
      </View>

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back 10 seconds"
          onPress={() => void player.seekTo(Math.max(0, (status?.currentTime ?? 0) - 10))}
          hitSlop={10}
        >
          <Icon name="play-back" size={30} color={theme.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={status?.playing ? "Pause" : "Play"}
          onPress={() => (status?.playing ? player.pause() : player.play())}
          style={[styles.playBtn, { backgroundColor: theme.accent }]}
        >
          <Icon name={status?.playing ? "pause" : "play"} size={32} color={theme.paper} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Forward 10 seconds"
          onPress={() =>
            void player.seekTo(Math.min(duration, (status?.currentTime ?? 0) + 10))
          }
          hitSlop={10}
        >
          <Icon name="play-forward" size={30} color={theme.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center", padding: spacing.xl },
  art: {
    alignItems: "center",
    borderRadius: radius.xl,
    height: 180,
    justifyContent: "center",
    marginBottom: spacing.xl,
    width: 180,
  },
  name: {
    fontSize: 17,
    fontWeight: "700",
    maxWidth: "100%",
    textAlign: "center",
  },
  barHit: {
    justifyContent: "center",
    paddingVertical: spacing.lg,
    width: "100%",
  },
  track: {
    borderRadius: radius.full,
    height: 6,
    justifyContent: "center",
    width: "100%",
  },
  fill: {
    borderRadius: radius.full,
    height: "100%",
    position: "absolute",
  },
  knob: {
    borderRadius: 14,
    height: 14,
    marginLeft: -7,
    position: "absolute",
    width: 14,
  },
  times: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  time: { fontSize: 12, fontVariant: ["tabular-nums"] },
  controls: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xxl,
    marginTop: spacing.xl,
  },
  playBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 68,
    justifyContent: "center",
    width: 68,
  },
});
