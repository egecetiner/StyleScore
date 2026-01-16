import React, { useMemo } from "react";
import { TouchableOpacity, View } from "react-native";
import { styles } from "./RateIt.styles";
import Star from "@/assets/icons/star.svg";
import DarkStar from "@/assets/icons/star-dark.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/context/ThemeContext";

const Stars = ({ isVoted, handlePress, selectedStars, votedChoice }: any) => {
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";
  const starSelected = useThemeColor("starSelected");
  const starUnselected = useThemeColor("starUnselected");

  const memoizedStars = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, index) => (
        <TouchableOpacity
          activeOpacity={1}
          key={index}
          disabled={isVoted || votedChoice !== undefined}
          onPress={() => handlePress(index)}
          accessibilityRole="button"
          accessibilityLabel={`Rate ${index + 1} out of 10 stars`}
        >
          {isDarkMode ? (
            <DarkStar
              style={{ marginHorizontal: 5 }}
              color={index < (votedChoice ?? selectedStars) ? starSelected : starUnselected}
            />
          ) : (
            <Star
              style={{ marginHorizontal: 5 }}
              color={index < (votedChoice ?? selectedStars) ? starSelected : starUnselected}
            />
          )}
        </TouchableOpacity>
      )),
    [
      isVoted,
      handlePress,
      selectedStars,
      votedChoice,
      isDarkMode,
      starSelected,
      starUnselected,
    ]
  );

  return <View style={styles.starsContainer}>{memoizedStars}</View>;
};


export default React.memo(Stars);
