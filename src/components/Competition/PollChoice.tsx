import React, { useEffect } from "react";
import { View, Text, Pressable } from "react-native";
import SmallMediaItem from "../MediaContainer/SmallMediaItem";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CompetitionPollChoiceProps } from "@/utils/types";
import { styles } from "./Competition.styles";
import Animated, { 
  useSharedValue, 
  useAnimatedProps, 
  withTiming 
} from "react-native-reanimated";
import { TextInput } from "react-native";

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const PollChoice = ({
  index,
  isVoted,
  percentage,
  isVisible,
  rateMedias,
  removeMedia,
}: CompetitionPollChoiceProps) => {
  const buttonText = useThemeColor("buttonText");
  const competitionLayoutColor = useThemeColor("competitionLayoutColor");
  const text = useThemeColor("text");
  const competitionBorderColor = useThemeColor("competitionBorderColor");

  const animatedPercentage = useSharedValue(0);

  useEffect(() => {
    if (isVoted) {
      animatedPercentage.value = withTiming(percentage, { duration: 1000 });
    }
  }, [isVoted, percentage]);

  const animatedProps:any = useAnimatedProps(() => ({
    text: `${Math.round(animatedPercentage.value)}%`,
  }));

  return (
    <View>
      <View
        style={[
          styles.smallMediaContainer,
          {
            borderWidth: rateMedias.length === index ? 1 : 0,
            borderColor:
              rateMedias.length === index ? competitionBorderColor : "default",
            backgroundColor: competitionLayoutColor,
          },
        ]}
      >
        {rateMedias.length > index ? (
          <Pressable
            disabled={isVoted}
            onPress={() => {
              removeMedia(rateMedias[index]);
            }}
          >
            {isVoted ? null : (
              <View style={styles.removeContainer}>
                <Text style={styles.removeText}>-</Text>
              </View>
            )}
            <SmallMediaItem media={rateMedias[index]} isVisible={isVisible} />
          </Pressable>
        ) : (
          <Text style={[styles.pollChoiceNumber, { color: buttonText }]}>
            {index + 1}
          </Text>
        )}
      </View>
      {isVoted ? (
        <AnimatedTextInput
          style={[styles.pollChoicePercentage, { color: text }]}
          editable={false} 
          animatedProps={animatedProps}
        />
      ) : null}
    </View>
  );
};

export default React.memo(PollChoice);
