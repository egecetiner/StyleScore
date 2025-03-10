import { createContext, useContext, useState, ReactNode } from "react";

interface AppContextType {
  openFilters: string;
  setOpenFilters: (value: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [openFilters, setOpenFilters] = useState("");

  return (
    <AppContext.Provider value={{ openFilters, setOpenFilters }}>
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
