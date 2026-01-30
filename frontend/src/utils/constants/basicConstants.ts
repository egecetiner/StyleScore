import { useTranslation } from "react-i18next";
import { Genders, PollType } from "../types";
import { useMemo } from "react";
import Man from "@/assets/icons/man.svg";
import Woman from "@/assets/icons/woman.svg";
import Nonbinary from "@/assets/icons/nonbinary.svg";
import Others from "@/assets/icons/lgbt.svg";


// Blurhash placeholder for better UX
export const BLURHASH = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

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

export const useReportItems = () => {
  const { t } = useTranslation();

  return useMemo(
    () => [
      { label: t("sexualContent"), value: "sexual-content" },
      { label: t("offensiveLanguage"), value: "offensive-language" },
      {
        label: t("hateSpeech"),
        value: "hate-speech-discrimination",
      },
      { label: t("terroristContent"), value: "terrorist-content" },
      { label: t("outOfContext"), value: "out-of-context" },
      { label: t("violence"), value: "violence-harmful-content" },
      { label: t("scam"), value: "scam-misleading-info" },
      { label: t("spam"), value: "spam-fake-content" },
    ],
    [t]
  );
};
