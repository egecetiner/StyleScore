import { useState, useEffect, useMemo, useCallback } from "react";
import { Animated, View, Dimensions, Platform, Text, Pressable } from "react-native";
import Hot from "@/assets/icons/hot.svg";
import Not from "@/assets/icons/ice.svg";
import GenderSelection from "@/components/GenderSelection";
import {
  Genders,
  HotOrNotEnums,
  HotOrNotProps,
  PollType,
} from "../../utils/types";
import { styles } from "./HotOrNot.styles";
import TitleContainer from "@/components/TitleContainer";
import PollChoice from "./PollChoice";
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import MediaContainer from "@/components/MediaContainer";
import { useThemeColor } from "@/hooks/useThemeColor";
import React from "react";
import { voteNumberHotorNot } from "@/utils/scripts/voteNumber";
import CommentIcon from "@/assets/icons/comment.svg";
import SendMessage from "@/assets/icons/send-message.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { openComment, openMessage, openPollSettings, openResults } from "@/utils/scripts/openBottomSheet";
import { useTranslation } from "react-i18next";
import { usePathname } from "expo-router";

const HotOrNot = ({
  item,
  isVisible,
  isVoteRequired,
  openBottomSheet,
}: HotOrNotProps) => {
  const { width } = Dimensions.get("window");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const componentWidth = useMemo(() => width - 32, [width]);
  const [isVoted, setIsVoted] = useState(false);
     const { t } = useTranslation();
  const pathname = usePathname()
  const [selectedGender, setSelectedGender] = useState<string[]>([]);
  const [voteData, setVoteData] = useState(() => ({
    percentages: Array(2).fill("0"), // [hotPercentage, notPercentage]
    positions: Array(2).fill(componentWidth), // [hotPosition, notPosition]
  }));

  const positionAnims = useMemo(
    () => [
      new Animated.Value(componentWidth), // hot
      new Animated.Value(componentWidth), // not
    ],
    [componentWidth]
  );

  useEffect(() => {
    updatePosition(voteData.positions[0], positionAnims[0]);
    updatePosition(voteData.positions[1], positionAnims[1]);
  }, [voteData.positions, positionAnims]);

  useEffect(() => {
    if (!isVoteRequired) {
      setIsVoted(true);
      setSelectedGender([Genders.All]);
      calculateVotes([Genders.All]);
    }
  }, [isVoteRequired]);

  const calculateVotes = useCallback(
    (gender: string[]) => {
      const totalVotes =
        gender[0] === Genders.All
          ? [
              item.votes.hot.all / item.votes.all,
              item.votes.not.all / item.votes.all,
            ]
          : gender.reduce(
              (totals, genderItem) => [
                totals[0] + item.votes.hot[genderItem] / item.votes.all,
                totals[1] + item.votes.not[genderItem] / item.votes.all,
              ],
              [0, 0]
            );

      setVoteData({
        percentages: totalVotes.map((vote) => (vote * 100).toFixed(0)),
        positions: totalVotes.map(
          (vote) => componentWidth - componentWidth * vote
        ),
      });
    },
    [item.votes, componentWidth]
  );

  const handleGenderSelection = useCallback(
    (gender: string[]) => {
      setSelectedGender(gender);
      calculateVotes(gender);
    },
    [calculateVotes]
  );

  const handleVoteHot = useCallback(() => {
    handleCommonEvents();
  }, [calculateVotes]);

  const handleVoteNot = useCallback(() => {
    handleCommonEvents();
  }, [calculateVotes]);

  const handleCommonEvents = useCallback(() => {
    if (Platform.OS === "ios" && !isVoted) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsVoted(true);
    setSelectedGender([Genders.All]);
    calculateVotes([Genders.All]);
  }, [calculateVotes]);

  const memoizedPollChoiceHot = useMemo(
    () => (
      <PollChoice
        type={HotOrNotEnums.HOT}
        icon={Hot}
        positionAnim={positionAnims[0]}
        percentage={voteData.percentages[0]}
        isVoted={isVoted}
        handleVote={handleVoteHot}
      />
    ),
    [positionAnims[0], voteData.percentages[0], isVoted, handleCommonEvents]
  );

  const memoizedPollChoiceNot = useMemo(
    () => (
      <PollChoice
        type={HotOrNotEnums.NOT}
        icon={Not}
        positionAnim={positionAnims[1]}
        percentage={voteData.percentages[1]}
        isVoted={isVoted}
        handleVote={handleVoteNot}
      />
    ),
    [positionAnims[1], voteData.percentages[1], isVoted, handleCommonEvents]
  );

  return (
    <View style={[styles.pollContainer, { borderColor }]}>
      <TitleContainer
        title={item.title}
        pollType={PollType.HotOrNot}
        openPollSettings={() => openPollSettings(openBottomSheet, item)}
      />
      <MediaContainer isVisible={isVisible} medias={item.medias} />
      {memoizedPollChoiceHot}
      {memoizedPollChoiceNot}
      <View style={styles.genderSelectionContainer}>
        {/* <GenderSelection
          selectedGender={selectedGender}
          setSelectedGender={handleGenderSelection}
          isVoted={isVoted}
        /> */}

          <View style={styles.responseContainer}>
            <View style={{flexDirection: "row", alignItems: "center", marginLeft: 8}}>
            <Pressable  style={{flexDirection: "row", alignItems: "center"}} onPress={() => openResults(openBottomSheet, item)}>
            <ResponsesIcon
              width={20}
              height={20}
              color={text}
            />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberHotorNot(item, selectedGender[0])}
            </Text>
            </Pressable>
            <Pressable  style={{flexDirection: "row", alignItems: "center", marginLeft: 15}} onPress={() => openComment(openBottomSheet, item)}>
           <CommentIcon
              width={20}
              height={20}
              color={text}
            />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberHotorNot(item, selectedGender[0])}
            </Text>
           </Pressable>
            </View>
        
         {pathname === "/myPolls" ? null :  <Pressable  style={{ flexDirection: "row", alignItems: "center", marginRight:8}} onPress={() => openMessage(openBottomSheet, item)}>
           <SendMessage
              width={20}
              height={20}
              color={text}
            />
            <Text style={[styles.voteNumber, { color: text }]}>
             {t("sendMessage")}
            </Text>
           </Pressable>}
           
          </View>

      </View>
    </View>
  );
};

export default React.memo(HotOrNot);
