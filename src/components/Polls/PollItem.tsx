import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC } from "react";
import HotOrNot from "../HotOrNot";
import BestPiece from "../BestPiece";
import RateIt from "../RateIt";
import Competition from "../Competition";
import FavRateIt from "../RateIt/FavRateIt";
import FavCompetition from "../Competition/FavCompetition";
import { usePathname } from "expo-router";

const PollItem: FC<PollItemProps> = ({
  item,
  visibleItemIds,
  isVoteRequired,
  pathname,
  openBottomSheet,
  resultGender
}) => {
  const actualPathName = usePathname();
  const isVisible =
    visibleItemIds?.includes(item.id) && pathname === actualPathName;

  switch (item.pollType) {
    case PollType.HotOrNot:
      return (
        <HotOrNot
          item={item as HotOrNotPoll}
          isVisible={isVisible}
          isVoteRequired={isVoteRequired}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      );
    case PollType.BestPiece:
      return (
        <BestPiece
          item={item as BestPiecePoll}
          isVisible={isVisible}
          isVoteRequired={isVoteRequired}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      );
    case PollType.RateIt:
      return isVoteRequired ? (
        <RateIt
          item={item as RateItPoll}
          isVisible={isVisible}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      ) : (
        <FavRateIt
          item={item}
          isVisible={isVisible}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      );
    case PollType.Competition:
      return isVoteRequired ? (
        <Competition
          item={item as CompetitionPoll}
          isVisible={isVisible}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      ) : (
        <FavCompetition
          item={item}
          isVisible={isVisible}
          openBottomSheet={openBottomSheet}
          resultGender={resultGender}
        />
      );
    default:
      return null;
  }
};

export default PollItem;
