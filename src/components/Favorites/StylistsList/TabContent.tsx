import { View, Text, StyleSheet, Dimensions } from "react-native";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native-gesture-handler";
import Person2 from "@/assets/images/person2.webp";
import { useThemeColor } from "@/hooks/useThemeColor";
import ListComponent from "./ListComponent";

/* ================= DATA ================= */

const INITIAL_STYLISTS = [
  { name: "egectnr", point: 567, color: "rgba(237,190,26,0.6)", image: Person2, rank: 1, id: 11 },
  { name: "senem12", point: 440, color: "rgba(184,184,184,0.6)", image: Person2, rank: 2, id: 101 },
  { name: "asd13d", point: 398, color: "rgba(230,138,0,0.6)", image: Person2, rank: 3, id: 102 },
  { name: "asda", point: 250, image: Person2, rank: 4, id: 103 },
  { name: "1d", point: 100, image: Person2, rank: 5, id: 104 },
  { name: "eged", point: 87, image: Person2, rank: 6, id: 105 },
  { name: "ms", point: 68, image: Person2, rank: 7, id: 106 },
  { name: "ls", point: 54, image: Person2, rank: 8, id: 107 },
  { name: "ds", point: 38, image: Person2, rank: 9, id: 108 },
  { name: "oguzhan_kocmar", point: 24, image: Person2, rank: 10, id: 109 },
  { name: "n11s", point: 1, image: Person2, rank: 223423, id: 110 },
];

const TabContent = ({ type }: any) => {
  const textColor = useThemeColor("text");
  const viewBackground = useThemeColor("progressBarBackground");

  const background = useThemeColor("background");
  const buttonText = useThemeColor("text");
  const buttonBackground = useThemeColor("rateColor");
  const buttonDisabledText = useThemeColor("buttonDisabledText");

  const colors = {
    background,
    buttonText,
    buttonBackground,
    buttonDisabledText,
    textColor
  };



  const [stylists, setStylists] = useState<any[]>([]);

  useEffect(() => {
    const MIN_WIDTH = 240;
    const MAX_WIDTH = Dimensions.get("window").width - 48;

    const getBoxWidth = (point: number, maxPoint: number) => {
      return MIN_WIDTH + (point / maxPoint) * (MAX_WIDTH - MIN_WIDTH);
    };

    const maxPoint = INITIAL_STYLISTS[0].point;

    setStylists(
      INITIAL_STYLISTS.map(stylist => ({
        ...stylist,
        width: getBoxWidth(stylist.point, maxPoint),
      }))
    );
  }, []);

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.timer}>
        <Text style={[styles.timerText, { color: textColor }]}>
          Kalan Zaman: 3h
        </Text>
      </View>

      <View
        style={[
          styles.stylistList,
          { backgroundColor: viewBackground, marginBottom: 24 },
        ]}
      >
        {stylists.map((stylist, i) => (
          <ListComponent stylist={stylist} i={i} key={stylist.id} colors={colors} />
        ))}
      </View>
    </ScrollView>
  );
};

export default TabContent;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  timer: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  timerText: {
    opacity: 0.3,
    fontSize: 10,
    fontFamily: "sen-regular",
  },
  stylistList: {
    flex: 1,
    paddingVertical: 16,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    marginLeft: 24,
    alignItems: "flex-end",
    paddingLeft: 20,
  },
});
