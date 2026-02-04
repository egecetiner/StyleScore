import React, { useCallback, memo } from "react";
import { TouchableOpacity, View } from "react-native";
import { styles } from "./RateIt.styles";
import Star from "@/assets/icons/star.svg";
import DarkStar from "@/assets/icons/star-dark.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/context/ThemeContext";

// Static array outside component to avoid recreation
const STAR_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

// Individual star component - memoized to prevent unnecessary re-renders
const StarItem = memo(({
  index,
  isSelected,
  isDisabled,
  onPress,
  isDarkMode,
  selectedColor,
  unselectedColor,
}: {
  index: number;
  isSelected: boolean;
  isDisabled: boolean;
  onPress: (index: number) => void;
  isDarkMode: boolean;
  selectedColor: string;
  unselectedColor: string;
}) => {
  const handlePress = useCallback(() => onPress(index), [onPress, index]);
  const StarIcon = isDarkMode ? DarkStar : Star;

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={isDisabled}
      onPress={handlePress}
    >
      <StarIcon
        style={{ marginHorizontal: 5 }}
        color={isSelected ? selectedColor : unselectedColor}
      />
    </TouchableOpacity>
  );
});

StarItem.displayName = "StarItem";

const Stars = ({ isVoted, handlePress, selectedStars, votedChoice }: any) => {
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";
  const starSelected = useThemeColor("starSelected");
  const starUnselected = useThemeColor("starUnselected");

  const isDisabled = isVoted || votedChoice !== undefined;
  const activeStars = votedChoice ?? selectedStars;

  return (
    <View style={styles.starsContainer}>
      {STAR_INDICES.map((index) => (
        <StarItem
          key={index}
          index={index}
          isSelected={index < activeStars}
          isDisabled={isDisabled}
          onPress={handlePress}
          isDarkMode={isDarkMode}
          selectedColor={starSelected}
          unselectedColor={starUnselected}
        />
      ))}
    </View>
  );
};

export default memo(Stars);

