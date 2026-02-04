import { View, Text, Animated, Platform, TouchableOpacity, Dimensions } from "react-native";
import {
  useState,
  useRef,
  useCallback,
  useMemo,
  useLayoutEffect,
  useEffect,
  memo,
} from "react";
import ProgressChart from "../ProgressChart";
import { PollType, RateItProps } from "@/utils/types";
import { styles } from "./RateIt.styles";
import Stars from "./Stars";
import * as Haptics from "expo-haptics";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useVoteActions } from "@/context/AppContext";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Genders } from "@/utils/types";
import { castVote } from "@/api/client";
import { useUpdateVoteCache } from "@/api/queries";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";

import { voteNumberRateIt } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import CommentIcon from "@/assets/icons/comment.svg";
import {
  openComment,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import GoProfileIcon from "@/assets/icons/go-profile.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { truncateName } from "@/utils/scripts/basicScripts";
import { usePostHog } from "posthog-react-native";

import TitleContainer from "@/components/TitleContainer";
import MediaContainer from "@/components/MediaContainer";

const RateIt = memo(
  ({
    item,
    openBottomSheet,
    resultGender,
    isVoteRequired,
    rank,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: RateItProps) => {
    const { text } = colors;
    const [selectedStars, setSelectedStars] = useState(0);
    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const [pointsEarned, setPointsEarned] = useState(0); // State for dynamic points
    const [score, setScore] = useState(0);
    const { t } = useTranslation();
    const { incrementVoteCount, decrementVoteCount, getVoteCount } = useVoteActions();

    // Use ref with item.id tracking to recreate Animated.Value on recycling
    const overlayOpacityRef = useRef<{ value: Animated.Value; itemId: string | number }>({
      value: new Animated.Value(0),
      itemId: item.id
    });

    // Reset Animated.Value when item.id changes (FlashList recycling)
    if (overlayOpacityRef.current.itemId !== item.id) {
      overlayOpacityRef.current = {
        value: new Animated.Value(0),
        itemId: item.id
      };
    }

    const overlayOpacity = overlayOpacityRef.current.value;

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
      const hasValidVote = item.hasVoted && typeof item.votedChoice === 'number' && item.votedChoice > 0;
      setIsVoted(hasValidVote ?? false);
      setSelectedStars(hasValidVote ? item.votedChoice : 0);
      setShowPointsAnimation(false);
      setPointsEarned(0);
      setScore(0);
    }, [item.id]);



    const getVoteGenderKey = useCallback((): Genders => {
      const gender = userData?.gender?.toLowerCase();
      if (gender === 'men') return Genders.Men;
      if (gender === 'women') return Genders.Women;
      if (gender === 'nonbinary') return Genders.Nonbinary;
      return Genders.Others;
    }, [userData?.gender]);

    // Sync selectedStars from item when component remounts with cached data
    useEffect(() => {
      // Only sync if hasVoted is true AND votedChoice is valid
      if (item.hasVoted && item.votedChoice !== undefined && typeof item.votedChoice === 'number') {
        if (item.votedChoice !== selectedStars && item.votedChoice > 0) {
          setSelectedStars(item.votedChoice);
          setIsVoted(true);
        }
      }
    }, [item.hasVoted, item.votedChoice, item.id]);

    const posthog = usePostHog();
    const updateVoteCache = useUpdateVoteCache();

    useEffect(() => {
      // Set isVoted if user has already voted
      if (item.hasVoted && typeof item.votedChoice === 'number' && item.votedChoice > 0) {
        setIsVoted(true);
      } else if (!isVoteRequired && !isOtherProfile) {
        setIsVoted(true);
      }

      // Always calculate votes to show current score (regardless of vote status)
      calculateVotes(resultGender);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.hasVoted, item.votedChoice, resultGender, localVotes]);

    const handlePress = useCallback((index: number) => {
      if (Platform.OS === "ios") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setSelectedStars(index + 1);
    }, []);

    const calculateVotes = useCallback(
      (genders: string[]) => {
        if (genders.length === 0) {
          setScore(0);
          return;
        }

        let newScore = 0;
        if (genders.length === 4) {
          // All genders selected - use 'all' aggregate
          newScore = localVotes.all.totalVotes > 0
            ? localVotes.all.totalScore / localVotes.all.totalVotes
            : 0;
        } else {
          // Specific genders selected - average their scores
          let totalScoreSum = 0;
          let validGenderCount = 0;

          for (const genderItem of genders) {
            const votes = localVotes[genderItem];
            if (votes && votes.totalVotes > 0) {
              totalScoreSum += votes.totalScore / votes.totalVotes;
              validGenderCount++;
            }
          }

          newScore = validGenderCount > 0 ? totalScoreSum / validGenderCount : 0;
        }

        setScore(isNaN(newScore) ? 0 : newScore);
      },
      [localVotes]
    );

    useLayoutEffect(() => {
      if (!isVoteRequired) {
        overlayOpacity.setValue(0);
        return;
      }
      const animation = Animated.timing(overlayOpacity, {
        toValue: isVoted || !selectedStars ? 0 : 0.6,
        duration: 600,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }, [isVoted, selectedStars, overlayOpacity]);

    const checkMajorityAndShowAnimation = useCallback((userRating: number) => {
      // Simulate state after vote
      // Weight is 0 for other_profile votes (they don't count)
      const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);
      const genderKey = getVoteGenderKey();

      // Calculate stats based on resultGender (simulating backend 'all' if all selected, else filtered)
      // Note: Backend uses 'all'. Frontend arguably should show success based on what user sees?
      // But for Points, it should match Backend. Backend uses 'all'.
      // However, typical behavior is "Did I guess right for this crowd?".
      // Let's assume user tracks "All" for points. 
      // Existing logic used resultGender. Let's keep using it but simulate addition.

      const currentTotalVotes = resultGender.length === 4
        ? localVotes.all.totalVotes
        : resultGender.reduce((acc, g) => acc + (localVotes[g]?.totalVotes ?? 0), 0);

      const currentTotalScore = resultGender.length === 4
        ? localVotes.all.totalScore
        : resultGender.reduce((acc, g) => acc + (localVotes[g]?.totalScore ?? 0), 0);

      // Add our vote (if we are part of the view)
      let finalTotalVotes = currentTotalVotes;
      let finalTotalScore = currentTotalScore;

      if (resultGender.includes(genderKey) || resultGender.length === 4) {
        finalTotalVotes += voteWeight;
        finalTotalScore += (userRating * voteWeight);
      }

      const avgScore = finalTotalVotes > 0 ? finalTotalScore / finalTotalVotes : 2.5; // fallback?
      // If first vote: finalTotalScore = rating * weight. finalTotalVotes = weight. avg = rating. Correct.

      const lowerBound = Math.floor(avgScore);
      const upperBound = Math.ceil(avgScore);

      // Show animation if user score is within the range [floor(avg), ceil(avg)] AND we are in Home Feed AND total votes >= 10
      // e.g. if avg is 5.6, 5 and 6 are accepted
      if ((userRating === lowerBound || userRating === upperBound) && isHomeFeed && finalTotalVotes >= 10) {
        let points = 5;
        // Double points if user is on their 10th vote
        if (getVoteCount() === 10) {
          points *= 2;
        }
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [localVotes, resultGender, getVoteCount, isHomeFeed, isOtherProfile, getVoteGenderKey]);



    const handleVote = useCallback(async () => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        if (!isOtherProfile) {
          incrementVoteCount();
        }
        checkMajorityAndShowAnimation(selectedStars);
        // @ts-ignore
        item.votedChoice = selectedStars;

        posthog?.capture("vote_casted", {
          poll_id: item.id,
          poll_type: PollType.RateIt,
          value: selectedStars,
        });

        // Optimistic update
        const genderKey = getVoteGenderKey();
        const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);

        // Create updated votes object for cache
        const newVotes = { ...localVotes };

        // Update All
        newVotes.all = {
          totalVotes: localVotes.all.totalVotes + voteWeight,
          totalScore: localVotes.all.totalScore + (selectedStars * voteWeight)
        };

        // Update specific gender
        if (genderKey) {
          newVotes[genderKey] = {
            totalVotes: (localVotes[genderKey]?.totalVotes || 0) + voteWeight,
            totalScore: (localVotes[genderKey]?.totalScore || 0) + (selectedStars * voteWeight)
          };
        }

        setLocalVotes(newVotes);

        // Update query cache for persistence across remounts
        // Pass updated votes and isOtherProfile to properly cache the optimistic update
        updateVoteCache(item.id.toString(), selectedStars, newVotes, isOtherProfile);

        // Send vote to backend
        try {
          await castVote({
            pollId: item.id.toString(),
            choice: { rating: selectedStars },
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
          console.error('Failed to submit RateIt vote:', error);
        }
      }
      setIsVoted(true);
      // calculateVotes triggered by effect
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resultGender, selectedStars, checkMajorityAndShowAnimation, getVoteGenderKey, item.id]);

    const memoizedProgressChart = useMemo(
      () => (
        <ProgressChart
          score={score}
          isVoted={isVoted}
          isVoteRequired={isVoteRequired}
        />
      ),
      [score, isVoted]
    );

    return (
      <View>
        <TitleContainer
          rank={rank}
          pollType={PollType.RateIt}
          title={item.title}
          openPollSettings={() =>
            openPollSettings(posthog, openBottomSheet, item, isVoted)
          }
        />
        <MediaContainer
          isVoted={isVoted}
          medias={item.medias}
          selectedStars={selectedStars}
          setSelectedStars={setSelectedStars}
          overlayOpacity={overlayOpacity}
          pollId={item.id}
        />
        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}
        {isVoteRequired || item.votedChoice ? (
          <Stars
            isVoted={isVoted}
            handlePress={handlePress}
            selectedStars={selectedStars}
            votedChoice={item.votedChoice}
          />
        ) : null}

        <View style={styles.belowStars}>
          {!isVoted ? (
            <GenericButton
              disabled={!selectedStars}
              isVoted={isVoted}
              handlePress={handleVote}
              containerStyle={styles.voteContainer}
              textStyle={styles.voteText}
              hasArrow
              text={t("vote")}
            />
          ) : (
            <View
              style={styles.actionsContainer}
            >
              <TouchableOpacity
                activeOpacity={1}
                style={styles.iconButton}
                onPress={() => openResults(posthog, openBottomSheet, { ...item, votes: localVotes }, isVoted)}
              >
                <ResponsesIcon width={20} height={20} color={text} />
                <Text style={[styles.voteNumber, { color: text }]}>
                  {voteNumberRateIt({ ...item, votes: localVotes }, resultGender)}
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
              {item.goProfileAllowed && (
                <TouchableOpacity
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
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={styles.scoreContainer}>
            <Text style={[styles.scoreText, { color: text }]}>
              {t("score")}
            </Text>
            {memoizedProgressChart}
          </View>
        </View>
      </View>
    );
  },
  // Optimized memo comparison
  (prevProps, nextProps) => {
    return (
      prevProps.item.id === nextProps.item.id &&
      prevProps.item.hasVoted === nextProps.item.hasVoted &&
      prevProps.item.votedChoice === nextProps.item.votedChoice &&
      prevProps.isVoteRequired === nextProps.isVoteRequired &&
      prevProps.colors === nextProps.colors &&
      prevProps.isHomeFeed === nextProps.isHomeFeed &&
      prevProps.isOtherProfile === nextProps.isOtherProfile &&
      prevProps.rank === nextProps.rank &&
      JSON.stringify(prevProps.resultGender) === JSON.stringify(nextProps.resultGender)
    );
  }
);

export default RateIt;
