import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { Genders } from "@/utils/types";
import { genderIcons } from "@/utils/constants/basicConstants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

const DetailsHeader = ({
  title,
  gender,
}: {
  title: string;
  gender?: Genders;
}) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const IconComponent = genderIcons[gender as keyof typeof genderIcons];
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.detailsHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          paddingTop: insets.top - 5,
          height: 40 + insets.top,
        },
      ]}
    >
      <View style={styles.detailsHeaderLeft}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={t("goBack") || "Go Back"}
        >
          <BackIcon width={18} height={18} color={textColor} />
        </TouchableOpacity>

        <Text style={[styles.semiHeaderText, { color: textColor }]}>
          {title}
        </Text>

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
    fontFamily: "IBMPlexSansSemiBold",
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
