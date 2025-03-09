import MediaContainer from "@/components/MediaContainer";
import FavRateIt from "@/components/RateIt/FavRateIt";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useEvent } from "expo";
import { useLocalSearchParams, usePathname } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet, View, Button, Pressable, Text } from "react-native";
import BestPieceIcon from "@/assets/icons/best-piece-add.svg";
import HotOrNotIcon from "@/assets/icons/hot-or-not.svg";
import TopRatedIcon from "@/assets/icons/rate-it-add.svg";
import CompetitionIcon from "@/assets/icons/competition-add.svg";
import VoteButton from "@/components/VoteButton";
import { styles } from "./addContent.styles";

export default function Preview() {
  const params = useLocalSearchParams();
  const pathname = usePathname();

  const media = JSON.parse(params.media as string).map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });
  let icon;
  switch (params.type) {
    case PollType.HotOrNot:
      icon = HotOrNotIcon;
      break;
    case PollType.BestPiece:
      icon = BestPieceIcon;
      break;
    case PollType.RateIt:
      icon = TopRatedIcon;
      break;
    case PollType.Competition:
      icon = CompetitionIcon;
      break;
    default:
      icon = HotOrNotIcon;
  }

  const handlePress = () => {
    console.log("asd");
  };

  return (
    <View>
      <TitleContainer title={params.title as string} icon={icon} />
      <MediaContainer
        isVisible={pathname === "/preview"}
        medias={media}
        isVoted={true}
      />
      <VoteButton
        isVoted={false}
        handleVote={handlePress}
        containerStyle={styles.buttonContainer}
        textStyle={styles.buttonText}
        text="Create the poll"
        disabled={false}
      />
    </View>
  );
}
