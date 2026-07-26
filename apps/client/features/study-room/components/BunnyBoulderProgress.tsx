import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import { tokens } from "@/src/theme/tokens";

type Props = {
  /** A presentation-only value. Session timing and persistence belong to the caller. */
  progress?: number;
  isSessionActive?: boolean;
  accessibilityLabel?: string;
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/**
 * A quiet, non-numeric study-progress indicator. The bunny's pressing motion and
 * boulder's gentle rotation only run while the caller marks a session active.
 */
export function BunnyBoulderProgress({ progress = 0.28, isSessionActive = false, accessibilityLabel = "Study progress is shown by a bunny gently pushing a boulder along a grass path." }: Props) {
  const progressValue = useRef(new Animated.Value(clamp(progress))).current;
  const pushValue = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    Animated.timing(progressValue, { toValue: clamp(progress), duration: reduceMotion ? 1 : 750, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress, progressValue, reduceMotion]);

  useEffect(() => {
    pushValue.stopAnimation();
    if (!isSessionActive || reduceMotion) {
      pushValue.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pushValue, { toValue: 1, duration: 780, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pushValue, { toValue: 0, duration: 780, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [isSessionActive, pushValue, reduceMotion]);

  const fillWidth = progressValue.interpolate({ inputRange: [0, 1], outputRange: ["0%", "96%"] });
  const journeyLeft = progressValue.interpolate({ inputRange: [0, 1], outputRange: ["0%", "73%"] });
  const sceneTransform = [
    { translateX: pushValue.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) },
    { translateY: pushValue.interpolate({ inputRange: [0, 1], outputRange: [0, 2] }) },
    { rotate: pushValue.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "1.5deg"] }) },
  ];

  return (
    <View accessibilityLabel={accessibilityLabel} accessible style={styles.region}>
      <Text style={styles.message}>{isSessionActive ? "A little further, at your own pace." : "Your path is waiting whenever you are."}</Text>
      <View style={styles.track}>
        <View pointerEvents="none" style={styles.grassBase} />
        <Animated.View pointerEvents="none" style={[styles.grassComplete, { width: fillWidth }]} />
        <Text accessible={false} style={[styles.sprout, styles.sproutOne]}>♧</Text>
        <Text accessible={false} style={[styles.sprout, styles.sproutTwo]}>♧</Text>
        <Text accessible={false} style={[styles.sprout, styles.sproutThree]}>♧</Text>
        <Animated.View pointerEvents="none" style={[styles.journey, { left: journeyLeft }]}>
          <Animated.View style={[styles.scene, { transform: sceneTransform }]}>
            <Image accessibilityIgnoresInvertColors resizeMode="contain" source={require("../../../assets/study-room-bunny-boulder.png")} style={styles.companionArt} />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  region: { flex: 1, minWidth: 360, justifyContent: "center" },
  message: { color: tokens.color.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: 4, textAlign: "center" },
  track: { height: 70, overflow: "visible", position: "relative" },
  grassBase: { backgroundColor: tokens.color.progressInactive, borderRadius: 99, height: 11, left: 0, opacity: 0.92, position: "absolute", right: 0, top: 43 },
  grassComplete: { backgroundColor: "#6FA33F", borderRadius: 99, height: 11, left: 0, position: "absolute", top: 43 },
  sprout: { fontSize: 25, lineHeight: 30, position: "absolute", top: 17 },
  sproutReached: { color: "#88AD58" },
  sproutFuture: { color: tokens.color.progressInactive },
  sproutOne: { left: "14%" }, sproutTwo: { left: "52%" }, sproutThree: { left: "85%" },
  journey: { height: 116, position: "absolute", top: -42, width: 170 },
  scene: { height: 116, width: 170 },
  companionArt: { height: 116, width: 170 },
});
