import { VoteButtonTypes } from "@/utils/types";
import { TouchableOpacity, Text, View } from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
import { useThemeColor } from "@/hooks/useThemeColor";

const VoteButton = ({
  isVoted,
  handleVote,
  containerStyle,
  textStyle,
  disabled,
  hasArrow,
}: VoteButtonTypes) => {
  const buttonText = useThemeColor("buttonText");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");

  if (isVoted || disabled) {
    return (
      <View
        style={[containerStyle, { backgroundColor: buttonDisabledBackground }]}
      >
        <Text style={[textStyle, { color: buttonDisabledText }]}>
          {disabled ? "Vote " : "Voted"}
        </Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={handleVote}
      style={[containerStyle, { backgroundColor: buttonBackground }]}
    >
      <Text style={[textStyle, { color: buttonText }]}>Vote</Text>
      {hasArrow ? (
        <RightArrow
          style={{ marginRight: -45, marginLeft: 33 }}
          color={buttonText}
        />
      ) : null}
    </TouchableOpacity>
  );
};

export default VoteButton;
