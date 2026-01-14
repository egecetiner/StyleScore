import { Pressable, Text, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";

interface Props {
  label: string;
  backgroundColor: string;
  onPress?: () => void;
  flex?: boolean;
  containerStyle?: any
}

export default function ProfileActionButton({
  label,
  backgroundColor,
  onPress,
  flex = false,
  containerStyle
}: Props) {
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
