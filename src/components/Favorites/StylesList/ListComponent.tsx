import { View, Text, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Image } from "expo-image";
import { formatRank, truncateName } from "@/utils/scripts/basicScripts";
import { useTranslation } from "react-i18next";

const ListComponent = ({ item, index }: any) => {
  const { t } = useTranslation();
  const background = useThemeColor("background");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonText = useThemeColor("text");
  const buttonBackground = useThemeColor("rateColor");
  return (
    <View style={[styles.listItem, { backgroundColor: index === 4 ? buttonBackground : background }]} key={index}>
      <Text style={[styles.rankText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {formatRank(item.rank)}
      </Text>

      <Image source={item.image} contentFit="cover" style={styles.avatar} />

      <Text style={[styles.nameText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {truncateName(item.name, 14)}
      </Text>

      <Text style={[styles.pointText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {formatRank(item.point)} {t("pts")}
      </Text>
    </View>
  );
};

export default ListComponent;

const styles = StyleSheet.create({
  listItem: {
    height: 48,
    borderRadius: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  rankText: {
    fontSize: 14,
    marginRight: 16,
    width: "8%",
    textAlign: "center",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 100,
    marginRight: 12,
  },
  nameText: {
    fontSize: 14,
    flex: 1,
    marginRight: 16,
  },
  pointText: {
    fontSize: 14,
    marginRight: 8,
  },
});
