import { VoteButtonTypes } from "@/utils/types";
import { TouchableOpacity, Text, View } from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";

const VoteButton = ({
  handleVote,
  containerStyle,
  textStyle,
  disabled,
  hasArrow,
  text,
}: VoteButtonTypes) => {
  const { t } = useTranslation();
  const buttonText = useThemeColor("buttonText");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");

  if (disabled) {
    return (
      <View
        style={[containerStyle, { backgroundColor: buttonDisabledBackground }]}
      >
        <Text style={[textStyle, { color: buttonDisabledText }]}>
          {text ? text : t("vote")}
        </Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={handleVote}
      style={[containerStyle, { backgroundColor: buttonBackground }]}
    >
      <Text style={[textStyle, { color: buttonText }]}>
        {text ? text : t("vote")}
      </Text>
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
