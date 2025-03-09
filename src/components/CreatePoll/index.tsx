import { memo } from "react";
import { View, Dimensions } from "react-native";

import { PollType } from "@/utils/types";
import BestPieceIcon from "@/assets/icons/best-piece-add.svg";
import FavHotOrNot from "@/assets/icons/hot-or-not.svg";
import TopRated from "@/assets/icons/rate-it-add.svg";
import CompetitionIcon from "@/assets/icons/competition-add.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CreateBox } from "../CreateBox";
import { styles } from "./CreatePoll.styles";
import { useTranslation } from "react-i18next";

const { width } = Dimensions.get("window");
const SHORT_COMPONENT_WIDTH = width / 2 - 8;
const TALL_COMPONENT_WIDTH = width / 2 - 24;

const CreatePollComponent = memo(() => {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const hotAddNew = useThemeColor("hotColor");
  const bestAddNew = useThemeColor("bestColor");
  const rateAddNew = useThemeColor("rateColor");
  const competitionAddNew = useThemeColor("competitionColor");

  const titles = {
    [PollType.HotOrNot]: t("hotOrNot"),
    [PollType.BestPiece]: t("bestPiece"),
    [PollType.RateIt]: t("rateIt"),
    [PollType.Competition]: t("competition"),
  };

  const pollItemsTop = [
    {
      pollType: PollType.HotOrNot,
      title: titles[PollType.HotOrNot],
      containerStyle: [
        styles.topLeftComponent,
        { width: SHORT_COMPONENT_WIDTH },
      ],
      Icon: FavHotOrNot,
      iconProps: { width: 70, height: 70 },
      titleStyle: styles.titleShort,
    },
    {
      pollType: PollType.BestPiece,
      title: titles[PollType.BestPiece],
      containerStyle: [
        styles.topRightComponent,
        { width: TALL_COMPONENT_WIDTH },
      ],
      Icon: BestPieceIcon,
      iconProps: { width: 75, height: 75, style: { marginLeft: 10 } },
      titleStyle: styles.titleTall,
    },
  ];

  const pollItemsBottom = [
    {
      pollType: PollType.RateIt,
      title: titles[PollType.RateIt],
      containerStyle: [
        styles.bottomLeftComponent,
        { width: TALL_COMPONENT_WIDTH },
      ],
      Icon: TopRated,
      iconProps: { width: 70, height: 70 },
      titleStyle: styles.titleTall,
    },
    {
      pollType: PollType.Competition,
      title: titles[PollType.Competition],
      containerStyle: [
        styles.bottomRightComponent,
        { width: SHORT_COMPONENT_WIDTH },
      ],
      Icon: CompetitionIcon,
      iconProps: { width: 70, height: 70 },
      titleStyle: styles.titleShort,
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.topContainer}>
        <CreateBox
          {...pollItemsTop[0]}
          backgroundColor={hotAddNew}
          textColor={textColor}
        />
        <CreateBox
          {...pollItemsTop[1]}
          backgroundColor={bestAddNew}
          textColor={textColor}
        />
      </View>

      <View style={styles.bottomContainer}>
        <CreateBox
          {...pollItemsBottom[0]}
          backgroundColor={rateAddNew}
          textColor={textColor}
        />
        <CreateBox
          {...pollItemsBottom[1]}
          backgroundColor={competitionAddNew}
          textColor={textColor}
        />
      </View>
    </View>
  );
});

export default CreatePollComponent;
