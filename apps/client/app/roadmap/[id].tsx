import { useLocalSearchParams } from "expo-router";
import { RoadmapResultScreen } from "@/features/onboarding";

export default function RoadmapRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoadmapResultScreen roadmapId={id ?? ""} />;
}
