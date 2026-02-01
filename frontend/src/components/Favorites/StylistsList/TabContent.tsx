import { View, Text, StyleSheet, Dimensions, ActivityIndicator } from "react-native";
import { useMemo, useEffect, useState } from "react";
import { ScrollView } from "react-native-gesture-handler";
import { useThemeColor } from "@/hooks/useThemeColor";
import ListComponent from "./ListComponent";
import { useStylistLeaderboard } from "@/api/queries";
import type { LeaderboardPeriod, LeaderboardEntry } from "@/api/client";
import { useTranslation } from "react-i18next";

const PERIOD_MAP: Record<string, LeaderboardPeriod> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
};

const TabContent = ({ type }: { type: "daily" | "weekly" | "monthly" }) => {
  const textColor = useThemeColor("text");
  const viewBackground = useThemeColor("progressBarBackground");
  const background = useThemeColor("background");
  const buttonText = useThemeColor("text");
  const buttonBackground = useThemeColor("rateColor");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const { t } = useTranslation();

  const colors = {
    background,
    buttonText,
    buttonBackground,
    buttonDisabledText,
    textColor,
  };

  const period = PERIOD_MAP[type];
  const { data, isLoading, error } = useStylistLeaderboard(period);

  // Countdown state
  const [remainingTime, setRemainingTime] = useState({
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  // Update countdown timer
  useEffect(() => {
    if (data?.remainingTime) {
      setRemainingTime({
        hours: data.remainingTime.hours,
        minutes: data.remainingTime.minutes,
        seconds: data.remainingTime.seconds,
      });
    }
  }, [data?.remainingTime]);

  // Local countdown every second
  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingTime((prev) => {
        let { hours, minutes, seconds } = prev;

        if (seconds > 0) {
          seconds -= 1;
        } else if (minutes > 0) {
          minutes -= 1;
          seconds = 59;
        } else if (hours > 0) {
          hours -= 1;
          minutes = 59;
          seconds = 59;
        }

        return { hours, minutes, seconds };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Format remaining time string
  const formatTimeRemaining = () => {
    const { hours, minutes, seconds } = remainingTime;

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return `${days}${t("common.dayShort")} ${remainingHours}${t("common.hourShort")}`;
    }

    if (hours > 0) {
      return `${hours}${t("common.hourShort")} ${minutes}${t("common.minuteShort")}`;
    }

    return `${minutes}${t("common.minuteShort")} ${seconds}${t("common.secondShort")}`;
  };

  // Calculate width based on score
  const stylists = useMemo(() => {
    if (!data?.data || data.data.length === 0) return [];

    const MIN_WIDTH = 240;
    const MAX_WIDTH = Dimensions.get("window").width - 48;
    const maxScore = data.data[0].score;

    const getBoxWidth = (score: number, maxPoint: number) => {
      if (maxPoint === 0) return MIN_WIDTH;
      return MIN_WIDTH + (score / maxPoint) * (MAX_WIDTH - MIN_WIDTH);
    };

    return data.data.map((stylist: LeaderboardEntry) => ({
      ...stylist,
      name: stylist.username,
      point: stylist.score,
      width: getBoxWidth(stylist.score, maxScore),
      color: stylist.rank <= 3
        ? stylist.rank === 1
          ? "rgba(237,190,26,0.6)"
          : stylist.rank === 2
            ? "rgba(184,184,184,0.6)"
            : "rgba(230,138,0,0.6)"
        : undefined,
    }));
  }, [data?.data]);

  // User's rank (if not in top 10)
  const userRank = useMemo(() => {
    if (!data?.userRank) return null;

    // Check if user is already in the leaderboard
    const isInLeaderboard = stylists.some(s => s.id === data.userRank?.id);
    if (isInLeaderboard) return null;

    const MIN_WIDTH = 240;
    const MAX_WIDTH = Dimensions.get("window").width - 48;
    const maxScore = stylists.length > 0 ? stylists[0].score : data.userRank.score;

    const getBoxWidth = (score: number, maxPoint: number) => {
      if (maxPoint === 0) return MIN_WIDTH;
      return MIN_WIDTH + (score / maxPoint) * (MAX_WIDTH - MIN_WIDTH);
    };

    return {
      ...data.userRank,
      name: data.userRank.username,
      point: data.userRank.score,
      rank: data.userRank.rank,
      width: getBoxWidth(data.userRank.score, maxScore),
      isCurrentUser: true,
    };
  }, [data?.userRank, stylists]);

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
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.timer}>
        <Text style={[styles.timerText, { color: textColor }]}>
          {t("leaderboard.remainingTime")}: {formatTimeRemaining()}
        </Text>
      </View>

      <View
        style={[
          styles.stylistList,
          { backgroundColor: viewBackground },
        ]}
      >
        {stylists.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
              {t("common.noData")}
            </Text>
          </View>
        ) : (
          <>
            {stylists.map((stylist: any, i: number) => (
              <ListComponent
                stylist={stylist}
                i={i}
                key={stylist.id}
                colors={colors}
                isCurrentUser={stylist.id === data?.userRank?.id}
              />
            ))}

            {/* User's rank if not in top 10 */}
            {userRank && (
              <>
                <View style={styles.separator}>
                  <Text style={[styles.separatorText, { color: textColor }]}>...</Text>
                </View>
                <ListComponent
                  stylist={userRank}
                  i={userRank.rank - 1}
                  key="user-rank"
                  colors={colors}
                  isCurrentUser={true}
                />
              </>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default TabContent;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 24,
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
  stylistList: {
    flexGrow: 1,
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 16,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    marginLeft: 24,
    alignItems: "flex-end",
    paddingLeft: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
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
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
  },
  separator: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 8,
  },
  separatorText: {
    fontSize: 20,
    fontFamily: "sen-bold",
    opacity: 0.3,
  },
});

