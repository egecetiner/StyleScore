import { useTranslation } from "react-i18next";
import { Genders, PollType } from "../types";
import { useMemo } from "react";
import Man from "@/assets/icons/man.svg";
import Woman from "@/assets/icons/woman.svg";
import Nonbinary from "@/assets/icons/nonbinary.svg";
import Others from "@/assets/icons/lgbt.svg";

export const pollTypes = [
  PollType.HotOrNot,
  PollType.BestPiece,
  PollType.RateIt,
  PollType.Competition,
];

export const genderTypes = [
  Genders.Men,
  Genders.Women,
  Genders.Nonbinary,
  Genders.Others,
];

export const usePollTitles = () => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [PollType.HotOrNot]: t("hotOrNot"),
      [PollType.BestPiece]: t("bestPiece"),
      [PollType.RateIt]: t("rateIt"),
      [PollType.Competition]: t("competition"),
    }),
    [t]
  );
};

export const useGenderLabels = () => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [Genders.Men]: t("men"),
      [Genders.Women]: t("women"),
      [Genders.Nonbinary]: t("nonbinarys"),
      [Genders.Others]: t("others"),
    }),
    [t]
  );
};

export const useGenderSingularLabels = () => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [Genders.Men]: t("man"),
      [Genders.Women]: t("woman"),
      [Genders.Nonbinary]: t("nonbinary"),
      [Genders.Others]: t("other"),
    }),
    [t]
  );
};

export const genderIcons = {
  [Genders.Men]: Man,
  [Genders.Women]: Woman,
  [Genders.Nonbinary]: Nonbinary,
  [Genders.Others]: Others,
};

export const reportItems = [
  { label: "Sexual Content", value: "sexual-content" },
  { label: "Offensive Language", value: "offensive-language" },
  {
    label: "Hate Speech or Discrimination",
    value: "hate-speech-discrimination",
  },
  { label: "Terrorist Content", value: "terrorist-content" },
  { label: "Out of Context", value: "out-of-context" },
  { label: "Violence or Harmful Content", value: "violence-harmful-content" },
  { label: "Scam or Misleading Information", value: "scam-misleading-info" },
  { label: "Spam or Fake Content", value: "spam-fake-content" },
];
