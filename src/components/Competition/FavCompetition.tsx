import { useCallback, useEffect, useState } from "react";
import { View, Text } from "react-native";
import GenderSelection from "@/components/GenderSelection";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { FavCompetitionProps, Genders, PollType } from "@/utils/types";
import MediaContainer from "../MediaContainer";
import React from "react";
import PollChoice from "./PollChoice";
import { useThemeColor } from "@/hooks/useThemeColor";
import { voteNumberCompetition } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CommentIcon from "@/assets/icons/comment.svg";
import { openPollSettings } from "@/utils/scripts/openBottomSheet";

const FavCompetition = ({ item, isVisible, openBottomSheet }: FavCompetitionProps) => {
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const { t } = useTranslation();
  const [selectedGender, setSelectedGender] = useState<string[]>(["all"]);
  const [voteData, setVoteData] = useState(Array(4).fill("0"));
  const calculateVotes = useCallback(
    (gender: Array<string>) => {
      const totalVotes =
        gender[0] === Genders.All
          ? item.votes.all
          : gender.reduce(
              (acc, gen) => {
                acc.first += item.votes[gen].first;
                acc.second += item.votes[gen].second;
                acc.third += item.votes[gen].third;
                acc.fourth += item.votes[gen].fourth;
                return acc;
              },
              { first: 0, second: 0, third: 0, fourth: 0 }
            );

      const percentages = [
        totalVotes.first / item.votes.all.total,
        totalVotes.second / item.votes.all.total,
        totalVotes.third / item.votes.all.total,
        totalVotes.fourth / item.votes.all.total,
      ].map((p) => (p * 100).toFixed(0));
      setVoteData(percentages);
    },
    [item.votes]
  );

  useEffect(() => {
    calculateVotes([Genders.All]);
  }, [calculateVotes]);

  return (
    <View style={[styles.pollContainer, { borderColor }]}>
      <TitleContainer pollType={PollType.Competition} title={t("rankStyles")}      openPollSettings={() => openPollSettings(openBottomSheet, item, true)} />
      <MediaContainer
        isVoted={true}
        isVisible={isVisible}
        medias={item.medias}
      />
      <View style={styles.pollChoiceContainer}>
        {voteData.map((_, index) => {
          return (
            <PollChoice
              key={index}
              index={index}
              isVoted={true}
              percentage={voteData[index]}
              isVisible={isVisible}
              rateMedias={item.medias}
            />
          );
        })}
      </View>

      <View style={styles.genderSelectionContainer}>
        <GenderSelection
          containerStyle={{ marginTop: 4 }}
          selectedGender={selectedGender}
          setSelectedGender={(gender) => {
            setSelectedGender(gender);
            calculateVotes(gender);
          }}
          isVoted={true}
        />
        {item.votes.all.count > 0 ? (
        <View style={styles.responseContainer}>
        <MaterialCommunityIcons name="vote-outline" size={24} color={text} />
        <Text style={[styles.voteNumber, { color: text }]}>
          {voteNumberCompetition(item, selectedGender[0])}
        </Text>
        <CommentIcon style={{marginLeft: 10}} width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberCompetition(item, selectedGender[0])}
            </Text>
      </View>
        ) : null}
      </View>
    </View>
  );
};

export default React.memo(FavCompetition);
