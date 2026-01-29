import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { Genders } from "@/utils/types";
import { genderIcons } from "@/utils/constants/basicConstants";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DetailsHeader = ({
  title,
  gender,
  onBackPress,
  onTitlePress
}: {
  title: string;
  gender?: Genders;
  onBackPress?: () => void;
  onTitlePress?: () => void;
}) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const IconComponent = genderIcons[gender as keyof typeof genderIcons];
  const insets = useSafeAreaInsets();
  const headerHeight = Platform.OS === 'android' && insets.top < 30 ? 45 : 40;
  const headerPaddingTop = Platform.OS === 'android' && insets.top < 30 ? 5 : 0;
  return (
    <View
      style={[
        styles.detailsHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          paddingTop: insets.top - 5 + headerPaddingTop,
          height: headerHeight + insets.top,
        },
      ]}
    >
      <View style={styles.detailsHeaderLeft}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => { onBackPress ? onBackPress() : router.back() }}
          style={styles.backButton}
        >
          <BackIcon width={18} height={18} color={textColor} />
        </TouchableOpacity>

        {onTitlePress ? (
          <TouchableOpacity activeOpacity={0.7} onPress={onTitlePress}>
            <Text style={[styles.semiHeaderText, { color: textColor }]}>
              {title}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={[styles.semiHeaderText, { color: textColor }]}>
            {title}
          </Text>
        )}

        {IconComponent && (
          <View style={{ height: 42, paddingTop: 5, paddingLeft: 6 }}>
            <IconComponent width={20} height={20} />
          </View>
        )}
      </View>
    </View>
  );
};

export default DetailsHeader;

const styles = StyleSheet.create({
  detailsHeader: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  semiHeaderText: {
    paddingBottom: 12,
    fontSize: 22,
    lineHeight: 30,
    fontFamily: "ibmplexsans-semibold",
  },
  detailsHeaderLeft: {
    height: 49,
    flexDirection: "row",
    display: "flex",
    alignItems: "flex-end",
  },
  backButton: {
    width: 55,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: 45,
    paddingBottom: 10,
  },
});
