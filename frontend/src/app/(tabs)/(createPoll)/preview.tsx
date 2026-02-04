import PreviewComponent from "@/components/Preview";
import { useLocalSearchParams } from "expo-router";


export default function Preview() {
  const params = useLocalSearchParams();

  return (
    <PreviewComponent params={params} />
  );
}
