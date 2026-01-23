import { View, Text, StyleSheet } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import { voteNumberCompetition } from "@/utils/scripts/voteNumber";

import { useGenderLabels, genderTypes } from "@/utils/constants/basicConstants";
import PollChoice from "@/components/Competition/PollChoice";
import { SelectableList } from "@/components/SelectableList";
import GenericButton from "@/components/GenericButton";


const ResultCompetition = ({
  item,
  isVoted,
  handleDismiss,
  resultGender = genderTypes,
}: {
  item: any;
  isVoted: boolean;
  handleDismiss: any;
  resultGender: any;
}) => {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const [selectedGender, setSelectedGender] = useState(resultGender);
  const [voteData, setVoteData] = useState(Array(4).fill("0"));

  const genders = useGenderLabels();
  const toggleSelection = (item: any) => {
    setSelectedGender((prev: any) =>
      prev.includes(item)
        ? prev.filter((reason: any) => reason !== item)
        : [...prev, item]
    );
  };

  const calculateVotes = useCallback(
    (gender: string[]) => {
      const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

      // Calculate scores for each media choice
      const scores = choiceKeys.map(key => {
        const choiceVotes = item.votes[key] || {};

        // Sum stats for selected genders
        const stats = gender.reduce(
          (acc, gen) => {
            const genVotes = choiceVotes[gen] || { first: 0, second: 0, third: 0, fourth: 0 };
            return {
              first: acc.first + (genVotes.first || 0),
              second: acc.second + (genVotes.second || 0),
              third: acc.third + (genVotes.third || 0),
              fourth: acc.fourth + (genVotes.fourth || 0),
            };
          },
          { first: 0, second: 0, third: 0, fourth: 0 }
        );

        // Calculate total score using Borda count (4 pts for 1st, 3 for 2nd, etc)
        // Note: 'first' here means how many times it was ranked 1st
        return (stats.first * 4) + (stats.second * 3) + (stats.third * 2) + (stats.fourth * 1);
      });

      const totalScore = scores.reduce((sum, score) => sum + score, 0);

      const percentages = scores.map(score =>
        totalScore > 0 ? ((score / totalScore) * 100).toFixed(0) : "0"
      );

      setVoteData(percentages);
    },
    [item.votes]
  );

  useEffect(() => {
    if (isVoted) {
      calculateVotes(selectedGender);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGender]);

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>
          {voteNumberCompetition(item, selectedGender)} Votes
        </Text>
      </View>
      {isVoted ? (
        <View style={styles.pollChoiceContainer}>
          {voteData.map((_, index) => {
            return (
              <PollChoice
                key={index}
                index={index}
                isVoted={isVoted}
                percentage={voteData[index]}
                isVisible={true}
                rateMedias={item.medias}
                isVoteRequired={true}
              />
            );
          })}
        </View>
      ) : null}

      {isVoted ? (
        <View>

          <View style={{ marginTop: 20, marginBottom: 20 }}>
            <SelectableList
              items={genderTypes}
              selectedItems={selectedGender}
              toggleSelection={toggleSelection}
              label={genders}
              hasGenderIcons={true}
            />
          </View>
        </View>
      ) : (
        <View style={{ display: "flex", justifyContent: "center" }}>
          <Text style={[styles.infoText, { color: textColor }]}>
            To see the results, please cast your vote.
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </View>
      )}
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    marginTop: 10,
    paddingHorizontal: 24,
    paddingBottom: 15,
    flexDirection: "row",
    display: "flex",
    justifyContent: "center",
    borderBottomWidth: 1,
  },
  headerText: {
    textAlign: "center",
    fontFamily: "sen-bold",
    fontSize: 20,
  },
  infoText: {
    marginTop: 30,
    textAlign: "center",
    fontFamily: "sen-regular",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  buttonContainer: {
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 20,
  },
  pollChoiceContainerLeft: {
    marginLeft: 8,
    marginRight: 8,
  },
  pollChoiceContainerRight: {
    marginLeft: 8,
    marginRight: 8,
  },
  choiceContainerTop: {
    marginTop: 16,
  },
  choiceContainerBottom: {
    marginTop: 12,
  },
  choiceContainer: {
    marginHorizontal: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pollChoiceContainer: {
    marginTop: 16,
    marginHorizontal: 16,
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
});

export default ResultCompetition;
