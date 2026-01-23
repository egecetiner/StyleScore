import { memo, useCallback, useEffect, useState } from "react";
import { View, Platform, Text, TouchableOpacity } from "react-native";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { CompetitionProps, MediaItemType, PollType } from "@/utils/types";
import * as Haptics from "expo-haptics";
import MediaContainer from "../MediaContainer";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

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
import { usePostHog } from "posthog-react-native";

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
    const { incrementVoteCount, voteCount } = useAppContext();
    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const [voteData, setVoteData] = useState(Array(4).fill("0"));
    const [rateMedias, setRateMedias] = useState<any[]>(Array(4).fill(0));
    const [orderIndex, setOrderIndex] = useState(0);

    const posthog = usePostHog();

    const calculateVotes = useCallback(
      (gender: Array<string>, currentRateMedias?: any[]) => {
        const mediasToUse = currentRateMedias || rateMedias;
        const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

        // Her medya için puanları hesapla
        const mediaScores = choiceKeys.map((choiceKey) => {
          const choiceVotes = item.votes[choiceKey] || {};

          // Seçili cinsiyetler için toplamları topla
          const stats = gender.reduce(
            (acc, gen) => {
              const genVotes = choiceVotes[gen] || { first: 0, second: 0, third: 0, fourth: 0 };
              acc.first += genVotes.first || 0;
              acc.second += genVotes.second || 0;
              acc.third += genVotes.third || 0;
              acc.fourth += genVotes.fourth || 0;
              return acc;
            },
            { first: 0, second: 0, third: 0, fourth: 0 }
          );

          // Puan hesapla (1. sıra=4, 2. sıra=3, 3. sıra=2, 4. sıra=1)
          return (stats.first * 4) + (stats.second * 3) + (stats.third * 2) + (stats.fourth * 1);
        });

        // Toplam puanı bul (yüzde hesaplamak için)
        const totalScore = mediaScores.reduce((sum, score) => sum + score, 0);

        // Kullanıcı sıralamasına göre voteData oluştur
        const percentages = mediasToUse.map((media) => {
          if (!media) return 0;
          const mediaIndex = item.medias.findIndex((m) => m.uri === media.uri);

          if (mediaIndex >= 0 && mediaIndex < choiceKeys.length) {
            // Yüzde mi yoksa direkt puan mı göstermek istiyorsun?
            // Şimdilik puanın toplam içindeki yüzdesini gösterelim
            return totalScore > 0
              ? ((mediaScores[mediaIndex] / totalScore) * 100).toFixed(0)
              : 0;
          }
          return 0;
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
      openPollSettings(posthog, openBottomSheet, item, isVoted);
    }, [openBottomSheet, item, isVoted]);

    const [pointsEarned, setPointsEarned] = useState(0);

    const checkMajorityAndShowAnimation = useCallback((userRateMedias: any[]) => {
      // Calculate scores for each media using Borda count
      const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

      const mediaScores = choiceKeys.map((choiceKey, index) => {
        const choiceVotes = item.votes[choiceKey] || {};

        // Sum across selected genders
        const stats = resultGender.reduce(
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

        // Calculate score
        const score = (stats.first * 4) + (stats.second * 3) + (stats.third * 2) + (stats.fourth * 1);

        return { index, score };
      });

      // Sort by score descending to get the majority ranking
      mediaScores.sort((a, b) => b.score - a.score);
      const majorityRankingIndices = mediaScores.map(v => v.index);

      // Get user ranking indices
      const userRankingIndices = userRateMedias.map(media => {
        if (!media) return -1;
        return item.medias.findIndex((m) => m.uri === media.uri);
      });

      // Count matches
      let matchCount = 0;
      userRankingIndices.forEach((userIndex, rankPosition) => {
        if (userIndex !== -1 && userIndex === majorityRankingIndices[rankPosition]) {
          matchCount++;
        }
      });

      let points = matchCount * 2;

      // Double points if user is on their 10th vote (voteCount is 10 because it represents the state where the bar is full)
      if (voteCount === 10) {
        points *= 2;
      }


      // Show animation if user earned any points
      if (points > 0) {
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [item.votes, item.medias, resultGender, voteCount]);

    const handleVote = useCallback(() => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        incrementVoteCount();
        checkMajorityAndShowAnimation(rateMedias);
        // @ts-ignore
        item.votedChoice = rateMedias;

        posthog?.capture("vote_casted", {
          poll_id: item.id,
          poll_type: PollType.Competition,
          voted_item_id: rateMedias.map((m: any) => m?.id || 0),
        });
      }
      setIsVoted(true);
      calculateVotes(resultGender);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [calculateVotes, resultGender, isVoted, rateMedias, checkMajorityAndShowAnimation]);

    const handleSelectMedia = useCallback(
      (selectedMedia: MediaItemType) => {
        posthog?.capture("competition_media_selected", {
          poll_id: item.id,
          media_uri: selectedMedia.uri,
          target_slot: orderIndex,
        });

        setRateMedias((prevRateMedias) => {
          const shallowCopy = [...prevRateMedias];
          const mediaIndex = shallowCopy.findIndex(
            (media) => media === selectedMedia
          );

          // Get current orderIndex from the closure
          const currentOrderIndex = orderIndex;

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
      },
      [orderIndex]
    );

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const removeMedia = useCallback((selectedMedia: MediaItemType) => {
      posthog?.capture("competition_media_removed", {
        poll_id: item.id,
        media_uri: selectedMedia.uri,
      });

      setRateMedias((prevRateMedias) => {
        const newArray = prevRateMedias.map((item: any) => {
          if (item === 0) return 0;

          const isMatch = (item.userId && selectedMedia.userId)
            ? item.userId === selectedMedia.userId
            : item.uri === selectedMedia.uri;

          return !isMatch ? item : 0;
        });
        const firstZeroIndex = newArray.indexOf(0);
        setOrderIndex(firstZeroIndex);
        return newArray;
      });
    }, []);

    const handlePollChoiceClick = useCallback((value: number | ((prevState: number) => number)) => {
      let newIndex: number;
      if (typeof value === 'function') {
        newIndex = value(orderIndex);
      } else {
        newIndex = value;
      }

      posthog?.capture("competition_slot_selected", {
        poll_id: item.id,
        slot_index: newIndex,
      });
      setOrderIndex(newIndex);
    }, [orderIndex]);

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
        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}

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
                rateMedias.every((val) => val === 0 || !val) && isVoted
                  ? item.medias
                  : rateMedias.map((val, i) => (val && val !== 0) ? val : item.medias[i])
              }
              removeMedia={removeMedia}
              orderIndex={orderIndex}
              setOrderIndex={handlePollChoiceClick}
            />
          ))}
        </View>

        {isVoted ? (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButton}
              onPress={() => openResults(posthog, openBottomSheet, item, isVoted)}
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
                onPress={() => openComment(posthog, openBottomSheet, item, isVoted)}
              >
                <CommentIcon width={20} height={20} color={text} />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {item.comments?.length ?? 0}
                </Text>
              </TouchableOpacity>
            )}

            {item.goProfileAllowed && (
              <TouchableOpacity
                activeOpacity={1}
                style={styles.iconButtonWithMargin}
                onPress={() => openGoProfile(posthog, openBottomSheet, item, isVoted)}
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
