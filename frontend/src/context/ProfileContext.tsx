import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo } from "react";

interface ProfileContextType {
    profileViewMode: "grid" | "feed";
    setProfileViewMode: (mode: "grid" | "feed") => void;
    resetProfileToGrid: () => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider = ({ children }: { children: ReactNode }) => {
    const [profileViewMode, setProfileViewMode] = useState<"grid" | "feed">("grid");

    const resetProfileToGrid = useCallback(() => {
        setProfileViewMode("grid");
    }, []);

    const value = useMemo(() => ({
        profileViewMode,
        setProfileViewMode,
        resetProfileToGrid,
    }), [profileViewMode, resetProfileToGrid]);

    return (
        <ProfileContext.Provider value={value}>
            {children}
        </ProfileContext.Provider>
    );
};

export const useProfileContext = () => {
    const context = useContext(ProfileContext);
    if (!context) {
        throw new Error("useProfileContext must be used within a ProfileProvider");
    }
    return context;
};

ProfileProvider.displayName = "ProfileProvider";
