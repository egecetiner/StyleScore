import { createContext, useContext, useState, ReactNode, useRef, RefObject } from "react";
import { FlatList } from "react-native";

interface AppContextType {
  isMuted: boolean;
  setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  flatListRef: RefObject<FlatList<any>>
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isMuted, setIsMuted] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  
  return (
    <AppContext.Provider value={{ isMuted, setIsMuted, flatListRef }}>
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