import { View, Text, StyleSheet, Pressable } from "react-native";

import { Image } from "expo-image";
import { formatRank } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";

const ListComponent = ({ stylist, i, colors }: any) => {
  const { background, buttonDisabledText: textColor, buttonText, buttonBackground } = colors;
  const { t } = useTranslation();

  const isColored = !!stylist.color;
  const isHighlighted = i === 6;

  return (
    <Pressable
      onPress={() => {
        router.navigate({
          pathname: "/otherProfile",
          params: { id: stylist.id },
        });
      }}
      style={[
        styles.stylistBox,
        {
          backgroundColor: isColored
            ? stylist.color
            : isHighlighted
              ? buttonBackground
              : background,
          width: stylist.width,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${formatRank(stylist.rank)}. ${stylist.name}, ${formatRank(stylist.point)} ${t("pts")}`}
    >
      <Text
        style={[
          styles.rankText,
          {
            color: isColored
              ? "black"
              : isHighlighted
                ? buttonText
                : textColor,
          },
        ]}
      >
        {formatRank(stylist.rank)}
      </Text>

      <Image source={stylist.image} contentFit="cover" style={styles.avatar} />

      <View style={styles.row}>
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            styles.stylistName,
            {
              color: isColored
                ? "black"
                : isHighlighted
                  ? buttonText
                  : textColor,
            },
          ]}
        >
          {stylist.name}
        </Text>

        <Text
          style={[
            styles.pointText,
            {
              color: isColored
                ? "black"
                : isHighlighted
                  ? buttonText
                  : textColor,
            },
          ]}
        >
          {formatRank(stylist.point)} {t("pts")}
        </Text>
      </View>
    </Pressable>
  );
};

export default ListComponent;

const styles = StyleSheet.create({
  stylistBox: {
    height: 48,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    marginVertical: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    flex: 1,
  },
  stylistName: {
    fontSize: 14,
    fontFamily: "IBMPlexSansMedium",
    maxWidth: 90,
  },
  rankText: {
    fontSize: 14,
    fontFamily: "IBMPlexSansMedium",
    marginRight: 10,
  },
  pointText: {
    fontSize: 14,
    fontFamily: "IBMPlexSansMedium",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 5,
    marginRight: 12,
  },
});
