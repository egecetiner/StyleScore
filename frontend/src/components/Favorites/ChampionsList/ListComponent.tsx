import { Text, StyleSheet, Pressable } from "react-native";

import { Image } from "expo-image";
import { formatRank, truncateName } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { memo } from "react";

interface ListComponentProps {
  item: {
    id: string;
    name: string;
    point: number;
    rank: number | string;
    image: any;
  };
  index: number;
  colors: {
    background: string;
    buttonDisabledText: string;
    buttonText: string;
    buttonBackground: string;
    textColor: string;
  };
  isCurrentUser?: boolean;
}

const ListComponent = ({ item, index, colors, isCurrentUser }: ListComponentProps) => {
  const { background, buttonDisabledText, buttonBackground, textColor } = colors;

  // Show "-" for rank if it's already "-" or if user has 0 points
  const displayRank = item.rank === "-" || item.point === 0 ? "-" : formatRank(item.rank);

  return (
    <Pressable
      onPress={() => {
        router.navigate({
          pathname: "/otherProfile",
          params: { id: item.id },
        });
      }}
      style={[
        styles.listItem,
        { backgroundColor: background },
        isCurrentUser && { borderWidth: 1.5, borderColor: buttonBackground }
      ]}
      key={index}
    >
      <Text style={[styles.rankText, { color: isCurrentUser ? textColor : buttonDisabledText }]}>
        {displayRank}
      </Text>

      <Image source={item.image} contentFit="cover" style={styles.avatar} />

      <Text style={[styles.nameText, { color: isCurrentUser ? textColor : buttonDisabledText }]}>
        {truncateName(item.name, 14)}
      </Text>

      <Text style={[styles.pointText, { color: isCurrentUser ? textColor : buttonDisabledText }]}>
        {formatRank(item.point)} Puan
      </Text>
    </Pressable>
  );
};


const areEqual = (prevProps: ListComponentProps, nextProps: ListComponentProps) => {
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.point === nextProps.item.point &&
    prevProps.item.rank === nextProps.item.rank &&
    prevProps.index === nextProps.index &&
    prevProps.colors === nextProps.colors &&
    prevProps.isCurrentUser === nextProps.isCurrentUser
  );
};

export default memo(ListComponent, areEqual);

const styles = StyleSheet.create({
  listItem: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  rankText: {
    fontSize: 14,
    marginRight: 16,
    width: "8%",
    textAlign: "center",
    fontFamily: "sen-regular",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 10,
    marginRight: 12,
  },
  nameText: {
    fontSize: 14,
    flex: 1,
    marginRight: 16,
    fontFamily: "sen-regular",
  },
  pointText: {
    fontSize: 14,
    marginRight: 8,
    fontFamily: "sen-regular",
  },
});
