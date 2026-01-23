import { createContext, useContext, useState, ReactNode, useRef, RefObject } from "react";

interface AppContextType {
  flatListRef: RefObject<any | null>;
  voteCount: number;
  incrementVoteCount: () => void;
  setVoteCount: (count: number) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const flatListRef = useRef<any | null>(null);
  const [voteCount, setVoteCount] = useState(0);

  const incrementVoteCount = () => {
    setVoteCount(prev => {
      if (prev >= 10) {
        return 0;
      }
      const newCount = prev + 1;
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