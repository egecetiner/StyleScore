import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useNavigation } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";

export default function PreviewComponent({ params }: any) {
  const { t } = useTranslation();
  const navigation = useNavigation();

  const media = JSON.parse(params.media as string).map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  const handlePress = () => {
    resetToPath(navigation, routerPathnames.profile);
  };

  return (
    <View>
      <TitleContainer title={params.title as string} pollType={params.type as PollType} />
      <MediaContainer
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
