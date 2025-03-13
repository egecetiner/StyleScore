import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text } from "react-native";
import { styles } from "./Headers.styles";

const Header = ({ title }: { title: string }) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  return (
    <View
      style={[
        styles.basicHeader,
        { borderColor, backgroundColor: headerBackground },
      ]}
    >
      <Text style={[styles.basicHeaderText, { color: textColor }]}>{title}</Text>
    </View>
  );
};

export default Header;