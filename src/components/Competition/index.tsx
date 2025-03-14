import { useCallback, useState } from "react";
import { View, Platform, Text } from "react-native";
import GenderSelection from "@/components/GenderSelection";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { CompetitionProps, Genders, MediaItemType, PollType } from "@/utils/types";
import * as Haptics from "expo-haptics";
import MediaContainer from "../MediaContainer";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollChoice from "./PollChoice";
import { voteNumberCompetition } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import GenericButton from "../GenericButton";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CommentIcon from "@/assets/icons/comment.svg";
import { openPollSettings } from "@/utils/scripts/openBottomSheet";

const Competition = ({ item, isVisible, openBottomSheet }: CompetitionProps) => {
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();
  const text = useThemeColor("text");
  const [isVoted, setIsVoted] = useState(false);
  const [selectedGender, setSelectedGender] = useState<string[]>([]);
  const [voteData, setVoteData] = useState(Array(4).fill("0"));
  const [rateMedias, setRateMedias] = useState<any[]>(Array(4).fill(0));
  const [orderIndex, setOrderIndex] = useState(0);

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

  const handleVote = useCallback(() => {
    if (Platform.OS === "ios" && !isVoted) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsVoted(true);
    setSelectedGender([Genders.All]);
    calculateVotes([Genders.All]);
  }, [calculateVotes]);

  const handleSelectMedia = (selectedMedia: MediaItemType) => {
    const shallowCopy = [...rateMedias];
    const mediaIndex = shallowCopy.findIndex(
      (media) => media === selectedMedia
    );
    if (mediaIndex !== -1 && orderIndex !== -1) {
      shallowCopy[mediaIndex] = 0;
      shallowCopy[orderIndex] = selectedMedia;
    } else {
      shallowCopy[orderIndex] = selectedMedia;
    }

    setRateMedias(shallowCopy);
    const firstZeroIndex = shallowCopy.indexOf(0);
    setOrderIndex(firstZeroIndex);
  };

  const removeMedia = (selectedMedia: MediaItemType) => {
    const shallowCopy = [...rateMedias];
    const removeItemByUri = (arr: any, uri: string) => {
      return arr.map((item: any) => {
        if (item.uri !== uri) return item;
        else return 0;
      });
    };
    const newArray = removeItemByUri(shallowCopy, selectedMedia.uri);

    const firstZeroIndex = newArray.indexOf(0);
    setOrderIndex(firstZeroIndex);
    setRateMedias(newArray);
  };

  return (
    <View style={[styles.pollContainer, { borderColor }]}>
      <TitleContainer pollType={PollType.Competition} title={t("rankStyles")} openPollSettings={() => openPollSettings(openBottomSheet, item)} />
      <MediaContainer
        isVoted={isVoted}
        isVisible={isVisible}
        medias={item.medias}
        selectMedia={handleSelectMedia}
        orderIndex={orderIndex}
      />
      <View style={styles.pollChoiceContainer}>
        {voteData.map((_, index) => {
          return (
            <PollChoice
              key={index}
              index={index}
              isVoted={isVoted}
              percentage={voteData[index]}
              isVisible={isVisible}
              rateMedias={rateMedias}
              removeMedia={removeMedia}
              orderIndex={orderIndex}
              setOrderIndex={setOrderIndex}
            />
          );
        })}
      </View>
      {isVoted ? (
        <View style={styles.genderSelectionContainer}>
          <GenderSelection
            containerStyle={{ marginTop: 4 }}
            selectedGender={selectedGender}
            setSelectedGender={(gender) => {
              setSelectedGender(gender);
              calculateVotes(gender);
            }}
            isVoted={isVoted}
          />
          {isVoted && item.votes.all.count > 0 ? (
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
      ) : (
        <GenericButton
          disabled={orderIndex !== -1}
          isVoted={isVoted}
          handlePress={handleVote}
          containerStyle={styles.voteContainer}
          textStyle={styles.voteText}
          text={t("vote")}
        />
      )}
    </View>
  );
};

export default Competition;
