import React, { createContext, useContext, useState, useMemo, useCallback, ReactNode } from "react";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";
import { Genders, PollType } from "@/utils/types";

// Types
export interface FeedFilters {
    pollTypes: PollType[];
    pollGender: Genders[];
    resultGender: Genders[];
}

interface FeedFilterContextType {
    filters: FeedFilters;
    setFilters: (filters: FeedFilters) => void;
    resetFilters: () => void;
}

// Default values
const defaultFilters: FeedFilters = {
    pollTypes: pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
};

// Context
const FeedFilterContext = createContext<FeedFilterContextType | undefined>(undefined);

// Provider
export function FeedFilterProvider({ children }: { children: ReactNode }) {
    const [filters, setFiltersState] = useState<FeedFilters>(defaultFilters);

    const setFilters = useCallback((newFilters: FeedFilters) => {
        setFiltersState(newFilters);
    }, []);

    const resetFilters = useCallback(() => {
        setFiltersState(defaultFilters);
    }, []);

    const value = useMemo(() => ({
        filters,
        setFilters,
        resetFilters,
    }), [filters, setFilters, resetFilters]);

    return (
        <FeedFilterContext.Provider value={value}>
            {children}
        </FeedFilterContext.Provider>
    );
}

// Hook
export function useFeedFilters() {
    const context = useContext(FeedFilterContext);
    if (context === undefined) {
        throw new Error("useFeedFilters must be used within a FeedFilterProvider");
    }
    return context;
}
