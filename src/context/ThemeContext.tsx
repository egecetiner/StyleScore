import { Colors } from '@/utils/constants/colors';
import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { useColorScheme } from 'react-native';

type ColorScheme = 'light' | 'dark';

interface ThemeContextType {
    colors: typeof Colors.light;
    colorScheme: ColorScheme;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
    children: ReactNode;
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
    const systemColorScheme = useColorScheme();
    const colorScheme: ColorScheme = systemColorScheme ?? 'light';

    // Memoize the entire colors object - only recalculates when theme changes
    const colors = useMemo(() => Colors[colorScheme], [colorScheme]);

    const value = useMemo(
        () => ({ colors, colorScheme }),
        [colors, colorScheme]
    );

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useThemeContext = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useThemeContext must be used within a ThemeProvider');
    }
    return context;
};

// Export for direct access to colors without hook
export const useColors = () => {
    const { colors } = useThemeContext();
    return colors;
};
