import { memo, useCallback, useEffect, useState, useMemo, useRef } from "react";
import { View, Platform, Text, TouchableOpacity } from "react-native";
import TitleContainer from "../TitleContainer";
import { styles } from "./Competition.styles";
import { CompetitionProps, MediaItemType, PollType } from "@/utils/types";

/**
 * Generate a deterministic shuffle based on a seed string
 * This ensures the same user sees the same order for a poll, but different users see different orders
 */
const seededShuffle = <T,>(array: T[], seed: string): T[] => {
  const result = [...array];

  // Simple hash function to convert seed to number
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Fisher-Yates shuffle with seeded random
  const seededRandom = () => {
    hash = (hash * 1103515245 + 12345) & 0x7fffffff;
    return hash / 0x7fffffff;
  };

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};
import * as Haptics from "expo-haptics";
import MediaContainer from "../MediaContainer";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useAppContext } from "@/context/AppContext";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Genders } from "@/utils/types";
import { castVote } from "@/api/client";
import { useUpdateVoteCache } from "@/api/queries";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";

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

/**
 * Convert votedChoice from backend (indices array) to media objects array
 * Backend returns: [0, 2, 1, 3] (indices in item.medias order)
 * Frontend expects: [mediaObj0, mediaObj2, mediaObj1, mediaObj3] (actual media objects in ranked order)
 */
const convertVotedChoiceToMedias = (votedChoice: any, medias: MediaItemType[]): any[] => {
  if (!votedChoice || !Array.isArray(votedChoice)) return Array(4).fill(0);

  // Check if votedChoice already contains media objects (from local state) vs indices (from backend)
  const firstItem = votedChoice[0];
  if (firstItem && typeof firstItem === 'object' && firstItem.uri) {
    // Already media objects, return as-is
    return votedChoice;
  }

  // Convert indices to media objects
  // votedChoice = [0, 2, 1, 3] means: 1st place = media[0], 2nd place = media[2], etc.
  return votedChoice.map((index: number) => {
    if (index === -1 || index === null || index === undefined) return 0;
    if (typeof index === 'number' && medias[index]) {
      return medias[index];
    }
    return 0;
  });
};

