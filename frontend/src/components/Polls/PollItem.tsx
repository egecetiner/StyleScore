import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC, memo, Suspense, lazy, useMemo } from "react";

// Lazy load each poll type separately for code splitting
const HotOrNot = lazy(() => import("../HotOrNot"));
const BestPiece = lazy(() => import("../BestPiece"));
const RateIt = lazy(() => import("../RateIt"));
const Competition = lazy(() => import("../Competition"));
import { SkeletonItem } from "./PollsSkeleton";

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

  // Memoize fallback with colors
  const fallback = useMemo(() => (
    <SkeletonItem bgColor={colors?.borderColor || '#E5E5E5'} />
  ), [colors?.borderColor]);

  // Render poll component based on type with lazy loading
  switch (item.pollType) {
    case PollType.HotOrNot:
      return (
        <Suspense fallback={fallback}>
          <HotOrNot item={item as HotOrNotPoll} {...commonProps} />
        </Suspense>
      );
    case PollType.BestPiece:
      return (
        <Suspense fallback={fallback}>
          <BestPiece item={item as BestPiecePoll} {...commonProps} />
        </Suspense>
      );
    case PollType.RateIt:
      return (
        <Suspense fallback={fallback}>
          <RateIt item={item as RateItPoll} {...commonProps} rank={rank} />
        </Suspense>
      );
    case PollType.Competition:
      return (
        <Suspense fallback={fallback}>
          <Competition item={item as CompetitionPoll} {...commonProps} />
        </Suspense>
      );
    default:
      return null;
  }
};

// Ultra-optimized comparator - compares only what matters
function areEqual(prevProps: PollItemProps, nextProps: PollItemProps) {
  // Fast path: reference equality
  if (prevProps === nextProps) return true;

  // Compare item by id and vote state for stability
  const sameItem = prevProps.item.id === nextProps.item.id &&
    prevProps.item.hasVoted === nextProps.item.hasVoted &&
    prevProps.item.votedChoice === nextProps.item.votedChoice;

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
