import { useTranslation } from "react-i18next";
import { Genders, PollType } from "../types";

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
  Genders.PreferNotToSay,
  Genders.Others
];

export const pollTitles = () => {
  const { t } = useTranslation();
  return {
    [PollType.HotOrNot]: t("hotOrNot"),
    [PollType.BestPiece]: t("bestPiece"),
    [PollType.RateIt]: t("rateIt"),
    [PollType.Competition]: t("competition"),
  };
};


export const  genderLabels = () => {
  const { t } = useTranslation();
  return {
    [Genders.All]: t("all"),
    [Genders.Men]: t("men"),
    [Genders.Women]: t("women"),
    [Genders.Nonbinary]: t("nonbinarys"),
    [Genders.PreferNotToSay]: t("preferNotSay"),
    [Genders.Others]: t("others"),
  };
};
