import { memo } from "react";
import { View, Dimensions } from "react-native";

import { PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CreateBox } from "../CreateBox";
import { styles } from "./CreatePoll.styles";
import { pollTitles } from "@/utils/constants/basicConstants";

const { width } = Dimensions.get("window");
const SHORT_COMPONENT_WIDTH = width / 2 - 8;
const TALL_COMPONENT_WIDTH = width / 2 - 24;

const CreatePollComponent = memo(() => {
  const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const progressBarBackground = useThemeColor("progressBarBackground");
  // const hotAddNew = useThemeColor("hotColor");
  // const bestAddNew = useThemeColor("bestColor");
  // const rateAddNew = useThemeColor("rateColor");
  // const competitionAddNew = useThemeColor("competitionColor");


  const titles = pollTitles();
  const pollItemsTop = [
    {
      pollType: PollType.HotOrNot,
      title: titles[PollType.HotOrNot],
      containerStyle: [
        styles.topLeftComponent,
        { width: SHORT_COMPONENT_WIDTH },
      ],
      titleStyle: styles.titleShort,
    },
    {
      pollType: PollType.BestPiece,
      title: titles[PollType.BestPiece],
      containerStyle: [
        styles.topRightComponent,
        { width: TALL_COMPONENT_WIDTH },
      ],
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
      titleStyle: styles.titleTall,
    },
    {
      pollType: PollType.Competition,
      title: titles[PollType.Competition],
      containerStyle: [
        styles.bottomRightComponent,
        { width: SHORT_COMPONENT_WIDTH },
      ],
      titleStyle: styles.titleShort,
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.topContainer}>
        <CreateBox
          {...pollItemsTop[0]}
          backgroundColor={progressBarBackground}
          textColor={textColor}
        />
        <CreateBox
          {...pollItemsTop[1]}
          backgroundColor={progressBarBackground}
          textColor={textColor}
        />
      </View>

      <View style={styles.bottomContainer}>
        <CreateBox
          {...pollItemsBottom[0]}
          backgroundColor={progressBarBackground}
          textColor={textColor}
        />
        <CreateBox
          {...pollItemsBottom[1]}
          backgroundColor={progressBarBackground}
          textColor={textColor}
        />
      </View>
    </View>
  );
});

export default CreatePollComponent;
