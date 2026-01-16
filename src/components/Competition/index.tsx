import { memo, useCallback, useEffect, useState } from "react";
import { View, Platform, Text, TouchableOpacity } from "react-native";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { CompetitionProps, MediaItemType, PollType } from "@/utils/types";
import * as Haptics from "expo-haptics";
import MediaContainer from "../MediaContainer";

import { useAppContext } from "@/context/AppContext";
import PollChoice from "./PollChoice";
import { voteNumberCompetition } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import GenericButton from "../GenericButton";
import CommentIcon from "@/assets/icons/comment.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import GoProfileIcon from "@/assets/icons/go-profile.svg";
import {
  openComment,
  openGoProfile,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";

const Competition = memo(
  ({
    item,
    isVisible,
    openBottomSheet,
    resultGender,
    isVoteRequired,
    colors,
  }: CompetitionProps) => {
    const { borderColor, text } = colors;
    const { t } = useTranslation();
    const { incrementVoteCount } = useAppContext();
    const [isVoted, setIsVoted] = useState(false);
    const [voteData, setVoteData] = useState(Array(4).fill("0"));
    const [rateMedias, setRateMedias] = useState<any[]>(Array(4).fill(0));
    const [orderIndex, setOrderIndex] = useState(0);

    const calculateVotes = useCallback(
      (gender: Array<string>, currentRateMedias?: any[]) => {
        const mediasToUse = currentRateMedias || rateMedias;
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

        // Kullanıcı sıralamasına göre voteData oluştur
        const percentages = mediasToUse.map((media) => {
          if (!media) return 0;
          const mediaIndex = item.medias.findIndex((m) => m.uri === media.uri);
          switch (mediaIndex) {
            case 0:
              return totalVotes.first;
            case 1:
              return totalVotes.second;
            case 2:
              return totalVotes.third;
            case 3:
              return totalVotes.fourth;
            default:
              return 0;
          }
        });

        setVoteData(percentages);
      },
      [item.votes, rateMedias, resultGender]
    );

    useEffect(() => {
      if (item.votedChoice && item.votedChoice.length) {
        // Daha önce oy verilmişse
        setRateMedias(item.votedChoice);
        const firstZeroIndex = item.votedChoice.indexOf(0);
        setOrderIndex(firstZeroIndex !== -1 ? firstZeroIndex : item.votedChoice.length);
        setIsVoted(true);
        calculateVotes(resultGender, item.votedChoice);
      } else if (!isVoteRequired) {
        // Oy zorunlu değilse
        setIsVoted(true);
        calculateVotes(resultGender);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.votedChoice, isVoteRequired, resultGender]);

    const openPollSettingsCallback = useCallback(() => {
      openPollSettings(openBottomSheet, item, isVoted);
    }, [openBottomSheet, item, isVoted]);

    const handleVote = useCallback(() => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        incrementVoteCount();
        // @ts-ignore
        item.votedChoice = rateMedias;
      }
      setIsVoted(true);
      calculateVotes(resultGender);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [calculateVotes, resultGender, isVoted, rateMedias]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const handleSelectMedia = useCallback((selectedMedia: MediaItemType) => {
      setRateMedias((prevRateMedias) => {
        const shallowCopy = [...prevRateMedias];
        const mediaIndex = shallowCopy.findIndex((media) => media === selectedMedia);

        // Get current orderIndex from the closure - we need to calculate based on prevRateMedias
        const currentOrderIndex = prevRateMedias.indexOf(0);

        if (currentOrderIndex === -1) {
          return prevRateMedias; // No empty slot
        }

        if (mediaIndex !== -1) {
          // Media is already in the array, swap it
          shallowCopy[mediaIndex] = 0;
          shallowCopy[currentOrderIndex] = selectedMedia;
        } else {
          shallowCopy[currentOrderIndex] = selectedMedia;
        }

        const firstZeroIndex = shallowCopy.indexOf(0);
        setOrderIndex(firstZeroIndex);
        return shallowCopy;
      });
    }, []);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const removeMedia = useCallback((selectedMedia: MediaItemType) => {
      setRateMedias((prevRateMedias) => {
        const newArray = prevRateMedias.map((item: any) =>
          item.uri !== selectedMedia.uri ? item : 0
        );
        const firstZeroIndex = newArray.indexOf(0);
        setOrderIndex(firstZeroIndex);
        return newArray;
      });
    }, []);

    return (
      <View style={[styles.container, { borderColor, marginBottom: isVoted ? 0 : 16 }]}>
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
          {voteData.map((_, index) => (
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
          ))}
        </View>

        {isVoted ? (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButton}
              onPress={() => openResults(openBottomSheet, item, isVoted)}
              accessibilityRole="button"
              accessibilityLabel={t("accessibility.viewResults") || "View Results"}
            >
              <ResponsesIcon width={20} height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {voteNumberCompetition(item, resultGender)}
              </Text>
            </TouchableOpacity>

            {item.commentsAllowed && (
              <TouchableOpacity
                activeOpacity={1}
                style={styles.iconButtonWithMargin}
                onPress={() => openComment(openBottomSheet, item, isVoted)}
                accessibilityRole="button"
                accessibilityLabel={t("accessibility.viewComments") || "View Comments"}
              >
                <CommentIcon width={20} height={20} color={text} />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {item.comments?.length ?? 0}
                </Text>
              </TouchableOpacity>
            )}

            {item.messagesAllowed && (
              <TouchableOpacity
                activeOpacity={1}
                style={styles.iconButtonWithMargin}
                onPress={() => openGoProfile(openBottomSheet, item, isVoted)}
                accessibilityRole="button"
                accessibilityLabel={t("accessibility.viewProfiles") || "View Profiles"}
              >
                <GoProfileIcon height={20} color={text} />
                <Text style={[styles.voteNumber, { color: text }]}>{t("profiles")}</Text>
              </TouchableOpacity>
            )}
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

Competition.displayName = "Competition";

export default Competition;
