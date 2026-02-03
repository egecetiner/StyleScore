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

// PollItem no longer manages visibility - VideoPlayerRegistry handles video control directly
// This eliminates all visibility-related re-renders
const PollItem: FC<PollItemProps> =
  ({
    item,
    visibleItemIds, // Legacy prop, ignored - registry controls video visibility
    isVoteRequired,
    openBottomSheet,
    resultGender,
    rank,
    isTabActive = true,
    colors,
    isHomeFeed,
    isOtherProfile,
  }: PollItemProps) => {
    // Registry-based visibility: videos register themselves and registry controls play/pause
    // No visibility prop needed - isVisible is always true for mounting decision
    // We keep components mounted even when tab is inactive to allow resuming playback
    const isVisible = true;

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

// Ultra-optimized comparator - no visibility checks needed
// Registry controls videos directly, PollItem only re-renders on actual prop changes
function areEqual(prevProps: PollItemProps, nextProps: PollItemProps) {
  const sameResultGender = JSON.stringify(prevProps.resultGender) === JSON.stringify(nextProps.resultGender);

  return (
    prevProps.item === nextProps.item &&
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.rank === nextProps.rank &&
    prevProps.colors === nextProps.colors &&
    prevProps.isHomeFeed === nextProps.isHomeFeed &&
    prevProps.isOtherProfile === nextProps.isOtherProfile &&
    prevProps.isTabActive === nextProps.isTabActive &&
    sameResultGender
  );
}

export default memo(PollItem, areEqual);
