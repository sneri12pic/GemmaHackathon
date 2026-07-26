import { useLocalSearchParams } from "expo-router";
import { StudyRoomScreen } from "@/features/study-room";

export default function StudyRoomRoute() {
  const { roadmapId } = useLocalSearchParams<{ roadmapId?: string }>();
  return <StudyRoomScreen roadmapId={roadmapId} />;
}
