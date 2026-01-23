import { View, Text, StyleSheet, Animated, Dimensions } from "react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../../GenericButton";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import { voteNumberBestPiece } from "@/utils/scripts/voteNumber";

import { useGenderLabels, genderTypes } from "@/utils/constants/basicConstants";
import { updatePosition } from "@/utils/scripts/updatePosition";
import { SelectableList } from "../../../SelectableList";
import PollChoice from "../../../BestPiece/PollChoice";
import SmallMediaItem from "../../../MediaContainer/SmallMediaItem";
import { MediaItemType } from "@/utils/types";

const ResultBestPiece = ({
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
  const componentWidth = useMemo(() => (width - 48) / 2, [width]);
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const [selectedGender, setSelectedGender] = useState(resultGender);
  const pollChoiceCount = item.medias.length;
  const [voteData, setVoteData] = useState(() => ({
    percentages: Array(pollChoiceCount).fill("0"),
    positions: Array(pollChoiceCount).fill(componentWidth),
  }));
  const genders = useGenderLabels();
  const toggleSelection = (item: any) => {
    setSelectedGender((prev: any) =>
      prev.includes(item)
        ? prev.filter((reason: any) => reason !== item)
        : [...prev, item]
    );
  };

  const positionAnims = useMemo(
    () =>
      new Array(pollChoiceCount)
        .fill(null)
        .map(() => new Animated.Value(componentWidth)),
    [componentWidth, pollChoiceCount]
  );

  useEffect(() => {
    voteData.positions.forEach((position, index) => {
      updatePosition(position, positionAnims[index]);
    });
    return () => {
      positionAnims.forEach((anim) => anim.stopAnimation());
    };
  }, [voteData.positions, positionAnims]);

  const calculateVotes = useCallback(
    (gender: string[]) => {
      const pollChoiceCount = item.medias.length;
      const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;
      const relevantChoices = choiceKeys.slice(0, pollChoiceCount);

      // Calculate total votes for selected genders in each choice
      const voteTotals = relevantChoices.map((choiceKey) => {
        const choiceVotes = item.votes[choiceKey] || {};
        return gender.reduce(
          (sum, gen) => sum + (choiceVotes[gen] ?? 0),
          0
        );
      });

      // Calculate total votes across all choices
      const total = voteTotals.reduce((sum, v) => sum + v, 0);

      if (total === 0) {
        setVoteData({
          percentages: new Array(pollChoiceCount).fill("0"),
          positions: new Array(pollChoiceCount).fill(componentWidth),
        });
        return;
      }

      // Calculate percentages for each choice
      const percentages = voteTotals.map((votes) =>
        ((votes / total) * 100).toFixed(0)
      );

      // Calculate bar positions for each choice
      const barPositions = voteTotals.map(
        (votes) => componentWidth - componentWidth * (votes / total)
      );

      setVoteData({ percentages, positions: barPositions });
    },
    [item.votes, componentWidth, item.medias.length]
  );

  useEffect(() => {
    if (isVoted) {
      calculateVotes(selectedGender);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGender]);


  const renderPollChoice = useCallback(
    (index: number) => (
      <PollChoice
        index={index}
        key={index}
        percentage={voteData.percentages[index]}
        positionAnim={positionAnims[index]}
        text={`${t("media")}#${index + 1}`}
        isVoted={isVoted}
        style={[
          { width: componentWidth },
          index % 2 === 0
            ? styles.pollChoiceContainerLeft
            : styles.pollChoiceContainerRight,
        ]}
      />
    ),
    [voteData.percentages, positionAnims, isVoted, componentWidth, t]
  );

  const chunkedIndices = useMemo(() => {
    const indices = [...Array(item.medias.length).keys()];
    const chunks: number[][] = [];
    for (let i = 0; i < indices.length; i += 2) {
      chunks.push(indices.slice(i, i + 2));
    }
    return chunks;
  }, [item.medias.length]);

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>
          {voteNumberBestPiece(item, selectedGender)} Votes
        </Text>
      </View>
      {isVoted ? (
        <View
          style={{
            display: "flex",
            flexDirection: "row",
            marginTop: 15,
            justifyContent: "space-evenly",
          }}
        >
          {item.medias.map((media: MediaItemType, index: number) => (
            <SmallMediaItem
              key={index}
              media={media}
              isVisible={true}
              size={75}
            />
          ))}
        </View>
      ) : null}

      {isVoted ? (
        <View>
          {chunkedIndices.map((chunk, chunkIndex) => (
            <View
              key={chunkIndex}
              style={[
                styles.choiceContainer,
                chunkIndex === 0
                  ? styles.choiceContainerTop
                  : styles.choiceContainerBottom,
              ]}
            >
              {chunk.map(renderPollChoice)}
            </View>
          ))}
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
});

export default ResultBestPiece;
