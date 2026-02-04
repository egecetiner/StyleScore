import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo, useEffect } from "react";
import { useAuthContext } from "./AuthContext";

interface VoteContextType {
    voteCount: number;
    incrementVoteCount: () => void;
    decrementVoteCount: () => void;
    setVoteCount: (count: number) => void;
}

const VoteContext = createContext<VoteContextType | undefined>(undefined);

export const VoteProvider = ({ children }: { children: ReactNode }) => {
    const { userData } = useAuthContext();
    // Use lazy initializer to avoid extra re-render when userData loads
    const [voteCount, setVoteCount] = useState(() => userData?.votesCount || 0);

    // Only sync if userData changes AND voteCount is out of sync (e.g., after login)
    // We check against the current state value to prevent unnecessary re-renders
    const lastSyncedUserIdRef = React.useRef<string | null>(null);
    useEffect(() => {
        if (!userData) {
            // Optional: reset votes on logout? Or keep them?
            // Current logic keeps them, which is fine as they will be overwritten on login
            return;
        }

        // If user changed or if votes count differs significantly (e.g. backend update vs local optimistic)
        if (userData.id !== lastSyncedUserIdRef.current) {
            lastSyncedUserIdRef.current = userData.id;
            // Only update if different
            setVoteCount(prev => prev !== userData.votesCount ? (userData.votesCount || 0) : prev);
        } else if (userData.votesCount !== undefined && Math.abs((userData.votesCount || 0) - voteCount) > 5) {
            // Safety sync: if local drifts too much from server (e.g. missed updates), sync it.
            // But don't sync on every small change to avoid overwriting optimistic updates
            setVoteCount(userData.votesCount || 0);
        }
    }, [userData?.id, userData?.votesCount]);

    const incrementVoteCount = useCallback(() => {
        setVoteCount(prev => prev >= 10 ? 1 : prev + 1);
    }, []);

    const decrementVoteCount = useCallback(() => {
        setVoteCount(prev => prev <= 0 ? 0 : prev - 1);
    }, []);

    const value = useMemo(() => ({
        voteCount,
        incrementVoteCount,
        decrementVoteCount,
        setVoteCount,
    }), [voteCount, incrementVoteCount, decrementVoteCount]);

    return (
        <VoteContext.Provider value={value}>
            {children}
        </VoteContext.Provider>
    );
};

export const useVoteContext = () => {
    const context = useContext(VoteContext);
    if (!context) {
        throw new Error("useVoteContext must be used within a VoteProvider");
    }
    return context;
};

VoteProvider.displayName = "VoteProvider";
