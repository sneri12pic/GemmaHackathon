import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@/src/theme/tokens";
import { getRoadmap, type Roadmap } from "../api/onboardingApi";

export function RoadmapResultScreen({ roadmapId }: { roadmapId: string }) {
  const router = useRouter();
  const roadmap = useQuery({
    queryKey: ["roadmap", roadmapId],
    queryFn: () => getRoadmap(roadmapId),
    enabled: Boolean(roadmapId),
    retry: 2,
  });

  return <SafeAreaView style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.topBar}>
        <View style={styles.brand}><View style={styles.brandMark}><Feather name="feather" size={18} color="#FFFFFF" /></View><Text style={styles.brandName}>Study Room</Text></View>
        <Pressable accessibilityRole="button" onPress={() => router.replace("/" as never)} style={styles.newTreeButton}><Feather name="plus" size={17} color={tokens.color.greenPrimary} /><Text style={styles.newTreeLabel}>New Tree</Text></Pressable>
      </View>

      {roadmap.isLoading && <View style={styles.stateCard} accessibilityLiveRegion="polite"><ActivityIndicator size="large" color={tokens.color.greenPrimary} /><Text style={styles.stateTitle}>Opening your Tree…</Text></View>}
      {roadmap.isError && <View style={styles.stateCard}>
        <View style={styles.errorIcon}><Feather name="alert-circle" size={26} color={colors.error} /></View>
        <Text style={styles.stateTitle}>We couldn’t open this Tree.</Text>
        <Text style={styles.stateBody}>{roadmap.error instanceof Error ? roadmap.error.message : "Check the API connection and try again."}</Text>
        <Pressable accessibilityRole="button" onPress={() => roadmap.refetch()} style={styles.primaryButton}><Text style={styles.primaryLabel}>Retry</Text><Feather name="refresh-cw" size={17} color="#FFFFFF" /></Pressable>
      </View>}
      {roadmap.data && <RoadmapTree roadmap={roadmap.data} />}
      {roadmap.data && <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/study-room", params: { roadmapId } } as never)} style={styles.studyRoomButton}><Text style={styles.studyRoomLabel}>Enter Study Room</Text><Feather name="arrow-right" size={18} color="#FFFFFF" /></Pressable>}
    </ScrollView>
  </SafeAreaView>;
}

function RoadmapTree({ roadmap }: { roadmap: Roadmap }) {
  const levels = buildLevels(roadmap);
  return <>
    <View style={styles.successBanner}><View style={styles.successIcon}><Feather name="check" size={20} color={tokens.color.greenPrimary} /></View><Text style={styles.successText}>Your learning Tree is ready</Text></View>
    <View style={styles.hero}>
      <Text style={styles.eyebrow}>YOUR ROADMAP</Text>
      <Text style={styles.heading}>{roadmap.title}</Text>
      {roadmap.description && <Text style={styles.body}>{roadmap.description}</Text>}
    </View>
    <ScrollView horizontal contentContainerStyle={styles.tree} showsHorizontalScrollIndicator={false} accessibilityLabel={`${roadmap.title} roadmap with ${roadmap.nodes.length} topics`}>
      {levels.map((nodes, index) => <View key={index} style={styles.levelGroup}>
        <Text style={styles.levelLabel}>{index === 0 ? "Start here" : `Level ${index + 1}`}</Text>
        <View style={styles.levelColumn}>
          {nodes.map((node) => <View key={node.id} accessible accessibilityLabel={`${node.title}, ${node.status}`} style={[styles.nodeCard, node.status === "locked" && styles.nodeLocked, node.status === "active" && styles.nodeActive, node.status === "completed" && styles.nodeCompleted]}>
            <View style={styles.nodeTop}>
              <View style={[styles.statusDot, node.status === "locked" && styles.statusLocked, node.status === "completed" && styles.statusCompleted]} />
              <Text style={styles.nodeStatus}>{node.status}</Text>
              {node.difficulty && <Text style={styles.nodeMeta}>Difficulty {node.difficulty}</Text>}
            </View>
            <Text style={styles.nodeTitle}>{node.title}</Text>
            {node.description && <Text numberOfLines={3} style={styles.nodeDescription}>{node.description}</Text>}
            {node.estimatedMinutes !== undefined && <View style={styles.time}><Feather name="clock" size={14} color={tokens.color.textSecondary} /><Text style={styles.nodeMeta}>{node.estimatedMinutes} min</Text></View>}
          </View>)}
        </View>
        {index < levels.length - 1 && <View accessibilityElementsHidden style={styles.connector}><Feather name="arrow-right" size={22} color={tokens.color.greenPrimary} /></View>}
      </View>)}
    </ScrollView>
    <View style={styles.legend}>
      <Legend color={tokens.color.greenPrimary} label="Ready" />
      <Legend color={tokens.color.progressInactive} label="Locked" />
      <Legend color="#4E7138" label="Completed" />
    </View>
  </>;
}

function Legend({ color, label }: { color: string; label: string }) {
  return <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: color }]} /><Text style={styles.legendLabel}>{label}</Text></View>;
}

