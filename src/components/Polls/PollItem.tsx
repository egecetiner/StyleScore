import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC, memo, useMemo } from "react";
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
    // Use useMemo to avoid recalculating isVisible on every render
    const isVisible = useMemo(
      () => visibleItemIds?.includes(item.id) ?? false,
      [visibleItemIds, item.id]
    );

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
  };

// OPTIMIZED: Only re-render if THIS specific item's visibility changed
// Instead of comparing entire visibleItemIds array (expensive with JSON.stringify),
// we only check if this item's visibility status changed
function areEqual(prevProps: PollItemProps, nextProps: PollItemProps) {
  // Check if THIS item was visible before and after
  const wasVisible = prevProps.visibleItemIds?.includes(prevProps.item.id) ?? false;
  const isVisibleNow = nextProps.visibleItemIds?.includes(nextProps.item.id) ?? false;

  return (
    prevProps.item === nextProps.item &&
    wasVisible === isVisibleNow && // Only this item's visibility matters
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.rank === nextProps.rank
  );
}

export default memo(PollItem, areEqual);
