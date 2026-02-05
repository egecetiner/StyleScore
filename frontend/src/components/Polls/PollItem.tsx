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

// PollItem no longer manages visibility - VideoPlayerRegistry handles video control directly
// This eliminates all visibility-related re-renders
const PollItem: FC<PollItemProps> = ({
  item,
  isVoteRequired,
  openBottomSheet,
  resultGender,
  rank,
  colors,
  isHomeFeed,
  isOtherProfile,
}: PollItemProps) => {

  // Memoize common props
  const commonProps = useMemo(() => ({
    isVoteRequired,
    openBottomSheet,
    resultGender,
    colors,
    isHomeFeed,
    isOtherProfile,
  }), [isVoteRequired, openBottomSheet, resultGender, colors, isHomeFeed, isOtherProfile]);

  // Render poll component based on type with lazy loading
  switch (item.pollType) {
    case PollType.HotOrNot:
      return (
        <HotOrNot item={item as HotOrNotPoll} {...commonProps} />
      );
    case PollType.BestPiece:
      return (
        <BestPiece item={item as BestPiecePoll} {...commonProps} />
      );
    case PollType.RateIt:
      return (
        <RateIt item={item as RateItPoll} {...commonProps} rank={rank} />
      );
    case PollType.Competition:
      return (
        <Competition item={item as CompetitionPoll} {...commonProps} />
      );
    default:
      return null;
  }
};

// Ultra-optimized comparator - compares only what matters
function areEqual(prevProps: PollItemProps, nextProps: PollItemProps) {
  // Fast path: reference equality
  if (prevProps === nextProps) return true;

  // Compare item by id, vote state, and comment count for stability
  const sameItem = prevProps.item.id === nextProps.item.id &&
    prevProps.item.hasVoted === nextProps.item.hasVoted &&
    prevProps.item.votedChoice === nextProps.item.votedChoice &&
    prevProps.item.commentCount === nextProps.item.commentCount;

  if (!sameItem) return false;

  // Compare other props
  return (
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.rank === nextProps.rank &&
    prevProps.colors === nextProps.colors &&
    prevProps.isHomeFeed === nextProps.isHomeFeed &&
    prevProps.isOtherProfile === nextProps.isOtherProfile &&
    prevProps.isTabActive === nextProps.isTabActive &&
    prevProps.resultGender === nextProps.resultGender // Reference equality since it's memoized in parent
  );
}

const MemoizedPollItem = memo(PollItem, areEqual);
MemoizedPollItem.displayName = "PollItem";

export default MemoizedPollItem;
