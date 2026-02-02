import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import ListComponent from "./ListComponent";
import { useChampionshipLeaderboard } from "@/api/queries";
import type { LeaderboardPeriod, LeaderboardEntry } from "@/api/client";
import { useTranslation } from "react-i18next";
import { formatTimeRemaining } from "@/utils/formatTimeRemaining";
import { useMemo } from "react";
import BlankProfile from "@/assets/images/blank-profile.webp";

const PERIOD_MAP: Record<string, LeaderboardPeriod> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
};

const TabContent = ({ type }: { type: "daily" | "weekly" | "monthly" }) => {
  const textColor = useThemeColor("text");
  const viewBackground = useThemeColor("progressBarBackground");
  const background = useThemeColor("background");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonText = useThemeColor("text");
  const buttonBackground = useThemeColor("rateColor");
  const { t } = useTranslation();

  const colors = useMemo(() => ({
    background,
    buttonDisabledText,
    buttonText,
    buttonBackground,
    textColor
  }), [background, buttonDisabledText, buttonText, buttonBackground, textColor]);

  const period = PERIOD_MAP[type];
  const { data, isLoading, error } = useChampionshipLeaderboard(period);

  // Remaining time from API
  const remainingTime = useMemo(() => {
    if (!data?.remainingTime) return { hours: 0, minutes: 0, seconds: 0 };
    return {
      hours: data.remainingTime.hours,
      minutes: data.remainingTime.minutes,
      seconds: data.remainingTime.seconds,
    };
  }, [data?.remainingTime]);

  // Current user ID from API response
  const currentUserId = data?.userRank?.id;

  // Transform leaderboard data for ListComponent
  const champions = useMemo(() => {
    if (!data?.data || data.data.length === 0) return [];

    return data.data.map((champion: LeaderboardEntry) => ({
      id: champion.id,
      name: champion.username,
      point: champion.score,
      rank: champion.rank,
      image: champion.avatarUrl ? { uri: champion.avatarUrl } : BlankProfile,
    }));
  }, [data?.data]);

  // Check if current user is in the leaderboard
  const isCurrentUserInList = useMemo(() => {
    if (!currentUserId) return false;
    return champions.some(c => c.id === currentUserId);
  }, [champions, currentUserId]);

  // User's rank (if NOT in top 10) - show even with 0 points
  const userRank = useMemo(() => {
    if (!data?.userRank) return null;
    if (isCurrentUserInList) return null;

    return {
      id: data.userRank.id,
      name: data.userRank.username,
      point: data.userRank.score,
      // If 0 points, rank will be shown as "-" by ListComponent
      rank: data.userRank.score === 0 ? "-" : data.userRank.rank,
      image: data.userRank.avatarUrl ? { uri: data.userRank.avatarUrl } : BlankProfile,
    };
  }, [data?.userRank, isCurrentUserInList]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={textColor} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={[styles.errorText, { color: textColor }]}>
          {t("common.errorLoading")}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.timer}>
        <Text style={[styles.timerText, { color: textColor }]}>
          {t("leaderboard.remainingTime")}: {formatTimeRemaining(remainingTime, t)}
        </Text>
      </View>

      <View style={[styles.contentContainer, { backgroundColor: viewBackground }]}>
        {champions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
              {t("common.noData")}
            </Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {champions.map((item, index) => (
              <ListComponent
                key={item.id}
                item={item}
                index={index}
                colors={colors}
                isCurrentUser={item.id === currentUserId}
              />
            ))}

            {/* User's rank if not in top 10 */}
            {userRank && (
              <>
                <View style={styles.separator}>
                  <Text style={[styles.separatorText, { color: textColor }]}>...</Text>
                </View>
                <ListComponent
                  item={userRank}
                  index={-1}
                  colors={colors}
                  isCurrentUser={true}
                />
              </>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default TabContent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentContainer: {
    flex: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  listContainer: {
    flex: 1,
    gap: 6,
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
    flex: 1,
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
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
  },
  separator: {
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 8
  },
  separatorText: {
    fontSize: 16,
    fontFamily: "sen-bold",
    opacity: 0.3,
  },
});
