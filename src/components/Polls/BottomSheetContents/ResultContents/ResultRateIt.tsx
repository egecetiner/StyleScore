import { View, Text, StyleSheet } from "react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import { voteNumberRateIt } from "@/utils/scripts/voteNumber";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { genderLabels, genderTypes } from "@/utils/constants/basicConstants";
import ProgressChart from "@/components/ProgressChart";
import { SelectableList } from "@/components/SelectableList";
import GenericButton from "@/components/GenericButton";

const ResultRateIt = ({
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
  const [score, setScore] = useState(0);

  const genders = genderLabels();
  const toggleSelection = (item: string) => {
    setSelectedGender((prev: any) =>
      prev.includes(item)
        ? prev.filter((reason: any) => reason !== item)
        : [...prev, item]
    );
  };

  const calculateVotes = useCallback(
    (genders: string[]) => {
      if (genders.length === 0) {
        setScore(0);
        return;
      }

      const newScore =
        genders.length === 4
          ? item.votes.all.totalScore / item.votes.all.totalVotes
          : genders.reduce((acc, genderItem) => {
              const votes = item.votes[genderItem];
              return votes.totalVotes > 0
                ? acc + votes.totalScore / votes.totalVotes
                : acc;
            }, 0) / genders.length;

      setScore(isNaN(newScore) ? 0 : newScore);
    },
    [item.votes]
  );

  
  useEffect(() => {
    if (isVoted) {
      calculateVotes(selectedGender);
    }
  }, [selectedGender]);

  const memoizedProgressChart = useMemo(
    () => <ProgressChart score={score} isVoted={true} isVoteRequired={true} />,
    [score]
  );


  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <View style={{ display: "flex", justifyContent: "center" }}>
          <ResponsesIcon width={18} height={18} color={textColor} />
        </View>

        <Text style={[styles.headerText, { color: textColor }]}>
          {voteNumberRateIt(item, selectedGender)} Votes
        </Text>
      </View>
  

      {isVoted ? (
        <View>
            <View style={{marginTop: 20}}>
            {memoizedProgressChart}
            </View>
     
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

export default ResultRateIt;
