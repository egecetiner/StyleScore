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
    isTabActive = true, // Default true for non-tab contexts (main Polls screen)
    colors,
    isHomeFeed,
    isOtherProfile,
  }: PollItemProps) => {
    // Use useMemo to avoid recalculating isVisible on every render
    // isVisible requires BOTH:
    // 1. Item is in viewable items list
    // 2. Tab is active (for TabView contexts)
    const isVisible = useMemo(
      () => (visibleItemIds?.includes(item.id) ?? false) && isTabActive,
      [visibleItemIds, item.id, isTabActive]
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
            colors={colors}
            isHomeFeed={isHomeFeed}
            isOtherProfile={isOtherProfile}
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
            colors={colors}
            isHomeFeed={isHomeFeed}
            isOtherProfile={isOtherProfile}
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
            colors={colors}
            isHomeFeed={isHomeFeed}
            isOtherProfile={isOtherProfile}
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
            colors={colors}
            isHomeFeed={isHomeFeed}
            isOtherProfile={isOtherProfile}
          />
        );
      default:
        return null;
    }
  };

// OPTIMIZED: Only re-render if THIS specific item's visibility changed
// Visibility depends on: item in viewable list AND tab is active
function areEqual(prevProps: any, nextProps: any) {
  const wasVisible = (prevProps.visibleItemIds?.includes(prevProps.item.id) ?? false) && (prevProps.isTabActive ?? true);
  const isVisibleNow = (nextProps.visibleItemIds?.includes(nextProps.item.id) ?? false) && (nextProps.isTabActive ?? true);

  // resultGender is an array, needs JSON comparison
  const sameResultGender = JSON.stringify(prevProps.resultGender) === JSON.stringify(nextProps.resultGender);

  return (
    prevProps.item === nextProps.item &&
    wasVisible === isVisibleNow &&
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.rank === nextProps.rank &&
    prevProps.colors === nextProps.colors &&
    prevProps.isHomeFeed === nextProps.isHomeFeed &&
    prevProps.isOtherProfile === nextProps.isOtherProfile &&
    sameResultGender
  );
}

export default memo(PollItem, areEqual);
