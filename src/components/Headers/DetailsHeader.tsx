import { useThemeColor } from "@/hooks/useThemeColor";
import { Pressable, View, Text } from "react-native";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { styles } from "./Headers.styles";

const DetailsHeader = ({ title }: { title: string }) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  return (
    <View
      style={[
        styles.detailsHeader,
        { borderColor, backgroundColor: headerBackground },
      ]}
    >
      <View style={styles.detailsHeaderLeft}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <BackIcon color={textColor} />
        </Pressable>
        <Text style={[styles.semiHeaderText, { color: textColor }]}>
          {title}
        </Text>
      </View>
    </View>
  );
};

export default DetailsHeader;
