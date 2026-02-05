import { BestPieceProps, PollType } from "@/utils/types";
import { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  View,
  Animated,
  Dimensions,
  Platform,
  Text,
  TouchableOpacity,
} from "react-native";
import { styles } from "./BestPiece.styles";
import PollChoice from "./PollChoice";
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useVoteActions } from "@/context/AppContext";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Genders } from "@/utils/types";
import { castVote } from "@/api/client";
import { useUpdateVoteCache } from "@/api/queries";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";

import { voteNumberBestPiece } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import {
  openComment,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import CommentIcon from "@/assets/icons/comment.svg";
import GoProfileIcon from "@/assets/icons/go-profile.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { truncateName } from "@/utils/scripts/basicScripts";
import { usePostHog } from "posthog-react-native";

import TitleContainer from "@/components/TitleContainer";
import MediaContainer from "@/components/MediaContainer";

const { width } = Dimensions.get("window");

const BestPiece = memo(
  ({
    item,
    isVoteRequired,
    openBottomSheet,
    resultGender,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: BestPieceProps) => {
    const { borderColor, text } = colors;
    const { t } = useTranslation();
    const { incrementVoteCount, decrementVoteCount, getVoteCount } = useVoteActions();
    const [pointsEarned, setPointsEarned] = useState(0); // State for dynamic points
    const componentWidth = useMemo(() => (width - 48) / 2, []);
    const pollChoiceCount = item.medias.length;
    const [voteData, setVoteData] = useState(() => ({
      percentages: Array(pollChoiceCount).fill("0"),
      positions: Array(pollChoiceCount).fill(componentWidth),
    }));

    const [localVotes, setLocalVotes] = useState(item.votes);
    const [votedIndex, setVotedIndex] = useState<number | undefined>(
      typeof item.votedChoice === 'number' ? item.votedChoice : undefined
    );
    const { userData } = useAuthContext();
    const { showToast } = useToast();
    const { removePollFromFeed } = useInvalidateFeed();

    useEffect(() => {
      setLocalVotes(item.votes);
    }, [item.votes]);

    // Reset state when item.id changes (FlashList recycling fix)
    useEffect(() => {
      // Reset all vote-related state when component is recycled for a different item
      const hasValidVote = item.hasVoted && typeof item.votedChoice === 'number';
      setIsVoted(hasValidVote ?? false);
      setVotedIndex(hasValidVote ? item.votedChoice : undefined);
      setShowPointsAnimation(false);
      setPointsEarned(0);
    }, [item.id]);

    // Sync votedIndex from item when component remounts with cached data
    useEffect(() => {
      // Only sync if hasVoted is true AND votedChoice is valid
      if (item.hasVoted && item.votedChoice !== undefined && item.votedChoice !== null && typeof item.votedChoice === 'number') {
        if (item.votedChoice !== votedIndex) {
          setVotedIndex(item.votedChoice);
          setIsVoted(true);
        }
      }
    }, [item.hasVoted, item.votedChoice, item.id]);



    const getVoteGenderKey = useCallback((): Genders => {
      const gender = userData?.gender?.toLowerCase();
      if (gender === 'men') return Genders.Men;
      if (gender === 'women') return Genders.Women;
      if (gender === 'nonbinary') return Genders.Nonbinary;
      return Genders.Others;
    }, [userData?.gender]);

    const posthog = usePostHog();
    const updateVoteCache = useUpdateVoteCache();

    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const positionAnims = useMemo(
      () =>
        new Array(pollChoiceCount)
          .fill(null)
          .map(() => new Animated.Value(componentWidth)),
      [componentWidth, pollChoiceCount]
    );

    useEffect(() => {
      if (!isVoteRequired) {
        positionAnims.forEach((anim, index) => {
          anim.setValue(voteData.positions[index]);
        });
        return;
      }
      voteData.positions.forEach((position, index) => {
        updatePosition(position, positionAnims[index]);
      });
      return () => {
        positionAnims.forEach((anim) => anim.stopAnimation());
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [voteData.positions, positionAnims]);

    useEffect(() => {
      // Only set isVoted if hasVoted is true AND votedChoice is a valid index (number including 0 is valid)
      if (item.hasVoted && typeof item.votedChoice === 'number') {
        // Daha önce oy verilmişse
        setIsVoted(true);
        setVotedIndex(item.votedChoice);
        calculateVotes(resultGender);
      } else if (!isVoteRequired) {
        // Oy zorunlu değilse - sadece sonuçları göster, isVoted değiştirme
        if (!isOtherProfile) {
          setIsVoted(true);
        }
        calculateVotes(resultGender);
      } else if (isVoted) {
        // Yeni oy verildi
        calculateVotes(resultGender);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.hasVoted, item.votedChoice, isVoteRequired, resultGender, localVotes, isVoted]);

    const calculateVotes = useCallback(
      (gender: string[]) => {
        const pollChoiceCount = item.medias.length;
        const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;
        const relevantChoices = choiceKeys.slice(0, pollChoiceCount);

        // Calculate total votes for selected genders in each choice
        const voteTotals = relevantChoices.map((choiceKey) => {
          const choiceVotes = localVotes[choiceKey] || {};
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
      [localVotes, item.medias.length, componentWidth]
    );

    const checkMajorityAndShowAnimation = useCallback((votedIndex: number) => {
      // Calculate current percentages to determine majority
      const pollChoiceCount = item.medias.length;
      const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;
      const relevantChoices = choiceKeys.slice(0, pollChoiceCount);

      // We need to simulate the state AFTER our vote is added
      // Weight is 0 for other_profile votes (they don't count)
      const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);
      const genderKey = getVoteGenderKey();


      // Let's actually use the Backend Logic: Global Majority.
      // We should calculate majority based on 'all' to match backend 'calculateBestPiecePoints'
      const globalVoteTotals = relevantChoices.map((choiceKey, index) => {
        const choiceVotes = localVotes[choiceKey] || {};

        if (index === votedIndex) {
          // Add our vote
          if (resultGender.includes(genderKey) || resultGender.length === 4) { // 4 implies all
            return (resultGender.reduce((s, g) => s + (choiceVotes[g] ?? 0), 0)) + voteWeight;
          }
        }
        return resultGender.reduce((s, g) => s + (choiceVotes[g] ?? 0), 0);
      });

      const voteTotalsToUse = globalVoteTotals; // Renaming for clarity

      // Calculate total votes across all choices
      const total = voteTotalsToUse.reduce((sum, v) => sum + v, 0);

      // Find the highest voted choice
      const maxVotes = Math.max(...voteTotalsToUse);
      const majorityIndex = voteTotalsToUse.indexOf(maxVotes);

      // Show animation if user voted on the majority choice AND we are in Home Feed AND total votes >= 10
      if (votedIndex === majorityIndex && maxVotes > 0 && isHomeFeed && total >= 10) {
        let points = item.medias.length;
        // Double points if user is on their 10th vote
        if (getVoteCount() === 10) {
          points *= 2;
        }
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [localVotes, item.medias.length, resultGender, getVoteCount, isHomeFeed, isOtherProfile, getVoteGenderKey]);



    const handleVote = useCallback(async (index?: number) => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        if (!isOtherProfile) {
          incrementVoteCount();
        }
        // Check majority before marking as voted
        // For BestPiece, we use the voted index to check for majority
        if (index !== undefined) {
          checkMajorityAndShowAnimation(index);

          posthog?.capture("vote_casted", {
            poll_id: item.id,
            poll_type: PollType.BestPiece,
            voted_item_id: item.medias[index]?.uri,
            value: index,
          });

          // Optimistic update
          const genderKey = getVoteGenderKey();
          const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);
          const choiceKey = `choice${index}` as keyof typeof localVotes;

          // Create updated votes object for cache
          const newVotes = {
            ...localVotes,
            [choiceKey]: {
              ...localVotes[choiceKey],
              [genderKey]: (localVotes[choiceKey][genderKey] ?? 0) + voteWeight
            }
          };
          setLocalVotes(newVotes);

          // Store voted index in local state
          setVotedIndex(index);

          // Update query cache for persistence across remounts
          // Pass updated votes and isOtherProfile to properly cache the optimistic update
          updateVoteCache(item.id.toString(), index, newVotes, isOtherProfile);

          // Send vote to backend
          try {
            await castVote({
              pollId: item.id.toString(),
              choice: { choiceIndex: index },
              source: isOtherProfile ? 'other_profile' : (isHomeFeed ? 'home_feed' : undefined),
            });
          } catch (error: any) {
            // If already voted (409 Conflict), this is fine - the vote exists on the backend
            // Keep the optimistic update in place
            if (error?.message?.includes('Already voted')) {
              console.log('Vote already recorded on backend');
            } else {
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
              console.error('Failed to submit BestPiece vote:', error);
            }
          }
        }
      }
      setIsVoted(true);
      // calculateVotes triggered by effect
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [checkMajorityAndShowAnimation, getVoteGenderKey, item.id]);

    const renderPollChoice = useCallback(
      (index: number) => (
        <PollChoice
          index={index}
          key={index}
          percentage={voteData.percentages[index]}
          positionAnim={positionAnims[index]}
          text={`${t("media")}#${index + 1}`}
          isVoted={isVoted}
          handleVote={handleVote}
          votedChoice={votedIndex}
          style={[
            { width: componentWidth },
            index % 2 === 0
              ? styles.pollChoiceContainerLeft
              : styles.pollChoiceContainerRight,
          ]}
        />
      ),
      [voteData.percentages, positionAnims, isVoted, handleVote, componentWidth, votedIndex, t]
    );

    const chunkedIndices = useMemo(() => {
      const indices = [...Array(pollChoiceCount).keys()];
      const chunks: number[][] = [];
      for (let i = 0; i < indices.length; i += 2) {
        chunks.push(indices.slice(i, i + 2));
      }
      return chunks;
    }, [pollChoiceCount]);

    return (
      <View style={[styles.container, { borderColor }]}>
        <TitleContainer
          title={item.title}
          pollType={PollType.BestPiece}
          openPollSettings={() =>
            openPollSettings(posthog, openBottomSheet, item, isVoted)
          }
        />
        <MediaContainer medias={item.medias} pollId={item.id} />
        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}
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

        <View style={styles.actionContainer}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButton}
            onPress={() => openResults(posthog, openBottomSheet, { ...item, votes: localVotes }, isVoted)}
          >
            <ResponsesIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberBestPiece({ ...item, votes: localVotes }, resultGender)}
            </Text>
          </TouchableOpacity>
          {item.commentsAllowed && <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButtonWithMargin}
            onPress={() => openComment(posthog, openBottomSheet, item, isVoted)}
          >
            <CommentIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {item.commentCount ?? 0}
            </Text>
          </TouchableOpacity>}

          {item.goProfileAllowed && <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButtonWithMargin}
            onPress={() => router.navigate({
              pathname: routerPathnames.otherProfile,
              params: {
                id: item.creator?.id || item.creatorId
              }
            })}
          >
            <GoProfileIcon height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {truncateName(item.creator?.username || "", 7)}
            </Text>
          </TouchableOpacity>}

        </View>
      </View>
    );
  },
  // Optimized memo comparison
  (prevProps, nextProps) => {
    return (
      prevProps.item.id === nextProps.item.id &&
      prevProps.item.hasVoted === nextProps.item.hasVoted &&
      prevProps.item.commentCount === nextProps.item.commentCount &&
      prevProps.item.votedChoice === nextProps.item.votedChoice &&
      prevProps.isVoteRequired === nextProps.isVoteRequired &&
      prevProps.colors === nextProps.colors &&
      prevProps.isHomeFeed === nextProps.isHomeFeed &&
      prevProps.isOtherProfile === nextProps.isOtherProfile &&
      JSON.stringify(prevProps.resultGender) === JSON.stringify(nextProps.resultGender)
    );
  }
);

export default BestPiece;
