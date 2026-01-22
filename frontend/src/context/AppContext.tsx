import { Poll } from "@/utils/types";
import { createContext, useContext, useState, ReactNode, useRef, RefObject, useEffect } from "react";
import { FlashList } from "@shopify/flash-list";
import { useAuthContext } from "./AuthContext";

interface AppContextType {
  flatListRef: RefObject<any | null>;
  voteCount: number;
  incrementVoteCount: () => void;
  setVoteCount: (count: number) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const flatListRef = useRef<any | null>(null);
  const { user } = useAuthContext();
  const [voteCount, setVoteCount] = useState(0);

  // Initialize voteCount from user data
  useEffect(() => {
    if (user?.voteCount !== undefined) {
      setVoteCount(user.voteCount);
    }
  }, [user]);

  const incrementVoteCount = () => {
    setVoteCount(prev => {
      if (prev >= 10) {
        return 0;
      }
      const newCount = prev + 1;
      // TODO: Backend'e yeni voteCount'u gönder
      // await updateUserVoteCount(newCount);
      return newCount;
    });
  };

  return (
    <AppContext.Provider value={{ flatListRef, voteCount, incrementVoteCount, setVoteCount }}>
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