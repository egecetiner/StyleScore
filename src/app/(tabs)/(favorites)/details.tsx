import { useLocalSearchParams } from "expo-router";
import { PollType } from "@/utils/types";
import PollsComponent from "@/components/Polls";

export default function Details() {
  const params = useLocalSearchParams();
  return <PollsComponent pollType={params.type as PollType} pathname="/details"/>;
}
