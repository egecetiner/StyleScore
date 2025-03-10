import { GenericButtonTypes } from "@/utils/types";
import { TouchableOpacity, Text, View, StyleSheet } from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";

const GenericButton = ({
  handlePress,
  containerStyle,
  textStyle,
  disabled,
  hasArrow,
  text,
}: GenericButtonTypes) => {
  const { t } = useTranslation();
  const buttonText = useThemeColor("buttonText");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonContainerStyle = [
    containerStyle ? containerStyle : styles.buttonContainer,
    { backgroundColor: buttonBackground },
  ];
  const buttonContainerDisabledStyle = [
    containerStyle ? containerStyle : styles.buttonContainer,
    { backgroundColor: buttonDisabledBackground },
  ];
  const buttonTextStyle = [
    textStyle ? textStyle : styles.buttonText,
    { color: buttonText },
  ];
  const buttonDisabledTextStyle = [textStyle ? textStyle : styles.buttonText,, { color: buttonDisabledText }];
  if (disabled) {
    return (
      <View style={buttonContainerDisabledStyle}>
        <Text style={buttonDisabledTextStyle}>{text}</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} style={buttonContainerStyle}>
      <Text style={buttonTextStyle}>{text}</Text>
      {hasArrow ? (
        <RightArrow style={styles.rightArrow} color={buttonText} />
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  buttonText: {
    fontFamily: "Sen",
    fontSize: 14,
  },
  buttonContainer: {
    marginTop: 24,
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  rightArrow: { 
    right: 12,
    position: "absolute"
  },
});

export default GenericButton;
