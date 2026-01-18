import { View, Text, StyleSheet, FlatList } from "react-native";
import RankBox from "./RankBox";
import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import { useThemeColor } from "@/hooks/useThemeColor";
import ListComponent from "./ListComponent";
import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";

const stilistler = [
  { image: Person2, name: "asddas1123", point: "477", borderColor: "#B8B8B8", rank: 2, id: 101 },
  { image: RandomGirl, name: "egectnr", point: "688", borderColor: "#EDBE1A", rank: 1, id: 11 },
  { image: Person1, name: "oguzhan_kocmar", point: "344", borderColor: "#E68A00", rank: 3, id: 102 },
];

const stilistler2 = [
  { name: "asddas1123", point: 334, rank: 4, image: Person2, id: 101 }, // id ve is you da içermeli
  { name: "egectnr", point: 312, rank: 5, image: Person2, id: 11 },
  { name: "oguzhan_kocmar", point: 268, rank: 6, image: Person2, id: 102 },
  { name: "oguzhan_kocmar", point: 254, rank: 7, image: Person2, id: 102 },
  { name: "oguzhan_kocmar", point: 212, rank: 8, image: Person2, id: 102 },
  { name: "oguzhan_kocmar", point: 174, rank: 9, image: Person2, id: 102 },
  { name: "oguzhan_kocmar", point: 168, rank: 10, image: Person2, id: 102 },
  { name: "egectnr", point: 2, rank: 23546, image: Person2, id: 11 },
];

const TabContent = ({ type }: any) => {
  const textColor = useThemeColor("text");
  const viewBackground = useThemeColor("progressBarBackground");
  const background = useThemeColor("background");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const buttonText = useThemeColor("text");
  const buttonBackground = useThemeColor("rateColor");
  const { t } = useTranslation();

  const colors = React.useMemo(() => ({
    background,
    buttonDisabledText,
    buttonText,
    buttonBackground,
    textColor
  }), [background, buttonDisabledText, buttonText, buttonBackground, textColor]);

  const renderItem = useCallback(({ item, index }: { item: any; index: number }) => {
    return (
      <View style={{ backgroundColor: viewBackground, paddingHorizontal: 16 }}>
        <ListComponent item={item} index={index} colors={colors} />
      </View>
    );
  }, [colors, viewBackground]);

  const keyExtractor = useCallback((item: any, index: number) => index.toString(), []);

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: 56,
      offset: 56 * index,
      index,
    }),
    []
  );

  const TopContent = useCallback(() => (
    <>
      <View style={styles.topRanks}>
        {stilistler.map((champ, i) => (
          <View key={champ.name} style={i === 1 && styles.centerLift}>
            <RankBox
              image={champ.image}
              name={champ.name}
              point={champ.point}
              borderColor={champ.borderColor}
              textColor={textColor}
              rank={champ.rank}
              id={champ.id}
              colors={colors}
            />
          </View>
        ))}
      </View>
      <View style={styles.timer}>
        <Text style={[styles.timerText, { color: textColor }]}>
          {t("common.remainingTime", { time: "3h" })}
        </Text>
      </View>
      <View style={[styles.cardHeader, { backgroundColor: viewBackground }]} />
    </>
  ), [textColor, colors, viewBackground]);

  const BottomContent = useCallback(() => (
    <View style={[styles.footer, { backgroundColor: viewBackground }]} />
  ), [viewBackground]);

  return (
    <FlatList
      data={stilistler2}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      ListHeaderComponent={TopContent}
      ListFooterComponent={BottomContent}
      showsVerticalScrollIndicator={false}
      initialNumToRender={10}
      maxToRenderPerBatch={5}
      windowSize={5}
      removeClippedSubviews={true}
      contentContainerStyle={[
        styles.scroll,
        { backgroundColor: undefined }
      ]}
      style={styles.container}
    />
  );
};

export default TabContent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  cardHeader: {
    height: 20,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: 10,
  },
  footer: {
    height: 20,
  },
  topRanks: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 24,
    marginTop: 40,
  },
  centerLift: {
    marginTop: -50,
  },
  timer: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  timerText: {
    opacity: 0.3,
    fontSize: 10,
    fontFamily: "sen-regular",
  },
});
