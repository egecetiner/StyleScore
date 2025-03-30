import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity } from "react-native";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { styles } from "./Headers.styles";
import { Genders } from "@/utils/types";
import { genderIcons } from "@/utils/constants/BasicConstants";

const DetailsHeader = ({ title, gender }: { title: string, gender?: Genders }) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
   const IconComponent = genderIcons[gender as keyof typeof genderIcons];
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
        
        {IconComponent && <View style={{height: 42, paddingTop: 5, paddingLeft: 6}}>
        <IconComponent width={20} height={20} />
        </View>}
      </View>
    </View>
  );
};

export default DetailsHeader;
