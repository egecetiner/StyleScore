import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC, memo } from "react";
import HotOrNot from "../HotOrNot";
import BestPiece from "../BestPiece";
import RateIt from "../RateIt";
import Competition from "../Competition";

const PollItem: FC<PollItemProps> = 
  ({
    item,
    visibleItemIds,
    isVoteRequired,
    openBottomSheet,
    resultGender,
    rank,
  }) => {
    const isVisible = visibleItemIds?.includes(item.id)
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
        return (
          <RateIt
            item={item as RateItPoll}
            isVisible={isVisible}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
            isVoteRequired={isVoteRequired}
            rank={rank}
          />
        );
      case PollType.Competition:
        return (
          <Competition
            item={item as CompetitionPoll}
            isVisible={isVisible}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
            isVoteRequired={isVoteRequired}
          />
        );
      default:
        return null;
    }
  }

function areEqual(prevProps: PollItemProps, nextProps: PollItemProps) {
  return (
    prevProps.item === nextProps.item &&
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.openBottomSheet === nextProps.openBottomSheet &&
    prevProps.resultGender === nextProps.resultGender &&
    JSON.stringify(prevProps.visibleItemIds) === JSON.stringify(nextProps.visibleItemIds)
  );
}

export default memo(PollItem, areEqual);
