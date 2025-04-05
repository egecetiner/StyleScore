import { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, Platform, Text, TouchableOpacity, ScrollView } from "react-native";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { CompetitionProps, MediaItemType, PollType } from "@/utils/types";
import * as Haptics from "expo-haptics";
import MediaContainer from "../MediaContainer";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollChoice from "./PollChoice";
import { voteNumberCompetition } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import GenericButton from "../GenericButton";
import CommentIcon from "@/assets/icons/comment.svg";
import SendMessage from "@/assets/icons/send-message.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import {
  openComment,
  openMessage,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import { usePathname } from "expo-router";

const Competition = memo(
  ({
    item,
    isVisible,
    openBottomSheet,
    resultGender,
    isVoteRequired,
  }: CompetitionProps) => {
    const borderColor = useThemeColor("borderColor");
    const { t } = useTranslation();
    const text = useThemeColor("text");
    const [isVoted, setIsVoted] = useState(false);
    const [voteData, setVoteData] = useState(Array(4).fill("0"));
    const [rateMedias, setRateMedias] = useState<any[]>(Array(4).fill(0));
    const [orderIndex, setOrderIndex] = useState(0);
    const pathname = usePathname();

    useEffect(() => {
      if (!isVoteRequired || isVoted) {
        setIsVoted(true);
        calculateVotes(resultGender);
      }
    }, [isVoteRequired, resultGender]);

    const calculateVotes = useCallback(
      (gender: Array<string>) => {
        const totalVotes =
          gender.length === 4
            ? item.votes.all
            : gender.reduce(
                (acc, gen) => {
                  const genVotes = item.votes[gen] || {
                    first: 0,
                    second: 0,
                    third: 0,
                    fourth: 0,
                  };
                  acc.first += genVotes.first;
                  acc.second += genVotes.second;
                  acc.third += genVotes.third;
                  acc.fourth += genVotes.fourth;
                  return acc;
                },
                { first: 0, second: 0, third: 0, fourth: 0 }
              );

        const percentages = [
          totalVotes.first,
          totalVotes.second,
          totalVotes.third,
          totalVotes.fourth,
        ];
        setVoteData(percentages);
      },
      [item.votes, resultGender]
    );

    const openPollSettingsCallback = useCallback(() => {
      openPollSettings(openBottomSheet, item, isVoted);
    }, [openBottomSheet, item, isVoted]);

    const handleVote = useCallback(() => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setIsVoted(true);
      calculateVotes(resultGender);
    }, [calculateVotes, resultGender]);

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
      <View style={{ borderColor, marginBottom: isVoted ? 0 : 16 }}>
        <TitleContainer
          pollType={PollType.Competition}
          title={t("rankStyles")}
          openPollSettings={openPollSettingsCallback}
        />
        <MediaContainer
          isVoted={isVoted}
          isVisible={isVisible}
          medias={item.medias}
          selectMedia={handleSelectMedia}
          orderIndex={orderIndex}
          rateMedias={rateMedias}
        />

        <View
          style={[
            styles.pollChoiceContainer,
            { marginBottom: isVoted ? 0 : 8 },
          ]}
        >
          {voteData.map((_, index) => {
            return (
              <PollChoice
                key={index}
                index={index}
                isVoted={isVoted}
                percentage={voteData[index]}
                isVoteRequired={isVoteRequired}
                isVisible={isVisible}
                rateMedias={
                  rateMedias.every((val) => val === 0) && isVoted
                    ? item.medias
                    : rateMedias
                }
                removeMedia={removeMedia}
                orderIndex={orderIndex}
                setOrderIndex={setOrderIndex}
              />
            );
          })}
        </View>
        {isVoted ? (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButton}
              onPress={() => openResults(openBottomSheet, item, isVoted)}
            >
              <ResponsesIcon width={20} height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {voteNumberCompetition(item, resultGender)}
              </Text>
            </TouchableOpacity>
            {item.commentsAllowed && <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButtonWithMargin}
              onPress={() => openComment(openBottomSheet, item, isVoted)}
            >
              <CommentIcon width={20} height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {item.comments?.length ?? 0}
              </Text>
            </TouchableOpacity>}

            {pathname === "/myPolls" ? null : item.messagesAllowed ? (
              <TouchableOpacity
                activeOpacity={1}
                style={styles.iconButtonWithMargin}
                onPress={() => openMessage(openBottomSheet, item, isVoted)}
              >
                <SendMessage width={20} height={20} color={text} />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {t("message")}
                </Text>
              </TouchableOpacity>
            ): null}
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
  }
);

export default Competition;
