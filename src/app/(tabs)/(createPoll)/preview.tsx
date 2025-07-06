import { useLocalSearchParams } from "expo-router";
import PreviewComponent from "@/components/Preview";

export default function Preview() {
  const params = useLocalSearchParams();

  return <PreviewComponent params={params} />;
}
