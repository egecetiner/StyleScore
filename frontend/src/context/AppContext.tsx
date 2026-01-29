import { createContext, useContext, useState, ReactNode, useRef, RefObject, useEffect, useCallback } from "react";

interface AppContextType {
  flatListRef: RefObject<any | null>;
  voteCount: number;
  incrementVoteCount: () => void;
  decrementVoteCount: () => void;
  setVoteCount: (count: number) => void;
  // Profile view mode
  profileViewMode: "grid" | "feed";
  setProfileViewMode: (mode: "grid" | "feed") => void;
  resetProfileToGrid: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

import { useAuthContext } from "./AuthContext";

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const flatListRef = useRef<any | null>(null);
  const [voteCount, setVoteCount] = useState(0);
  const [profileViewMode, setProfileViewMode] = useState<"grid" | "feed">("grid");
  const { userData } = useAuthContext();

  // Sync with backend user data when it loads
  useEffect(() => {
    if (userData) {
      setVoteCount(userData.votesCount || 0);
    }
  }, [userData]);

  const incrementVoteCount = () => {
    setVoteCount(prev => {
      const next = prev >= 10 ? 1 : prev + 1;
      return next;
    });
  };

  const decrementVoteCount = () => {
    setVoteCount(prev => {
      // Reverse of increment: if we're at 1 after coming from 10, go back to 10
      // Otherwise just decrement, but don't go below 0
      const next = prev <= 0 ? 0 : prev - 1;
      return next;
    });
  };

  const resetProfileToGrid = useCallback(() => {
    setProfileViewMode("grid");
  }, []);

  return (
    <AppContext.Provider value={{
      flatListRef,
      voteCount,
      incrementVoteCount,
      decrementVoteCount,
      setVoteCount,
      profileViewMode,
      setProfileViewMode,
      resetProfileToGrid,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within a AppProvider");
  }
  return context;
};