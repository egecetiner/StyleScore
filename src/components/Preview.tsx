import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { router, usePathname } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";

export default function PreviewComponent({params}: any) {
    console.log(params,"asd")
  const pathname = usePathname();
  const { t } = useTranslation();

  const media = JSON.parse(params.media as string).map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  const handlePress = () => {
    router.replace(routerPathnames.profile)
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
