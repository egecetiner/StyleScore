import { Pressable, Text, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ProfileActionButtonProps } from "@/utils/types";

export default function ProfileActionButton({
  label,
  backgroundColor,
  onPress,
  flex = false,
  containerStyle
}: ProfileActionButtonProps) {
  const textColor = useThemeColor("text");

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.button,
        flex && styles.flexButton,
        { backgroundColor },
        containerStyle
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>
        {label}
      </Text>
    </Pressable>

  );
}

const styles = StyleSheet.create({
  flexButton: {
    flex: 1,
  },

  button: {
    height: 32,
    paddingVertical: 6,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16
  },

  buttonText: {
    opacity: 0.6,
    fontFamily: "IBMPlexSansBold",
  },
});
