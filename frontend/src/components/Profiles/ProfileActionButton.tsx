import { Pressable, Text, StyleSheet, View } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ProfileActionButtonProps } from "@/utils/types";

export default function ProfileActionButton({
  label,
  backgroundColor,
  onPress,
  flex = false,
  containerStyle,
  disabled = false,
  icon
}: ProfileActionButtonProps) {
  const textColor = useThemeColor("text");

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        flex && styles.flexButton,
        { backgroundColor },
        disabled && styles.disabled,
        containerStyle
      ]}
    >
      {icon ? (
        <View style={styles.iconContainer}>{icon}</View>
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>
          {label}
        </Text>
      )}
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
    fontFamily: "ibmplexsans-bold",
  },

  disabled: {
    opacity: 0.6,
  },

  iconContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
});
