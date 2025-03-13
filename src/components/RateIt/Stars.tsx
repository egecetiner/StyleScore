import React, { useMemo } from "react";
import { Pressable, useColorScheme, View } from "react-native";
import { styles } from "./RateIt.styles";
import Star from '@/assets/icons/star.svg';
import DarkStar from '@/assets/icons/star-dark.svg';
import { useThemeColor } from "@/hooks/useThemeColor";

const Stars = ({ isVoted, handlePress, selectedStars }: any) => {
    const isDarkMode = useColorScheme() === 'dark';
    const starSelected = useThemeColor('starSelected');
    const starUnselected = useThemeColor('starUnselected');

    const memoizedStars = useMemo(() => (
        Array.from({ length: 10 }).map((_, index) => (
            <Pressable
                key={index}
                disabled={isVoted}
                onPress={() => handlePress(index)}
            >
                {(isDarkMode ? DarkStar : Star)({
                    style: { marginHorizontal: 5 },
                    color: index < selectedStars ? starSelected : starUnselected
                })}
            </Pressable>
        ))
    ), [isVoted, handlePress, selectedStars, isDarkMode, starSelected, starUnselected]);

    return <View style={styles.starsContainer}>{memoizedStars}</View>;
};

export default React.memo(Stars);
