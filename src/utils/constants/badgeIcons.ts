// Daily
import ChampDailyFirst from "@/assets/icons/champ-daily-first.svg";
import ChampDailySecond from "@/assets/icons/champ-daily-second.svg";
import ChampDailyThird from "@/assets/icons/champ-daily-third.svg";
import StylistDailyFirst from "@/assets/icons/stylist-daily-first.svg";
import StylistDailySecond from "@/assets/icons/stylist-daily-second.svg";
import StylistDailyThird from "@/assets/icons/stylist-daily-third.svg";
import StyleDailyFirst from "@/assets/icons/style-daily-first.svg";
import StyleDailySecond from "@/assets/icons/style-daily-second.svg";
import StyleDailyThird from "@/assets/icons/style-daily-third.svg";

// Weekly
import ChampWeeklyFirst from "@/assets/icons/champ-weekly-first.svg";
import ChampWeeklySecond from "@/assets/icons/champ-weekly-second.svg";
import ChampWeeklyThird from "@/assets/icons/champ-weekly-third.svg";
import StylistWeeklyFirst from "@/assets/icons/stylist-weekly-first.svg";
import StylistWeeklySecond from "@/assets/icons/stylist-weekly-second.svg";
import StylistWeeklyThird from "@/assets/icons/stylist-weekly-third.svg";
import StyleWeeklyFirst from "@/assets/icons/style-weekly-first.svg";
import StyleWeeklySecond from "@/assets/icons/style-weekly-second.svg";
import StyleWeeklyThird from "@/assets/icons/style-weekly-third.svg";

// Monthly
import ChampMonthlyFirst from "@/assets/icons/champ-monthly-first.svg";
import ChampMonthlySecond from "@/assets/icons/champ-monthly-second.svg";
import ChampMonthlyThird from "@/assets/icons/champ-monthly-third.svg";
import StylistMonthlyFirst from "@/assets/icons/stylist-monthly-first.svg";
import StylistMonthlySecond from "@/assets/icons/stylist-monthly-second.svg";
import StylistMonthlyThird from "@/assets/icons/stylist-monthly-third.svg";
import StyleMonthlyFirst from "@/assets/icons/style-monthly-first.svg";
import StyleMonthlySecond from "@/assets/icons/style-monthly-second.svg";
import StyleMonthlyThird from "@/assets/icons/style-monthly-third.svg";

export const BADGE_ICONS = {
  "Champion-Daily-1": ChampDailyFirst,
  "Champion-Daily-2": ChampDailySecond,
  "Champion-Daily-3": ChampDailyThird,

  "Champion-Weekly-1": ChampWeeklyFirst,
  "Champion-Weekly-2": ChampWeeklySecond,
  "Champion-Weekly-3": ChampWeeklyThird,

  "Champion-Monthly-1": ChampMonthlyFirst,
  "Champion-Monthly-2": ChampMonthlySecond,
  "Champion-Monthly-3": ChampMonthlyThird,

  "Stylist-Daily-1": StylistDailyFirst,
  "Stylist-Daily-2": StylistDailySecond,
  "Stylist-Daily-3": StylistDailyThird,

  "Stylist-Weekly-1": StylistWeeklyFirst,
  "Stylist-Weekly-2": StylistWeeklySecond,
  "Stylist-Weekly-3": StylistWeeklyThird,

  "Stylist-Monthly-1": StylistMonthlyFirst,
  "Stylist-Monthly-2": StylistMonthlySecond,
  "Stylist-Monthly-3": StylistMonthlyThird,

  "Style-Daily-1": StyleDailyFirst,
  "Style-Daily-2": StyleDailySecond,
  "Style-Daily-3": StyleDailyThird,

  "Style-Weekly-1": StyleWeeklyFirst,
  "Style-Weekly-2": StyleWeeklySecond,
  "Style-Weekly-3": StyleWeeklyThird,

  "Style-Monthly-1": StyleMonthlyFirst,
  "Style-Monthly-2": StyleMonthlySecond,
  "Style-Monthly-3": StyleMonthlyThird,
} as const;

export type BadgeIconKey = keyof typeof BADGE_ICONS;
