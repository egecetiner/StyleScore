import { Text, StyleSheet, Pressable } from "react-native";

import { Image } from "expo-image";
import { formatRank, truncateName } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { memo } from "react";

const ListComponent = ({ item, index, colors }: any) => {
  const { background, buttonDisabledText, buttonText, buttonBackground } = colors;
  return (
    <Pressable onPress={() => {
      router.navigate({
        pathname: "/otherProfile",
        params: { id: item.id },
      });
    }} style={[styles.listItem, { backgroundColor: index === 4 ? buttonBackground : background }]} key={index}
      accessibilityRole="button"
      accessibilityLabel={`${formatRank(item.rank)}. ${item.name}, ${formatRank(item.point)} Puan`}
    >
      <Text style={[styles.rankText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {formatRank(item.rank)}
      </Text>

      <Image source={item.image} contentFit="cover" style={styles.avatar} />

      <Text style={[styles.nameText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {truncateName(item.name, 14)}
      </Text>

      <Text style={[styles.pointText, { color: index === 4 ? buttonText : buttonDisabledText }]}>
        {formatRank(item.point)} Puan
      </Text>
    </Pressable>
  );
};


const areEqual = (prevProps: any, nextProps: any) => {
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.point === nextProps.item.point &&
    prevProps.item.rank === nextProps.item.rank &&
    prevProps.index === nextProps.index &&
    prevProps.colors === nextProps.colors
  );
};

export default memo(ListComponent, areEqual);

const styles = StyleSheet.create({
  listItem: {
    height: 48,
    borderRadius: 16,
    marginVertical: 4,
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
    borderRadius: 10,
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
