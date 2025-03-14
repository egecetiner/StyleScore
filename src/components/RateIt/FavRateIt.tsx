import { View, Text } from "react-native";
import GenderSelection from "@/components/GenderSelection";
import { useState, useCallback, useMemo, useEffect } from "react";
import ProgressChart from "../ProgressChart";
import { FavRateItProps, Genders, PollType } from "@/utils/types";
import { styles } from "./RateIt.styles";
import TitleContainer from "@/components/TitleContainer";
import MediaContainer from "@/components/MediaContainer";
import React from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { voteNumberRateIt } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CommentIcon from "@/assets/icons/comment.svg";
import { openPollSettings } from "@/utils/scripts/openBottomSheet";

const FavRateIt = ({ item, isVisible, openBottomSheet }: FavRateItProps) => {
  const [selectedGender, setSelectedGender] = useState<string[]>([Genders.All]);
  const [score, setScore] = useState(0);
  const text = useThemeColor("text");
  const { t } = useTranslation();
  const calculateVotes = useCallback(
    (gender: string[]) => {
      const totalScore = gender.includes(Genders.All)
        ? item.votes.all.totalScore
        : gender.reduce(
            (acc, genderItem) => acc + item.votes[genderItem].totalScore,
            0
          );

      const totalVotes = gender.includes(Genders.All)
        ? item.votes.all.totalVotes
        : gender.reduce(
            (acc, genderItem) => acc + item.votes[genderItem].totalVotes,
            0
          );

      setScore(totalVotes ? totalScore / totalVotes : 0);
    },
    [item.votes]
  );

  useEffect(() => {
    calculateVotes([Genders.All]);
  }, [calculateVotes]);

  const genderSelectionHandler = useCallback(
    (gender: string[]) => {
      setSelectedGender(gender);
      calculateVotes(gender);
    },
    [calculateVotes]
  );

  const memoizedProgressChart = useMemo(
    () => <ProgressChart score={score} isVoted={true} />,
    [score]
  );

  return (
    <View>
      <TitleContainer pollType={PollType.RateIt} title={item.title} openPollSettings={() => openPollSettings(openBottomSheet, item)}/>
      <MediaContainer
        isVoted={true}
        isVisible={isVisible}
        medias={item.medias}
      />

      <View style={styles.rowContainer}>
        <View>
          <GenderSelection
            selectedGender={selectedGender}
            setSelectedGender={genderSelectionHandler}
            isVoted={true}
          />
          {item.votes.all.totalVotes > 0 ? (
            <View style={styles.favResponseContainer}>
            <MaterialCommunityIcons name="vote-outline" size={24} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberRateIt(item, selectedGender[0])}
            </Text>
            <CommentIcon style={{marginLeft: 10}} width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberRateIt(item, selectedGender[0])}
            </Text>
          </View>
          ) : null}
        </View>

        <View style={styles.scoreContainer}>
          <Text style={[styles.scoreText, { color: text }]}>{t("score")}</Text>
          {memoizedProgressChart}
        </View>
      </View>
    </View>
  );
};

export default React.memo(FavRateIt);
