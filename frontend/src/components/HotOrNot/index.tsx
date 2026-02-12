import { useState, useEffect, useMemo, useCallback, memo, useRef } from "react";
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
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useVoteActions } from "@/context/AppContext";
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

import TitleContainer from "@/components/TitleContainer";
import MediaContainer from "@/components/MediaContainer";
import PollChoice from "./PollChoice";

const { width } = Dimensions.get("window");
const COMPONENT_WIDTH = width - 32;

const HotOrNot = memo(
  ({
    item,
    isVoteRequired,
    openBottomSheet,
    resultGender,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: HotOrNotProps) => {
    const { borderColor, text } = colors;

    // Use computed initial value to avoid extra re-render from sync useEffect
    const initialIsVoted = !!item.hasVoted &&
      (item.votedChoice === 'HOT' || item.votedChoice === 'NOT' ||
        item.votedChoice === HotOrNotEnums.HOT || item.votedChoice === HotOrNotEnums.NOT);

    const [isVoted, setIsVoted] = useState(initialIsVoted);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const [pointsEarned, setPointsEarned] = useState(0);
    const { incrementVoteCount, decrementVoteCount, getVoteCount } = useVoteActions();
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
      positions: [COMPONENT_WIDTH, COMPONENT_WIDTH],
    });


    // Stable position anims - use ref to prevent recreation
    const positionAnimsRef = useRef([
      new Animated.Value(COMPONENT_WIDTH),
      new Animated.Value(COMPONENT_WIDTH),
    ]);
    const positionAnims = positionAnimsRef.current;

    // Track item ID to detect recycling
    const prevItemIdRef = useRef(item.id);

    useEffect(() => {
      setLocalVotes(item.votes);
    }, [item.votes]);

    // Reset state when item.id changes (FlashList recycling fix)
    useEffect(() => {
      if (prevItemIdRef.current !== item.id) {
        prevItemIdRef.current = item.id;

        const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
        const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

        setIsVoted(!!item.hasVoted && (isHot || isNot));
        setVotedChoiceState(item.votedChoice as HotOrNotEnums | undefined);
        setShowPointsAnimation(false);
        setPointsEarned(0);

        // Reset position anims
        positionAnims[0].setValue(COMPONENT_WIDTH);
        positionAnims[1].setValue(COMPONENT_WIDTH);
      }
    }, [item.id, item.hasVoted, item.votedChoice, positionAnims]);

    // Sync votedChoice from item when component remounts with cached data
    useEffect(() => {
      const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
      const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

      if (item.hasVoted && (isHot || isNot) && item.votedChoice !== votedChoice) {
        setVotedChoiceState(item.votedChoice as HotOrNotEnums);
        setIsVoted(true);
      }
    }, [item.hasVoted, item.votedChoice, item.id, votedChoice]);

    const getVoteGenderKey = useCallback((): Genders => {
      const gender = userData?.gender?.toLowerCase();
      if (gender === 'men') return Genders.Men;
      if (gender === 'women') return Genders.Women;
      if (gender === 'nonbinary') return Genders.Nonbinary;
      return Genders.Others;
    }, [userData?.gender]);

    const posthog = usePostHog();
    const updateVoteCache = useUpdateVoteCache();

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
    }, [voteData.positions, positionAnims, isVoteRequired]);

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
            positions: [COMPONENT_WIDTH, COMPONENT_WIDTH],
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
            (vote) => COMPONENT_WIDTH - COMPONENT_WIDTH * vote
          ),
        });
      },
      [localVotes]
    );

    useEffect(() => {
      const isHot = item.votedChoice === 'HOT' || item.votedChoice === HotOrNotEnums.HOT;
      const isNot = item.votedChoice === 'NOT' || item.votedChoice === HotOrNotEnums.NOT;

      if (item.hasVoted && (isHot || isNot)) {
        setIsVoted(true);
        setVotedChoiceState(item.votedChoice as HotOrNotEnums);
        calculateVotes(resultGender);
      } else if (!isVoteRequired) {
        if (!isOtherProfile) {
          setIsVoted(true);
        }
        calculateVotes(resultGender);
      } else if (isVoted) {
        calculateVotes(resultGender);
      }
    }, [item.hasVoted, item.votedChoice, isVoteRequired, resultGender, localVotes, isVoted, isOtherProfile, calculateVotes]);

    const checkMajorityAndShowAnimation = useCallback((votedType: HotOrNotEnums) => {
      const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);
      const genderKey = getVoteGenderKey();

      const getSimulatedVotes = (type: 'hot' | 'not') => {
        let baseCount = resultGender.reduce(
          (sum, genderItem) => sum + (localVotes[type][genderItem] ?? 0),
          0
        );

        if ((votedType === HotOrNotEnums.HOT && type === 'hot') ||
          (votedType === HotOrNotEnums.NOT && type === 'not')) {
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

      if (
        ((votedType === HotOrNotEnums.HOT && isMajorityHot) ||
          (votedType === HotOrNotEnums.NOT && isMajorityNot)) && isHomeFeed && totalGenderVotes >= 10
      ) {
        let points = 2;
        if (getVoteCount() === 10) {
          points *= 2;
        }
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [localVotes, resultGender, getVoteCount, isHomeFeed, isOtherProfile, getVoteGenderKey]);

    const handleCommonEvents = useCallback(() => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted && !isOtherProfile) {
        incrementVoteCount();
      }
      setIsVoted(true);
    }, [isVoted, isOtherProfile, incrementVoteCount]);

    const handleVoteHot = useCallback(async () => {
      setVotedChoiceState(HotOrNotEnums.HOT);

      const genderKey = getVoteGenderKey();
      const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);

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

      updateVoteCache(item.id.toString(), HotOrNotEnums.HOT, newVotes, isOtherProfile);

      try {
        await castVote({
          pollId: item.id.toString(),
          choice: { choice: 'HOT' },
          source: isOtherProfile ? 'other_profile' : (isHomeFeed ? 'home_feed' : undefined),
        });
      } catch (error) {
        const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();
        if (errorMessage.includes('not found') || errorMessage.includes('not active')) {
          showToast(t('pollRemoved'), { variant: 'error' });
          removePollFromFeed(item.id);
          if (!isOtherProfile) {
            decrementVoteCount();
          }
        }
        console.error('Failed to submit HOT vote:', error);
      }
    }, [checkMajorityAndShowAnimation, getVoteGenderKey, item.id, showToast, t, decrementVoteCount, isOtherProfile, localVotes, getVoteCount, posthog, handleCommonEvents, updateVoteCache, isHomeFeed, removePollFromFeed]);

    const handleVoteNot = useCallback(async () => {
      setVotedChoiceState(HotOrNotEnums.NOT);

      const genderKey = getVoteGenderKey();
      const voteWeight = isOtherProfile ? 0 : (getVoteCount() >= 10 ? 2 : 1);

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

      updateVoteCache(item.id.toString(), HotOrNotEnums.NOT, newVotes, isOtherProfile);

      try {
        await castVote({
          pollId: item.id.toString(),
          choice: { choice: 'NOT' },
          source: isOtherProfile ? 'other_profile' : (isHomeFeed ? 'home_feed' : undefined),
        });
      } catch (error) {
        const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();
        if (errorMessage.includes('not found') || errorMessage.includes('not active')) {
          showToast(t('pollRemoved'), { variant: 'error' });
          removePollFromFeed(item.id);
          if (!isOtherProfile) {
            decrementVoteCount();
          }
        }
        console.error('Failed to submit NOT vote:', error);
      }
    }, [checkMajorityAndShowAnimation, getVoteGenderKey, item.id, showToast, t, decrementVoteCount, isOtherProfile, localVotes, getVoteCount, posthog, handleCommonEvents, updateVoteCache, isHomeFeed, removePollFromFeed]);

    // Memoize action buttons handlers
    const openResultsHandler = useCallback(() =>
      openResults(posthog, openBottomSheet, { ...item, votes: localVotes }, isVoted),
      [posthog, openBottomSheet, item, localVotes, isVoted]
    );

    const openCommentHandler = useCallback(() =>
      openComment(posthog, openBottomSheet, item, isVoted),
      [posthog, openBottomSheet, item, isVoted]
    );

    const openProfileHandler = useCallback(() =>
      router.navigate({
        pathname: routerPathnames.otherProfile,
        params: { id: item.creator?.id || item.creatorId }
      }),
      [item.creator?.id, item.creatorId]
    );

    const openPollSettingsHandler = useCallback(() =>
      openPollSettings(posthog, openBottomSheet, item, isVoted),
      [posthog, openBottomSheet, item, isVoted]
    );

    const voteNumber = useMemo(() =>
      voteNumberHotorNot({ ...item, votes: localVotes }, resultGender),
      [item, localVotes, resultGender]
    );

    const truncatedUsername = useMemo(() =>
      truncateName(item.creator?.username || "", 7),
      [item.creator?.username]
    );

    return (
      <View style={[styles.container, { borderColor }]}>
        <TitleContainer
          title={item.title}
          pollType={PollType.HotOrNot}
          openPollSettings={openPollSettingsHandler}
        />

        <MediaContainer medias={item.medias} pollId={item.id} />

        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}

        <PollChoice
          type={HotOrNotEnums.HOT}
          icon={Hot}
          positionAnim={positionAnims[0]}
          percentage={voteData.percentages[0]}
          isVoted={isVoted}
          handleVote={handleVoteHot}
          votedChoice={votedChoice}
        />
        <PollChoice
          type={HotOrNotEnums.NOT}
          icon={Not}
          positionAnim={positionAnims[1]}
          percentage={voteData.percentages[1]}
          isVoted={isVoted}
          handleVote={handleVoteNot}
          votedChoice={votedChoice}
        />

        <View style={styles.actionContainer}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButton}
            onPress={openResultsHandler}
          >
            <ResponsesIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumber}
            </Text>
          </TouchableOpacity>
          {item.commentsAllowed && (
            <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButtonWithMargin}
              onPress={openCommentHandler}
            >
              <CommentIcon width={20} height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {item.commentCount ?? 0}
              </Text>
            </TouchableOpacity>
          )}
          {item.goProfileAllowed && !isOtherProfile && (
            <TouchableOpacity
              activeOpacity={1}
              style={styles.iconButtonWithMargin}
              onPress={openProfileHandler}
            >
              <GoProfileIcon height={20} color={text} />
              <Text style={[styles.voteNumber, { color: text }]}>
                {truncatedUsername}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  },
  // Custom comparison function for memo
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

export default HotOrNot;