function buildLevels(roadmap: Roadmap) {
  const nodeById = new Map(roadmap.nodes.map((node) => [node.id, node]));
  const parents = new Map<string, string[]>();
  for (const node of roadmap.nodes) parents.set(node.id, []);
  for (const edge of roadmap.edges) {
    if (nodeById.has(edge.sourceNodeId) && nodeById.has(edge.targetNodeId)) parents.get(edge.targetNodeId)?.push(edge.sourceNodeId);
  }
  const cache = new Map<string, number>();
  const depth = (id: string, visiting = new Set<string>()): number => {
    if (cache.has(id)) return cache.get(id) as number;
    if (visiting.has(id)) return 0;
    const nextVisiting = new Set(visiting).add(id);
    const nodeParents = parents.get(id) ?? [];
    const result = nodeParents.length ? 1 + Math.max(...nodeParents.map((parent) => depth(parent, nextVisiting))) : 0;
    cache.set(id, result);
    return result;
  };
  const groups: Roadmap["nodes"][] = [];
  for (const node of roadmap.nodes) {
    const index = depth(node.id);
    (groups[index] ??= []).push(node);
  }
  return groups;
}

const colors = { error: "#9C3C2D", errorPale: "#FBEFEA" };
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: tokens.color.bgApp },
  page: { flexGrow: 1, width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: tokens.space[6], paddingTop: tokens.space[5], paddingBottom: tokens.space[10], gap: tokens.space[5] },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: tokens.space[2] },
  brandMark: { width: 32, height: 32, borderRadius: 10, backgroundColor: tokens.color.greenPrimary, alignItems: "center", justifyContent: "center" },
  brandName: { color: tokens.color.textPrimary, fontWeight: "800" },
  newTreeButton: { flexDirection: "row", alignItems: "center", gap: tokens.space[2], paddingVertical: 10, paddingHorizontal: tokens.space[3], borderRadius: tokens.radius.sm, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface },
  newTreeLabel: { color: tokens.color.greenPrimary, fontWeight: "800" },
  stateCard: { minHeight: 430, alignItems: "center", justifyContent: "center", gap: tokens.space[3], padding: tokens.space[6], borderRadius: tokens.radius.lg, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface },
  stateTitle: { color: tokens.color.textPrimary, fontSize: 22, fontWeight: "800", textAlign: "center" },
  stateBody: { maxWidth: 440, color: tokens.color.textSecondary, lineHeight: 22, textAlign: "center" },
  errorIcon: { width: 58, height: 58, alignItems: "center", justifyContent: "center", borderRadius: 29, backgroundColor: colors.errorPale },
  primaryButton: { flexDirection: "row", alignItems: "center", gap: tokens.space[2], minHeight: 50, paddingHorizontal: tokens.space[5], borderRadius: tokens.radius.md, backgroundColor: tokens.color.greenPrimary },
  primaryLabel: { color: "#FFFFFF", fontWeight: "800" },
  studyRoomButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: tokens.space[2], minHeight: 52, paddingHorizontal: tokens.space[5], borderRadius: tokens.radius.md, backgroundColor: tokens.color.greenPrimary },
  studyRoomLabel: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  successBanner: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: tokens.space[2], paddingVertical: tokens.space[2], paddingHorizontal: tokens.space[3], borderRadius: tokens.radius.pill, backgroundColor: tokens.color.greenPale },
  successIcon: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  successText: { color: tokens.color.textPrimary, fontSize: 13, fontWeight: "800" },
  hero: { gap: tokens.space[2] },
  eyebrow: { color: tokens.color.greenPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1.25 },
  heading: { maxWidth: 760, color: tokens.color.textPrimary, fontSize: 36, lineHeight: 43, fontWeight: "800", letterSpacing: -0.7 },
  body: { maxWidth: 720, color: tokens.color.textSecondary, fontSize: 16, lineHeight: 24 },
  tree: { minWidth: "100%", alignItems: "flex-start", paddingVertical: tokens.space[5], paddingHorizontal: tokens.space[2] },
  levelGroup: { flexDirection: "row", alignItems: "center" },
  levelLabel: { position: "absolute", top: -28, left: 0, color: tokens.color.textSecondary, fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  levelColumn: { width: 245, gap: tokens.space[3] },
  connector: { width: 58, alignItems: "center" },
  nodeCard: { minHeight: 142, padding: tokens.space[4], gap: tokens.space[2], borderWidth: 1, borderColor: tokens.color.greenPrimary, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface },
  nodeLocked: { borderColor: tokens.color.progressInactive, backgroundColor: "#F2F1EE" },
  nodeActive: { borderWidth: 2, backgroundColor: tokens.color.greenPale },
  nodeCompleted: { borderColor: "#6F984F", backgroundColor: "#F3F8EF", shadowColor: "#6F984F", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  nodeTop: { flexDirection: "row", alignItems: "center", gap: tokens.space[2] },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: tokens.color.greenPrimary },
  statusLocked: { backgroundColor: tokens.color.progressInactive },
  statusCompleted: { backgroundColor: "#4E7138" },
  nodeStatus: { color: tokens.color.textSecondary, fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.7 },
  nodeMeta: { marginLeft: "auto", color: tokens.color.textSecondary, fontSize: 11 },
  nodeTitle: { color: tokens.color.textPrimary, fontSize: 16, lineHeight: 21, fontWeight: "800" },
  nodeDescription: { color: tokens.color.textSecondary, fontSize: 12, lineHeight: 18 },
  time: { marginTop: "auto", flexDirection: "row", alignItems: "center", gap: tokens.space[1], alignSelf: "flex-start" },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space[4], padding: tokens.space[3], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface },
  legendItem: { flexDirection: "row", alignItems: "center", gap: tokens.space[2] },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendLabel: { color: tokens.color.textSecondary, fontSize: 12 },
});
