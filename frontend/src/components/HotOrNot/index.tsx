import { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  Animated,
  View,
  Dimensions,
  Platform,
  Text,
  TouchableOpacity,
} from "react-native";
import Hot from "@/assets/icons/hot.svg";
import Not from "@/assets/icons/ice.svg";
import {
  Genders,
  HotOrNotEnums,
  HotOrNotProps,
  PollType,
} from "../../utils/types";
import { styles } from "./HotOrNot.styles";
import TitleContainer from "@/components/TitleContainer";
import PollChoice from "./PollChoice";
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import MediaContainer from "@/components/MediaContainer";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useAppContext } from "@/context/AppContext";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { castVote } from "@/api/client";
import { useUpdateVoteCache } from "@/api/queries";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";

import { voteNumberHotorNot } from "@/utils/scripts/voteNumber";
import CommentIcon from "@/assets/icons/comment.svg";
import GoProfileIcon from "@/assets/icons/go-profile.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import {
  openComment,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { truncateName } from "@/utils/scripts/basicScripts";
import { usePostHog } from "posthog-react-native";

const { width } = Dimensions.get("window");

const HotOrNot = memo(
  ({
    item,
    isVisible,
    isVoteRequired,
    openBottomSheet,
    resultGender,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: HotOrNotProps) => {
    const { borderColor, text } = colors;
    const componentWidth = useMemo(() => width - 32, []);
    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const [pointsEarned, setPointsEarned] = useState(0); // State for dynamic points
    const { incrementVoteCount, decrementVoteCount, voteCount } = useAppContext();
    const [localVotes, setLocalVotes] = useState(item.votes);
    const [votedChoice, setVotedChoiceState] = useState<HotOrNotEnums | undefined>(
      item.votedChoice as HotOrNotEnums | undefined
    );
    const { userData } = useAuthContext();
    const { showToast } = useToast();
    const { removePollFromFeed } = useInvalidateFeed();
    const { t } = useTranslation();
    const [voteData, setVoteData] = useState({
      percentages: ["0", "0"],
      positions: [width - 32, width - 32], // componentWidth initial value
    });

    useEffect(() => {
      setLocalVotes(item.votes);
    }, [item.votes]);

    // Reset state when item.id changes (FlashList recycling fix)
    useEffect(() => {
      // Reset all vote-related state when component is recycled for a different item
      const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
      const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

      setIsVoted(!!item.hasVoted && (isHot || isNot));
      setVotedChoiceState(item.votedChoice as HotOrNotEnums | undefined);
      setShowPointsAnimation(false);
      setPointsEarned(0);
    }, [item.id]);

    // Sync votedChoice from item when component remounts with cached data
    useEffect(() => {
      // Only sync if hasVoted is true AND votedChoice is a valid HotOrNot enum
      const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
      const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

      if (item.hasVoted && (isHot || isNot) && item.votedChoice !== votedChoice) {
        setVotedChoiceState(item.votedChoice as HotOrNotEnums);
        setIsVoted(true);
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

    const positionAnims = useMemo(
      () => [
        new Animated.Value(componentWidth), // hot
        new Animated.Value(componentWidth), // not
      ],
      [componentWidth]
    );

    useEffect(() => {
      if (!isVoteRequired) {
        positionAnims.forEach((anim, index) => {
          anim.setValue(voteData.positions[index]);
        });
        return;
      }
      updatePosition(voteData.positions[0], positionAnims[0]);
      updatePosition(voteData.positions[1], positionAnims[1]);
      return () => {
        positionAnims.forEach(anim => anim.stopAnimation());
      };
    }, [voteData.positions, positionAnims]);

    useEffect(() => {
      // Only set isVoted if hasVoted is true AND votedChoice is a valid HotOrNot enum
      const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
      const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

      if (item.hasVoted && (isHot || isNot)) {
        // Daha önce oy verilmişse
        setIsVoted(true);
        setVotedChoiceState(item.votedChoice as HotOrNotEnums);
        calculateVotes(resultGender);
      } else if (!isVoteRequired) {
        if (!isOtherProfile) {
          setIsVoted(true);
        }
        // Oy zorunlu değilse - sadece sonuçları göster, isVoted değiştirme
        // isVoted true yaparsak oylanmış gibi görünür
        calculateVotes(resultGender);
      } else if (isVoted) {
        // Yeni oy verildi
        calculateVotes(resultGender);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.hasVoted, item.votedChoice, isVoteRequired, resultGender, localVotes, isVoted]);

    const calculateVotes = useCallback(
      (gender: Genders[]) => {
        const totalGenderVotes = gender.reduce(
          (sum, genderItem) =>
            sum +
            (localVotes.hot[genderItem] ?? 0) +
            (localVotes.not[genderItem] ?? 0),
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
            (localVotes.hot[genderItem] ?? 0) / totalGenderVotes,
            (localVotes.not[genderItem] ?? 0) / totalGenderVotes,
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
      [localVotes, componentWidth, resultGender]
    );

    const checkMajorityAndShowAnimation = useCallback((votedType: HotOrNotEnums) => {
      // We need to simulate the state AFTER our vote is added
      // Weight is 0 for other_profile votes (they don't count)
      const voteWeight = isOtherProfile ? 0 : (voteCount >= 10 ? 2 : 1);
      const genderKey = getVoteGenderKey();

      // Helper to sum votes for selected genders, adding current vote if applicable
      const getSimulatedVotes = (type: 'hot' | 'not') => {
        let baseCount = resultGender.reduce(
          (sum, genderItem) => sum + (localVotes[type][genderItem] ?? 0),
          0
        );

        if ((votedType === HotOrNotEnums.HOT && type === 'hot') ||
          (votedType === HotOrNotEnums.NOT && type === 'not')) {
          // Add our vote if we are viewing a filter that includes us
          // Using naive check: if filter includes our gender
          if (resultGender.includes(genderKey) || resultGender.length === 4) {
            return baseCount + voteWeight;
          }
        }
        return baseCount;
      };

      const hotVotes = getSimulatedVotes('hot');
      const notVotes = getSimulatedVotes('not');
      const totalGenderVotes = hotVotes + notVotes;

      if (totalGenderVotes === 0) return;

      const isMajorityHot = hotVotes > notVotes;
      const isMajorityNot = notVotes > hotVotes;

      // Show animation if user voted on the majority choice AND is Home Feed AND total votes >= 10
      if (
        ((votedType === HotOrNotEnums.HOT && isMajorityHot) ||
          (votedType === HotOrNotEnums.NOT && isMajorityNot)) && isHomeFeed && totalGenderVotes >= 10
      ) {
        let points = 2;
        // Double points if user is on their 10th vote
        if (voteCount === 10) {
          points *= 2;
        }
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [localVotes, resultGender, voteCount, isHomeFeed, isOtherProfile, getVoteGenderKey]);



    const handleVoteHot = useCallback(async () => {
      // Store voted choice in local state
      setVotedChoiceState(HotOrNotEnums.HOT);

      // Optimistic update
      const genderKey = getVoteGenderKey();
      const voteWeight = isOtherProfile ? 0 : (voteCount >= 10 ? 2 : 1);

      const newVotes = {
        ...localVotes,
        hot: {
          ...localVotes.hot,
          [genderKey]: (localVotes.hot[genderKey] ?? 0) + voteWeight
        }
      };
      setLocalVotes(newVotes);

      checkMajorityAndShowAnimation(HotOrNotEnums.HOT);
      posthog?.capture("vote_casted", {
        poll_id: item.id,
        poll_type: PollType.HotOrNot,
        value: HotOrNotEnums.HOT,
      });
      handleCommonEvents();

      // Update query cache for persistence across remounts
      // Pass updated votes and isOtherProfile to properly cache the optimistic update
      updateVoteCache(item.id, HotOrNotEnums.HOT, newVotes, isOtherProfile);

      // Send vote to backend
      try {
        await castVote({
          pollId: item.id,
          choice: { choice: 'HOT' },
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
        console.error('Failed to submit HOT vote:', error);
      }
    }, [checkMajorityAndShowAnimation, getVoteGenderKey, item.id, showToast, t, decrementVoteCount, isOtherProfile]);

    const handleVoteNot = useCallback(async () => {
      // Store voted choice in local state
      setVotedChoiceState(HotOrNotEnums.NOT);

      // Optimistic update
      const genderKey = getVoteGenderKey();
      const voteWeight = isOtherProfile ? 0 : (voteCount >= 10 ? 2 : 1);

      const newVotes = {
        ...localVotes,
        not: {
          ...localVotes.not,
          [genderKey]: (localVotes.not[genderKey] ?? 0) + voteWeight
        }
      };
      setLocalVotes(newVotes);

      checkMajorityAndShowAnimation(HotOrNotEnums.NOT);
      posthog?.capture("vote_casted", {
        poll_id: item.id.toString(),
        poll_type: PollType.HotOrNot,
        value: HotOrNotEnums.NOT,
      });
      handleCommonEvents();

      // Update query cache for persistence across remounts
      // Pass updated votes and isOtherProfile to properly cache the optimistic update
      updateVoteCache(item.id.toString(), HotOrNotEnums.NOT, newVotes, isOtherProfile);

      // Send vote to backend
      try {
        await castVote({
          pollId: item.id.toString(),
          choice: { choice: 'NOT' },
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
        console.error('Failed to submit NOT vote:', error);
      }
    }, [checkMajorityAndShowAnimation, getVoteGenderKey, item.id, showToast, t, decrementVoteCount, isOtherProfile]);

    const handleCommonEvents = () => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted && !isOtherProfile) {
        incrementVoteCount();
      }
      setIsVoted(true);
      // calculateVotes will be triggered by localVotes effect
    };

    const memoizedPollChoiceHot = useMemo(
      () => (
        <PollChoice
          type={HotOrNotEnums.HOT}
          icon={Hot}
          positionAnim={positionAnims[0]}
          percentage={voteData.percentages[0]}
          isVoted={isVoted}
          handleVote={handleVoteHot}
          votedChoice={votedChoice}
        />
      ),
      [positionAnims, voteData.percentages, isVoted, handleVoteHot, votedChoice]
    );

    const memoizedPollChoiceNot = useMemo(
      () => (
        <PollChoice
          type={HotOrNotEnums.NOT}
          icon={Not}
          positionAnim={positionAnims[1]}
          percentage={voteData.percentages[1]}
          isVoted={isVoted}
          handleVote={handleVoteNot}
          votedChoice={votedChoice}
        />
      ),
      [positionAnims, voteData.percentages, isVoted, handleVoteNot, votedChoice]
    );

    return (
      <View style={[styles.container, { borderColor }]}>
        <TitleContainer
          title={item.title}
          pollType={PollType.HotOrNot}
          openPollSettings={() =>
            openPollSettings(posthog, openBottomSheet, item, isVoted)
          }
        />
        <MediaContainer isVisible={isVisible} medias={item.medias} pollId={item.id} />
        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}
        {memoizedPollChoiceHot}
        {memoizedPollChoiceNot}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButton}
            onPress={() => openResults(posthog, openBottomSheet, { ...item, votes: localVotes }, isVoted)}
          >
            <ResponsesIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberHotorNot({ ...item, votes: localVotes }, resultGender)}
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
  }
);

export default HotOrNot;
