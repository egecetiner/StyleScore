import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo } from "react";

interface ProfileContextType {
    profileViewMode: "grid" | "feed";
    setProfileViewMode: (mode: "grid" | "feed") => void;
    resetProfileToGrid: () => void;
    // OtherProfile view mode - for resetting when navigating between other profiles
    otherProfileViewMode: "grid" | "feed";
    setOtherProfileViewMode: (mode: "grid" | "feed") => void;
    resetOtherProfileToGrid: () => void;
    // Currently viewed profile ID - for filtering in GoProfileContent
    currentViewingProfileId: string | null;
    setCurrentViewingProfileId: (id: string | null) => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider = ({ children }: { children: ReactNode }) => {
    const [profileViewMode, setProfileViewMode] = useState<"grid" | "feed">("grid");
    const [otherProfileViewMode, setOtherProfileViewMode] = useState<"grid" | "feed">("grid");
    const [currentViewingProfileId, setCurrentViewingProfileId] = useState<string | null>(null);

    const resetProfileToGrid = useCallback(() => {
        setProfileViewMode("grid");
    }, []);

    const resetOtherProfileToGrid = useCallback(() => {
        setOtherProfileViewMode("grid");
    }, []);

    const value = useMemo(() => ({
        profileViewMode,
        setProfileViewMode,
        resetProfileToGrid,
        otherProfileViewMode,
        setOtherProfileViewMode,
        resetOtherProfileToGrid,
        currentViewingProfileId,
        setCurrentViewingProfileId,
    }), [profileViewMode, resetProfileToGrid, otherProfileViewMode, resetOtherProfileToGrid, currentViewingProfileId]);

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