const Competition = memo(
  ({
    item,
    isVisible,
    openBottomSheet,
    resultGender,
    isVoteRequired,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: CompetitionProps) => {
    const { borderColor, text } = colors;
    const { t } = useTranslation();
    const { incrementVoteCount, decrementVoteCount, voteCount } = useAppContext();
    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const [voteData, setVoteData] = useState(Array(4).fill("0"));
    const [rateMedias, setRateMedias] = useState<any[]>(Array(4).fill(0));
    const [orderIndex, setOrderIndex] = useState(0);
    const [localVotes, setLocalVotes] = useState(item.votes);
    const { userData } = useAuthContext();
    const { showToast } = useToast();
    const { removePollFromFeed } = useInvalidateFeed();

    useEffect(() => {
      setLocalVotes(item.votes);
    }, [item.votes]);

    // Reset state when item.id changes (FlashList recycling fix)
    useEffect(() => {
      // Reset all vote-related state when component is recycled for a different item
      const hasValidVote = item.hasVoted && Array.isArray(item.votedChoice) && item.votedChoice.some((v: any) => v !== 0 && v !== null && v !== undefined);
      // Check if current user is a participant by checking if their userId is in any media
      const isParticipant = userData?.id && item.medias?.some((m: MediaItemType) => m.userId?.toString() === userData.id?.toString());

      // Set isVoted if user has voted OR if user is a participant
      setIsVoted((hasValidVote ?? false) || !!isParticipant);
      if (hasValidVote && item.votedChoice) {
        const convertedMedias = convertVotedChoiceToMedias(item.votedChoice, item.medias);
        setRateMedias(convertedMedias);
        const firstZeroIndex = convertedMedias.findIndex((m: any) => m === 0 || !m);
        setOrderIndex(firstZeroIndex !== -1 ? firstZeroIndex : convertedMedias.length);
      } else {
        setRateMedias(Array(4).fill(0));
        setOrderIndex(0);
      }
      setShowPointsAnimation(false);
      setPointsEarned(0);
    }, [item.id, item.medias, userData?.id]);



    const getVoteGenderKey = useCallback((): Genders => {
      const gender = userData?.gender?.toLowerCase();
      if (gender === 'men') return Genders.Men;
      if (gender === 'women') return Genders.Women;
      if (gender === 'nonbinary') return Genders.Nonbinary;
      return Genders.Others;
    }, [userData?.gender]);

    // Sync rateMedias from item when component remounts with cached data
    useEffect(() => {
      // Only sync if hasVoted is true AND votedChoice is valid
      if (item.hasVoted && item.votedChoice && Array.isArray(item.votedChoice) && item.votedChoice.length > 0) {
        const hasVotes = item.votedChoice.some((v: any) => v !== 0 && v !== null && v !== undefined);
        if (hasVotes && !isVoted) {
          const convertedMedias = convertVotedChoiceToMedias(item.votedChoice, item.medias);
          setRateMedias(convertedMedias);
          const firstZeroIndex = convertedMedias.findIndex((m: any) => m === 0 || !m);
          setOrderIndex(firstZeroIndex !== -1 ? firstZeroIndex : convertedMedias.length);
          setIsVoted(true);
        }
      }
    }, [item.hasVoted, item.votedChoice, item.id]);

    const posthog = usePostHog();
    const updateVoteCache = useUpdateVoteCache();

    const calculateVotes = useCallback(
      (gender: Array<string>, currentRateMedias?: any[]) => {
        const mediasToUse = currentRateMedias || rateMedias;

        // Calculate total points each media has received from ALL votes
        // localVotes contains the aggregated points from backend
        const scores = mediasToUse.map((media, rankIndex) => {
          if (!media || media === 0) {
            // For empty slots, get the total points for this media index from backend
            const choiceKey = `choice${rankIndex}` as keyof typeof localVotes;
            // @ts-ignore
            const choiceData = localVotes[choiceKey];

            // Ensure choiceData is an object with gender breakdown
            if (!choiceData || typeof choiceData !== 'object') return 0;

            // Sum points from all selected genders
            if (gender && gender.length > 0) {
              // @ts-ignore
              return gender.reduce((sum, g) => {
                const genderKey = g?.toLowerCase() || 'all';
                return sum + ((choiceData as any)[genderKey] || 0);
              }, 0);
            }

            // @ts-ignore
            return choiceData.all || 0;
          }

          // For filled slots (user voted), find which media index this corresponds to
          const mediaIndex = item.medias.findIndex((m: any) =>
            m.uri === media.uri || (m.userId && media.userId && m.userId === media.userId)
          );

          if (mediaIndex >= 0 && mediaIndex <= 3) {
            const choiceKey = `choice${mediaIndex}` as keyof typeof localVotes;
            // @ts-ignore
            const choiceData = localVotes[choiceKey];

            // Ensure choiceData is an object with gender breakdown
            if (!choiceData || typeof choiceData !== 'object') return 0;

            // Sum points from all selected genders
            if (gender && gender.length > 0) {
              // @ts-ignore
              return gender.reduce((sum, g) => {
                const genderKey = g?.toLowerCase() || 'all';
                return sum + ((choiceData as any)[genderKey] || 0);
              }, 0);
            }

            // @ts-ignore
            return choiceData.all || 0;
          }

          return 0;
        });

        setVoteData(scores);
      },
      [rateMedias, localVotes, item.medias]
    );

    useEffect(() => {
      // Check if current user is a participant by checking if their userId is in any media
      const isParticipant = userData?.id && item.medias?.some((m: MediaItemType) => m.userId?.toString() === userData.id?.toString());

      // Only set isVoted if hasVoted is true AND votedChoice is a valid array with actual media selections
      if (item.hasVoted && Array.isArray(item.votedChoice) && item.votedChoice.length > 0) {
        const hasValidVotes = item.votedChoice.some((v: any) => v !== 0 && v !== null && v !== undefined);
        if (hasValidVotes) {
          // Daha önce oy verilmişse - convert indices to media objects
          const convertedMedias = convertVotedChoiceToMedias(item.votedChoice, item.medias);
          setRateMedias(convertedMedias);
          const firstZeroIndex = convertedMedias.findIndex((m: any) => m === 0 || !m);
          setOrderIndex(firstZeroIndex !== -1 ? firstZeroIndex : convertedMedias.length);
          setIsVoted(true);
          calculateVotes(resultGender, convertedMedias);
        }
      } else if (!isVoteRequired || isParticipant) {
        // Oy zorunlu değilse veya kullanıcı katılımcıysa - sadece sonuçları göster
        if (!isOtherProfile || isParticipant) {
          setIsVoted(true);
        }
        calculateVotes(resultGender);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.hasVoted, item.votedChoice, isVoteRequired, resultGender, item.medias, userData?.id]);

    // Recalculate votes when localVotes changes (e.g., after optimistic update)
    useEffect(() => {
      if (isVoted) {
        calculateVotes(resultGender, rateMedias.some(m => m && m !== 0) ? rateMedias : undefined);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [localVotes]);

    const openPollSettingsCallback = useCallback(() => {
      openPollSettings(posthog, openBottomSheet, item, isVoted);
    }, [openBottomSheet, item, isVoted]);

    const [pointsEarned, setPointsEarned] = useState(0);

    const checkMajorityAndShowAnimation = useCallback((userRateMedias: any[]) => {
      // Weight is 0 for other_profile votes (they don't count)
      const voteWeight = isOtherProfile ? 0 : (voteCount >= 10 ? 2 : 1);
      const genderKey = getVoteGenderKey();

      // Calculate current community standing for each media
      // localVotes has choice0, choice1, etc. with { all: totalPoints }
      // We need to simulate adding our points (10, 6, 3, 0) to the totals

      // Map user choices to indices to know where to add points
      // userRateMedias = [MediaA, MediaB, MediaC, MediaD] (User's 1st, 2nd, 3rd, 4th)
      const userRankingsPoints = [10, 6, 3, 0];
      const pointsToAddPerIndex = new Map<number, number>();

      userRateMedias.forEach((media, rankPosition) => {
        if (!media || media === 0) return;
        const mediaIndex = item.medias.findIndex((m: any) =>
          m.uri === media.uri || (m.userId && media.userId && m.userId === media.userId)
        );
        if (mediaIndex !== -1) {
          pointsToAddPerIndex.set(mediaIndex, (userRankingsPoints[rankPosition] || 0) * voteWeight);
        }
      });

      const mediaScores = item.medias.map((_, index) => {
        const choiceKey = `choice${index}` as keyof typeof localVotes;
        // @ts-ignore - localVotes structure is dynamic based on poll type
        let score = localVotes[choiceKey]?.all || 0;

        // Add our simulated points
        score += (pointsToAddPerIndex.get(index) || 0);

        return { index, score };
      });

      // Sort to find current community ranking (highest score first)
      mediaScores.sort((a, b) => b.score - a.score);
      const communityRanking = mediaScores.map(m => m.index);

      // Compare user's ranking with community ranking
      // userRateMedias is an array of media objects in the user's ordered preference
      let points = 0;

      userRateMedias.forEach((userMedia, rankPosition) => {
        if (!userMedia || userMedia === 0) return;

        // Find the original index of this media in the poll's media list
        const userMediaIndex = item.medias.findIndex((m: any) =>
          m.uri === userMedia.uri || (m.userId && userMedia.userId && m.userId === userMedia.userId)
        );

        // Check if user's ranking matches community ranking for this position
        if (userMediaIndex !== -1 && communityRanking[rankPosition] === userMediaIndex) {
          points += 2;
        }
      });

      // Double points if user is on their 10th vote
      if (voteCount === 10) {
        points *= 2;
      }

      const totalVotes = (localVotes.count || 0) + voteWeight;

      // Show animation if user earned any points AND we are in Home Feed AND total votes >= 10
      if (points > 0 && isHomeFeed && totalVotes >= 10) {
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [localVotes, item.medias, voteCount, isHomeFeed, isOtherProfile, getVoteGenderKey]);



    const handleVote = useCallback(async () => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        if (!isOtherProfile) {
          incrementVoteCount();
        }
        checkMajorityAndShowAnimation(rateMedias);
        // @ts-ignore
        item.votedChoice = rateMedias;

        posthog?.capture("vote_casted", {
          poll_id: item.id,
          poll_type: PollType.Competition,
          voted_item_id: rateMedias.map((m: any) => m?.id || 0),
        });

        // Convert rateMedias to rankings array (indices of medias in original order)
        const rankings = rateMedias.map((media: any) => {
          if (!media || media === 0) return -1;
          const mediaIndex = item.medias.findIndex((m: any) =>
            m.uri === media.uri || (m.userId && media.userId && m.userId === media.userId)
          );
          return mediaIndex;
        }).filter((idx: number) => idx !== -1);

        // Optimistic update - add points to each choice based on ranking
        // Points: 1st=10, 2nd=6, 3rd=3, 4th=0
        const RANK_POINTS = [10, 6, 3, 0];
        const genderKey = getVoteGenderKey();
        const voteWeight = isOtherProfile ? 0 : (voteCount >= 10 ? 2 : 1);

        // Create updated votes object for cache
        const defaultChoice = { all: 0, men: 0, women: 0, nonbinary: 0, others: 0 };
        const defaultVotes = {
          choice0: { ...defaultChoice },
          choice1: { ...defaultChoice },
          choice2: { ...defaultChoice },
          choice3: { ...defaultChoice },
          count: 0,
          countByGender: { ...defaultChoice },
        };

        const safeVotes = localVotes || defaultVotes;
        const newVotes = { ...safeVotes };

        // Increment vote count
        newVotes.count = (safeVotes.count || 0) + voteWeight;

        // Initialize countByGender if it doesn't exist
        if (!newVotes.countByGender) {
          newVotes.countByGender = { ...defaultChoice };
        }

        // Increment gender-specific vote count
        newVotes.countByGender.all = (safeVotes.countByGender?.all || 0) + voteWeight;
        newVotes.countByGender[genderKey] = (safeVotes.countByGender?.[genderKey] || 0) + voteWeight;

        // Add points to each choice based on user's ranking
        rateMedias.forEach((media: any, rankIndex: number) => {
          if (media && media !== 0 && rankIndex < 4) {
            // Find which choice index this media corresponds to
            const mediaIndex = item.medias.findIndex((m: any) =>
              m.uri === media.uri || (m.userId && media.userId && m.userId === media.userId)
            );

            if (mediaIndex >= 0 && mediaIndex <= 3) {
              const choiceKey = `choice${mediaIndex}`;
              const points = RANK_POINTS[rankIndex] * voteWeight;
              const prevChoice = (safeVotes as any)[choiceKey] || { ...defaultChoice };

              (newVotes as any)[choiceKey] = {
                ...prevChoice,
                all: (prevChoice.all || 0) + points,
                [genderKey]: (prevChoice[genderKey] || 0) + points,
              };
            }
          }
        });

        setLocalVotes(newVotes);

        // Update query cache for persistence across remounts
        // Pass updated votes and isOtherProfile to properly cache the optimistic update
        updateVoteCache(item.id.toString(), rateMedias, newVotes, isOtherProfile);

        // Send vote to backend
        try {
          await castVote({
            pollId: item.id.toString(),
            choice: { rankings },
            source: isOtherProfile ? 'other_profile' : (isHomeFeed ? 'home_feed' : undefined),
          });
        } catch (error) {
          const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();
          console.log('Vote error:', errorMessage);
          if (errorMessage.includes('not found') || errorMessage.includes('not active')) {
            showToast(t('pollRemoved'), { variant: 'error' });
            // Remove this poll from feed instead of refreshing entire list
            removePollFromFeed(item.id);
            // Rollback voteCount since vote failed
            if (!isOtherProfile) {
              decrementVoteCount();
            }
          }
          console.error('Failed to submit Competition vote:', error);
        }
      }
      setIsVoted(true);
      // Note: calculateVotes will be triggered by useEffect when localVotes changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resultGender, isVoted, rateMedias, checkMajorityAndShowAnimation, getVoteGenderKey, item.id]);

    const handleSelectMedia = useCallback(
      (selectedMedia: MediaItemType) => {
        if (!selectedMedia) return;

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

    const displayMedias = useMemo(() => {
      // If it's a competition and not ready (accumulating), show placeholders
      if (item.pollType === PollType.Competition && !item.isReady) {
        const padded = [...item.medias];
        // Ensure we have 4 slots
        while (padded.length < 4) {
          padded.push({
            uri: `waiting-${padded.length}-${item.id}`,
            type: "image",
            isWaiting: true,
          } as MediaItemType);
        }
        return padded;
      }

      // Shuffle medias for fair voting - each user sees a different order
      // Uses poll ID + user ID as seed for deterministic shuffle per user
      // This prevents position bias (first media getting more votes)
      // Vote counting uses original media indices, so shuffling display order doesn't affect results
      if (item.pollType === PollType.Competition && item.isReady) {
        const seed = `${item.id}-${userData?.id || 'anonymous'}`;
        return seededShuffle(item.medias, seed);
      }

      return item.medias;
    }, [item.medias, item.pollType, item.isReady, item.id, userData?.id]);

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
          medias={displayMedias}
          selectMedia={handleSelectMedia}
          orderIndex={orderIndex}
          rateMedias={rateMedias}
          pollId={item.id}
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
                isVoted && rateMedias.every((val) => val === 0 || !val)
                  ? displayMedias
                  : isVoted
                    ? rateMedias.map((val, i) => (val && val !== 0) ? val : displayMedias[i])
                    : rateMedias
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
              onPress={() => openResults(posthog, openBottomSheet, { ...item, votes: localVotes }, isVoted)}
            >
              <ResponsesIcon width={20} height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {voteNumberCompetition({ ...item, votes: localVotes }, resultGender)}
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
                  {item.commentCount ?? 0}
                </Text>
              </TouchableOpacity>
            )}

            {item.goProfileAllowed && item.medias.some((m: MediaItemType) => !m.hasLeft && m.userId !== userData?.id && (m.goProfileAllowed ?? true)) && (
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
