import { View, Text, Animated, Platform } from "react-native";
import GenderSelection from "@/components/GenderSelection";
import { useState, useRef, useCallback, useMemo, useLayoutEffect } from "react";
import ProgressChart from "../ProgressChart";
import { Genders, PollType, RateItProps } from "@/utils/types";
import { styles } from "./RateIt.styles";
import TitleContainer from "@/components/TitleContainer";
import Stars from "./Stars";
import * as Haptics from "expo-haptics";
import MediaContainer from "@/components/MediaContainer";
import React from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { voteNumberRateIt } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CommentIcon from "@/assets/icons/comment.svg";
import { openPollSettings } from "@/utils/scripts/openBottomSheet";

const RateIt = ({ item, isVisible, openBottomSheet }: RateItProps) => {
  const [selectedGender, setSelectedGender] = useState<string[]>([]);
  const [selectedStars, setSelectedStars] = useState(0);
  const [isVoted, setIsVoted] = useState(false);
  const [score, setScore] = useState(0);

  const { t } = useTranslation();
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const text = useThemeColor("text");

  const handlePress = useCallback((index: number) => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedStars(index + 1);
  }, []);

  const calculateVotes = useCallback(
    (gender: string[]) => {
      const newScore =
        gender[0] === Genders.All
          ? item.votes.all.totalScore / item.votes.all.totalVotes
          : gender.reduce(
              (acc, genderItem) =>
                acc +
                item.votes[genderItem].totalScore /
                  item.votes[genderItem].totalVotes,
              0
            );

      setScore(newScore);
    },
    [item.votes]
  );

  const genderSelectionHandler = useCallback(
    (gender: string[]) => {
      setSelectedGender(gender);
      calculateVotes(gender);
    },
    [calculateVotes]
  );

  useLayoutEffect(() => {
    Animated.timing(overlayOpacity, {
      toValue: isVoted || !selectedStars ? 0 : 0.6,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [isVoted, selectedStars, overlayOpacity]);

  const handleVote = useCallback(() => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsVoted(true);
    setSelectedGender([Genders.All]);
    calculateVotes([Genders.All]);
  }, [calculateVotes]);

  const memoizedProgressChart = useMemo(
    () => <ProgressChart score={score} isVoted={isVoted} />,
    [score, isVoted]
  );

  return (
    <View>
      <TitleContainer pollType={PollType.RateIt} title={item.title}  openPollSettings={() => openPollSettings(openBottomSheet, item)}/>
      <MediaContainer
        isVoted={isVoted}
        isVisible={isVisible}
        medias={item.medias}
        selectedStars={selectedStars}
        setSelectedStars={setSelectedStars}
        overlayOpacity={overlayOpacity}
      />
      <Stars
        isVoted={isVoted}
        handlePress={handlePress}
        selectedStars={selectedStars}
      />

      <View style={styles.belowStars}>
        {!isVoted ? (
          <GenericButton
            disabled={!selectedStars}
            isVoted={isVoted}
            handlePress={handleVote}
            containerStyle={styles.voteContainer}
            textStyle={styles.voteText}
            hasArrow
            text={t("vote")}
          />
        ) : (
          <View>
            <GenderSelection
              containerStyle={{ marginLeft: 0, marginTop: 0 }}
              selectedGender={selectedGender}
              setSelectedGender={genderSelectionHandler}
              isVoted={isVoted}
            />
            {item.votes.all.totalVotes > 0 ? (
              <View style={styles.responseContainer}>
                <MaterialCommunityIcons
                  name="vote-outline"
                  size={24}
                  color={text}
                />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {voteNumberRateIt(item, selectedGender[0])}
                </Text>
                <CommentIcon
                  style={{ marginLeft: 10 }}
                  width={20}
                  height={20}
                  color={text}
                />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {voteNumberRateIt(item, selectedGender[0])}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        <View style={styles.scoreContainer}>
          <Text style={[styles.scoreText, { color: text }]}>{t("score")}</Text>
          {memoizedProgressChart}
        </View>
      </View>
    </View>
  );
};

export default React.memo(RateIt);
