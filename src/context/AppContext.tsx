import { Poll } from "@/utils/types";
import { createContext, useContext, useState, ReactNode, useRef, RefObject } from "react";
import { FlatList } from "react-native";

interface AppContextType {
  flatListRef: RefObject<FlatList<Poll> | null>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
const flatListRef = useRef<FlatList<Poll> | null>(null);
  
  return (
    <AppContext.Provider value={{  flatListRef }}>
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