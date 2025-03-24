import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity } from "react-native";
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
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <BackIcon color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.semiHeaderText, { color: textColor }]}>
          {title}
        </Text>
      </View>
    </View>
  );
};

export default DetailsHeader;
