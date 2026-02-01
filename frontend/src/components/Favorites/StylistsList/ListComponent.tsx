import { View, Text, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { formatRank } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";

// Pre-load blank profile image to prevent flicker on re-renders
const BLANK_PROFILE_IMAGE = require("@/assets/images/blank-profile.webp");

interface ListComponentProps {
  stylist: {
    id: string;
    name: string;
    point: number;
    rank: number | null;
    width: number;
    color?: string;
    avatarUrl?: string | null;
  };
  i: number;
  colors: {
    background: string;
    buttonText: string;
    buttonBackground: string;
    buttonDisabledText: string;
    textColor: string;
  };
  isCurrentUser?: boolean;
}

const ListComponent = ({ stylist, i, colors, isCurrentUser }: ListComponentProps) => {
  const { background, buttonDisabledText: textColor, buttonText, buttonBackground } = colors;
  const { t } = useTranslation();

  const isColored = !!stylist.color;
  // Highlight if it's the current user
  const isHighlighted = isCurrentUser || false;

  const getBackgroundColor = () => {
    if (isColored) return stylist.color;
    if (isHighlighted) return buttonBackground;
    return background;
  };

  const getTextColor = () => {
    if (isColored) return "black";
    if (isHighlighted) return buttonText;
    return textColor;
  };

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
          backgroundColor: getBackgroundColor(),
          width: stylist.width,
        },
      ]}
    >
      <Text
        style={[
          styles.rankText,
          { color: getTextColor() },
        ]}
      >
        {stylist.rank === null || stylist.point === 0 ? "-" : formatRank(stylist.rank)}
      </Text>

      {stylist.avatarUrl ? (
        <Image
          source={{ uri: stylist.avatarUrl }}
          contentFit="cover"
          style={styles.avatar}
        />
      ) : (
        <Image
          source={BLANK_PROFILE_IMAGE}
          contentFit="cover"
          style={styles.avatar}
        />
      )}

      <View style={styles.row}>
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            styles.stylistName,
            { color: getTextColor() },
          ]}
        >
          {stylist.name}
        </Text>

        <Text
          style={[
            styles.pointText,
            { color: getTextColor() },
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
    minHeight: 48,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    flex: 1,
  },
  stylistName: {
    fontSize: 14,
    fontFamily: "ibmplexsans-medium",
    maxWidth: 90,
  },
  rankText: {
    fontSize: 14,
    fontFamily: "ibmplexsans-medium",
    marginRight: 10,
  },
  pointText: {
    fontSize: 14,
    fontFamily: "ibmplexsans-medium",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 5,
    marginRight: 12,
  },
  avatarPlaceholder: {
    backgroundColor: "rgba(128, 128, 128, 0.3)",
  },
});
