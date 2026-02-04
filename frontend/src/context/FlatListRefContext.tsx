import React, { createContext, useContext, useRef, ReactNode, RefObject } from "react";

interface FlatListRefContextType {
    flatListRef: RefObject<any | null>;
}

const FlatListRefContext = createContext<FlatListRefContextType | undefined>(undefined);

export const FlatListRefProvider = ({ children }: { children: ReactNode }) => {
    const flatListRef = useRef<any | null>(null);

    // This value NEVER changes - no useMemo needed since ref is stable
    const value = { flatListRef };

    return (
        <FlatListRefContext.Provider value={value}>
            {children}
        </FlatListRefContext.Provider>
    );
};

export const useFlatListRef = () => {
    const context = useContext(FlatListRefContext);
    if (!context) {
        throw new Error("useFlatListRef must be used within a FlatListRefProvider");
    }
    return context.flatListRef;
};

FlatListRefProvider.displayName = "FlatListRefProvider";
