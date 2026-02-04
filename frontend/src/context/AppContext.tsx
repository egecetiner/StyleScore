// Re-export from split contexts for backwards compatibility
// This file maintains the old API while delegating to new focused contexts

import React, { ReactNode, useMemo } from "react";
import { VoteProvider, useVoteContext } from "./VoteContext";
import { FlatListRefProvider, useFlatListRef } from "./FlatListRefContext";
import { ProfileProvider, useProfileContext } from "./ProfileContext";

// Combined provider that wraps all three contexts
export const AppProvider = ({ children }: { children: ReactNode }) => {
  return (
    <FlatListRefProvider>
      <VoteProvider>
        <ProfileProvider>
          {children}
        </ProfileProvider>
      </VoteProvider>
    </FlatListRefProvider>
  );
};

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
export { useVoteContext } from "./VoteContext";
export { useFlatListRef } from "./FlatListRefContext";
export { useProfileContext } from "./ProfileContext";

AppProvider.displayName = "AppProvider";