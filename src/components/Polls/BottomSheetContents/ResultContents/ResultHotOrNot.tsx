import { View, Text, StyleSheet, Animated, Dimensions } from "react-native";
import { Genders, HotOrNotEnums } from "@/utils/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../../GenericButton";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import { voteNumberHotorNot } from "@/utils/scripts/voteNumber";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { genderLabels, genderTypes } from "@/utils/constants/basicConstants";
import PollChoice from "../../../HotOrNot/PollChoice";
import Hot from "@/assets/icons/hot.svg";
import Not from "@/assets/icons/ice.svg";
import { updatePosition } from "@/utils/scripts/updatePosition";
import { SelectableList } from "../../../SelectableList";

const ResultHotOrNot = ({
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
  const { width } = Dimensions.get("window");
  const componentWidth = useMemo(() => width - 32, [width]);
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const [selectedGender, setSelectedGender] = useState(resultGender);
  const [voteData, setVoteData] = useState(() => ({
    percentages: Array(2).fill("0"), // [hotPercentage, notPercentage]
    positions: Array(2).fill(componentWidth), // [hotPosition, notPosition]
  }));
  const genders = genderLabels();
  const toggleSelection = (item: string) => {
    setSelectedGender((prev: any) =>
      prev.includes(item)
        ? prev.filter((reason: any) => reason !== item)
        : [...prev, item]
    );
  };

  useEffect(() => {
    if (isVoted) {
      calculateVotes(selectedGender);
    }
  }, [selectedGender]);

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
    
    return () => {
      positionAnims.forEach(anim => anim.stopAnimation());
    };
  }, [voteData.positions, positionAnims]);

  const calculateVotes = useCallback(
    (gender: Genders[]) => {
      const totalGenderVotes = gender.reduce(
        (sum, genderItem) =>
          sum +
          (item.votes.hot[genderItem] ?? 0) +
          (item.votes.not[genderItem] ?? 0),
        0
      );

      if (totalGenderVotes === 0) {
        setVoteData({
          percentages: ["0", "0"],
          positions: [componentWidth, componentWidth],
        });
        return;
      }

      const totalVotes = gender
        .map((genderItem) => [
          (item.votes.hot[genderItem] ?? 0) / totalGenderVotes,
          (item.votes.not[genderItem] ?? 0) / totalGenderVotes,
        ])
        .reduce(
          (totals, curr) => [totals[0] + curr[0], totals[1] + curr[1]],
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

  const memoizedPollChoiceHot = useMemo(
    () => (
      <PollChoice
        type={HotOrNotEnums.HOT}
        icon={Hot}
        positionAnim={positionAnims[0]}
        percentage={voteData.percentages[0]}
        isVoted={isVoted}
      />
    ),
    [positionAnims[0], voteData.percentages[0], isVoted]
  );

  const memoizedPollChoiceNot = useMemo(
    () => (
      <PollChoice
        type={HotOrNotEnums.NOT}
        icon={Not}
        positionAnim={positionAnims[1]}
        percentage={voteData.percentages[1]}
        isVoted={isVoted}
      />
    ),
    [positionAnims[1], voteData.percentages[1], isVoted]
  );

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <View style={{ display: "flex", justifyContent: "center" }}>
          <ResponsesIcon width={18} height={18} color={textColor} />
        </View>

        <Text style={[styles.headerText, { color: textColor }]}>
          {voteNumberHotorNot(item, selectedGender)} Votes
        </Text>
      </View>

      {isVoted ? (
        <View>
          {memoizedPollChoiceHot}
          {memoizedPollChoiceNot}
          <View style={{ marginTop: 15, marginBottom: 20 }}>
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
    marginLeft: 15,
    textAlign: "center",
    fontFamily: "SenBold",
    fontSize: 20,
  },
  infoText: {
    marginTop: 30,
    textAlign: "center",
    fontFamily: "Sen",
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
});

export default ResultHotOrNot;
