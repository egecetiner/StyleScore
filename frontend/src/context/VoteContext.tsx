import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo, useEffect, useRef } from "react";
import { useAuthContext } from "./AuthContext";

// ============================================================================
// SPLIT CONTEXT PATTERN
// - VoteActionsContext: stable functions (increment/decrement/getVoteCount)
//   → Poll components use this → NO re-renders when voteCount changes
// - VoteCountContext: reactive count value
//   → Only ProgressBar components use this → intentional UI updates
// ============================================================================

interface VoteActionsType {
    incrementVoteCount: () => void;
    decrementVoteCount: () => void;
    setVoteCount: (count: number) => void;
    getVoteCount: () => number; // Synchronous access without subscription
}

// Context for actions (stable, never triggers re-renders in consumers)
const VoteActionsContext = createContext<VoteActionsType | undefined>(undefined);

// Context for reactive count (only ProgressBar should subscribe)
const VoteCountContext = createContext<number>(0);

export const VoteProvider = ({ children }: { children: ReactNode }) => {
    const { userData } = useAuthContext();
    // Use lazy initializer to avoid extra re-render when userData loads
    const [voteCount, setVoteCountState] = useState(() => userData?.votesCount || 0);

    // Ref for synchronous access without triggering re-renders
    const voteCountRef = useRef(voteCount);

    // Keep ref in sync with state
    useEffect(() => {
        voteCountRef.current = voteCount;
    }, [voteCount]);

    // Only sync if userData changes AND voteCount is out of sync (e.g., after login)
    // We check against the current state value to prevent unnecessary re-renders
    const lastSyncedUserIdRef = useRef<string | null>(null);
    useEffect(() => {
        if (!userData) {
            return;
        }

        // If user changed or if votes count differs significantly (e.g. backend update vs local optimistic)
        if (userData.id !== lastSyncedUserIdRef.current) {
            lastSyncedUserIdRef.current = userData.id;
            // Only update if different
            setVoteCountState(prev => prev !== userData.votesCount ? (userData.votesCount || 0) : prev);
        } else if (userData.votesCount !== undefined && Math.abs((userData.votesCount || 0) - voteCount) > 5) {
            // Safety sync: if local drifts too much from server (e.g. missed updates), sync it.
            setVoteCountState(userData.votesCount || 0);
        }
    }, [userData?.id, userData?.votesCount]);

    const incrementVoteCount = useCallback(() => {
        setVoteCountState(prev => {
            const newValue = prev >= 10 ? 1 : prev + 1;
            voteCountRef.current = newValue;
            return newValue;
        });
    }, []);

    const decrementVoteCount = useCallback(() => {
        setVoteCountState(prev => {
            const newValue = prev <= 0 ? 0 : prev - 1;
            voteCountRef.current = newValue;
            return newValue;
        });
    }, []);

    const setVoteCount = useCallback((count: number) => {
        voteCountRef.current = count;
        setVoteCountState(count);
    }, []);

    // Synchronous getter - reads from ref, no subscription
    const getVoteCount = useCallback(() => {
        return voteCountRef.current;
    }, []);

    // Actions value is stable - never changes, never triggers re-renders
    const actionsValue = useMemo(() => ({
        incrementVoteCount,
        decrementVoteCount,
        setVoteCount,
        getVoteCount,
    }), [incrementVoteCount, decrementVoteCount, setVoteCount, getVoteCount]);

    return (
        <VoteActionsContext.Provider value={actionsValue}>
            <VoteCountContext.Provider value={voteCount}>
                {children}
            </VoteCountContext.Provider>
        </VoteActionsContext.Provider>
    );
};

// Hook for poll components - provides actions + synchronous count access
// Does NOT subscribe to count changes → NO re-renders when count changes
export const useVoteActions = () => {
    const context = useContext(VoteActionsContext);
    if (!context) {
        throw new Error("useVoteActions must be used within a VoteProvider");
    }
    return context;
};

// Hook for ProgressBar components - subscribes to reactive count
// WILL re-render when count changes (intentional for UI updates)
export const useVoteCount = () => {
    return useContext(VoteCountContext);
};

// BACKWARDS COMPATIBILITY: Combined hook for gradual migration
// Components using this will still re-render on count changes
export const useVoteContext = () => {
    const actions = useContext(VoteActionsContext);
    const voteCount = useContext(VoteCountContext);

    if (!actions) {
        throw new Error("useVoteContext must be used within a VoteProvider");
    }

    return {
        voteCount,
        incrementVoteCount: actions.incrementVoteCount,
        decrementVoteCount: actions.decrementVoteCount,
        setVoteCount: actions.setVoteCount,
        getVoteCount: actions.getVoteCount,
    };
};

VoteProvider.displayName = "VoteProvider";
