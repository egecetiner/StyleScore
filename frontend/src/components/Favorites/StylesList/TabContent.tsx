import { View, Text, StyleSheet, ViewToken, Dimensions, ActivityIndicator } from "react-native";
import { AnimatedFlashList } from "@shopify/flash-list";
import { useThemeColor } from "@/hooks/useThemeColor";
import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";

import { BottomSheetType, Poll, PollType, RateItPoll } from "@/utils/types";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { usePathname } from "expo-router";
import { genderTypes } from "@/utils/constants/basicConstants";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";
import { useTranslation } from "react-i18next";
import { useBestStylesLeaderboard } from "@/api/queries";
import type { LeaderboardPeriod, BestStyleEntry } from "@/api/client";
import { formatTimeRemaining } from "@/utils/formatTimeRemaining";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const PERIOD_MAP: Record<string, LeaderboardPeriod> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
};

// Transform BestStyleEntry to RateItPoll format for PollItem
// Since leaderboard data only has total counts (no gender breakdown),
// we distribute the total votes equally to each gender so voteNumberRateIt calculates correctly
const transformToPoll = (entry: BestStyleEntry): RateItPoll => {
  const totalVotes = entry.voteCount || 0;
  const totalScore = (entry.ratingAverage || 0) * totalVotes;
  // Divide by 4 so when voteNumberRateIt sums all genders, we get the correct total
  const perGenderVotes = totalVotes / 4;
  const perGenderScore = totalScore / 4;

  return {
    id: entry.id,
    pollType: PollType.RateIt,
    title: entry.title || "",
    commentsAllowed: entry.commentsAllowed ?? true,
    goProfileAllowed: entry.goProfileAllowed ?? true,
    createdAt: new Date().toISOString(),
    comments: [],
    commentCount: entry.commentCount || 0,
    creatorId: entry.creatorId,
    hasVoted: true,
    // votedChoice: undefined, // Intentionally undefined to hide Stars component in RateIt
    creator: entry.creator,
    medias: entry.media.map((m) => ({
      uri: m.url,
      type: m.type.toLowerCase() as "image" | "video",
      goProfileAllowed: true,
    })),
    votes: {
      all: { totalVotes, totalScore },
      // Distribute equally so voteNumberRateIt (which sums by gender) shows correct total
      men: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      women: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      nonbinary: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      others: { totalVotes: perGenderVotes, totalScore: perGenderScore },
    },
  };
};

const TabContent = ({ type, isActive }: { type: "daily" | "weekly" | "monthly"; isActive: boolean }) => {
  const pathname = usePathname();
  const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();

  const period = PERIOD_MAP[type];
  const { data, isLoading, error } = useBestStylesLeaderboard(period);

  const colors = React.useMemo(() => ({
    borderColor,
    text: textColor
  }), [borderColor, textColor]);

  // Remaining time from API (display once, no live countdown)
  const remainingTime = useMemo(() => {
    if (!data?.remainingTime) return { hours: 0, minutes: 0, seconds: 0 };
    return {
      hours: data.remainingTime.hours,
      minutes: data.remainingTime.minutes,
      seconds: data.remainingTime.seconds,
    };
  }, [data?.remainingTime]);

  // Transform API data to Poll format
  const pollData = useMemo(() => {
    if (!data?.data) return [];
    return data.data.map(transformToPoll);
  }, [data?.data]);

  const [visibleItemIds, setVisibleItemIds] = useState<string[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 100,
  }).current;

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      setVisibleItemIds(viewableItems.map((item) => item.item.id));
    },
    []
  );

  const openBottomSheet = useCallback((
    pollItem: Poll,
    type: BottomSheetType,
    isVoted: boolean
  ) => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { type };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setBottomSheetPollItem(pollItem);
    setBottomSheetPollItemIsVoted(isVoted);
    setBottomSheetType(type);

    bottomSheetModalRef.current?.present();
  }, []);

  const renderPollItem = useCallback(
    ({ item, index }: { item: Poll, index: number }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item as any}
          isVoteRequired={false}
          openBottomSheet={openBottomSheet}
          resultGender={genderTypes}
          rank={index + 1}
          isTabActive={isActive}
          colors={colors}
        />
      );
    },
    [visibleItemIds, openBottomSheet, isActive, colors]
  );

  const onSheetDismiss = () => {
    if (pendingOpenRef.current) {
      const nextType = pendingOpenRef.current.type;
      pendingOpenRef.current = null;

      setBottomSheetType(nextType);
      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetType("");
    setBottomSheetPollItem(undefined);
  };

  const handleDismiss = () => {
    bottomSheetModalRef.current?.dismiss();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={textColor} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor }]}>
        <Text style={[styles.errorText, { color: textColor }]}>
          {t("common.errorLoading")}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>

      <AnimatedFlashList
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={pollData}
        ListHeaderComponent={<View style={styles.timer}>
          <Text style={[styles.timerText, { color: textColor }]}>
            {t("leaderboard.remainingTime")}: {formatTimeRemaining(remainingTime, t)}
          </Text>
        </View>}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: textColor, textAlign: 'center' }]}>
              {t("leaderboard.minimumVotesNotReached")}
            </Text>
          </View>
        }
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        // @ts-ignore
        estimatedItemSize={400}
        drawDistance={400}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
      />

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        onDismiss={onSheetDismiss}
      >
        <PollsBottomSheetContent
          bottomSheetType={bottomSheetType}
          bottomSheetPollItem={bottomSheetPollItem}
          bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
          handleDismiss={handleDismiss}
          pathname={pathname}
        />
      </CustomBottomSheet>
    </View>
  );
};

export default TabContent;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  timer: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  timerText: {
    opacity: 0.3,
    fontSize: 10,
    fontFamily: "sen-regular",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    height: SCREEN_HEIGHT * 0.6,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
    paddingHorizontal: 40,
  },
});
