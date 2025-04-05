import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { router, useLocalSearchParams, usePathname } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";

export default function Preview() {
  const params = useLocalSearchParams();
  const pathname = usePathname();
  const { t } = useTranslation();

  const media = JSON.parse(params.media as string).map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  const handlePress = () => {
    router.replace("/(tabs)/(profile)/myPolls")
  };

  return (
    <View>
      <TitleContainer title={params.title as string} pollType={params.type as PollType} />
      <MediaContainer
        isVisible={pathname === "/preview"}
        medias={media}
        isVoted={true}
      />
      <GenericButton
        handlePress={handlePress}
        text={t("createThePoll")}
      />
    </View>
  );
}
