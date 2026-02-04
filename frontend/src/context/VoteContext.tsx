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
    const [voteCount, setVoteCount] = useState(0);
    const { userData } = useAuthContext();

    // Sync with backend user data when it loads
    useEffect(() => {
        if (userData) {
            setVoteCount(userData.votesCount || 0);
        }
    }, [userData]);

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
