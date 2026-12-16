// In-app video preview using expo-video (ExoPlayer on Android).
// Plays local content:// and file:// URIs — fully offline.

import { StyleSheet, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

export function VideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center" },
  video: { backgroundColor: "#000", height: "100%", width: "100%" },
});
