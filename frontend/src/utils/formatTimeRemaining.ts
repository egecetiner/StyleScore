import { TFunction } from "i18next";

interface RemainingTime {
    hours: number;
    minutes: number;
    seconds: number;
}

/**
 * Format remaining time for leaderboard display
 * Shows days+hours for >24h, hours+minutes for >0h, minutes+seconds otherwise
 */
export const formatTimeRemaining = (
    remainingTime: RemainingTime,
    t: TFunction
): string => {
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
