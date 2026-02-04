// Re-export from split contexts for backwards compatibility
// This file maintains the old API while delegating to new focused contexts

import React, { useMemo } from "react";
import { useVoteContext, useVoteActions, useVoteCount } from "./VoteContext";
import { useFlatListRef } from "./FlatListRefContext";
import { useProfileContext } from "./ProfileContext";

// Backwards-compatible hook - DEPRECATED, use specific hooks instead
export const useAppContext = () => {
  const flatListRef = useFlatListRef();
  const { voteCount, incrementVoteCount, decrementVoteCount, setVoteCount } = useVoteContext();
  const { profileViewMode, setProfileViewMode, resetProfileToGrid } = useProfileContext();

  // Combine all values - this will still cause re-renders on any change
  // Consumers should migrate to specific hooks for better performance
  return useMemo(() => ({
    flatListRef,
    voteCount,
    incrementVoteCount,
    decrementVoteCount,
    setVoteCount,
    profileViewMode,
    setProfileViewMode,
    resetProfileToGrid,
  }), [
    flatListRef,
    voteCount,
    incrementVoteCount,
    decrementVoteCount,
    setVoteCount,
    profileViewMode,
    setProfileViewMode,
    resetProfileToGrid,
  ]);
};

// Re-export new hooks for direct usage
export { useVoteContext, useVoteActions, useVoteCount } from "./VoteContext";
export { useFlatListRef } from "./FlatListRefContext";
export { useProfileContext } from "./ProfileContext";
