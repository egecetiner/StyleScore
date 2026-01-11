import { View, Text, StyleSheet } from "react-native";
import RankBox from "./RankBox";
import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ScrollView } from "react-native-gesture-handler";
import { Image } from "expo-image";

const stilistler = [
  { image: Person2, name: "asddas1123", point: "477", borderColor: "#B8B8B8", rank: 2 },
  { image: RandomGirl, name: "egectnr", point: "688", borderColor: "#EDBE1A", rank: 1 },
  { image: Person1, name: "oguzhan_kocmar", point: "344", borderColor: "#E68A00", rank: 3 },
];

const stilistler2 = [
  { name: "asddas1123", point: "334", rank: 3, image: Person2 },
  { name: "egectnr", point: "312", rank: 4, image: Person2 },
  { name: "oguzhan_kocmar", point: "268", rank: 5, image: Person2 },
  { name: "oguzhan_kocmar", point: "254", rank: 6, image: Person2 },
  { name: "oguzhan_kocmar", point: "212", rank: 7, image: Person2 },
  { name: "oguzhan_kocmar", point: "174", rank: 8, image: Person2 },
  { name: "oguzhan_kocmar", point: "168", rank: 9, image: Person2 },
  { name: "oguzhan_kocmar", point: "112", rank: 10, image: Person2 },
];

const TabContent = ({type}: any) => {
  const textColor = useThemeColor("text");
  const background = useThemeColor("background");
  const viewBackground = useThemeColor("progressBarBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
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
            />
          </View>
        ))}
      </View>

      <View style={styles.timer}>
        <Text style={[styles.timerText, { color: textColor }]}>
          Kalan Zaman: 3h
        </Text>
      </View>

      <View
        style={[
          styles.listContainer,
          { backgroundColor: viewBackground },
        ]}
      >
        {stilistler2.map((item, index) => (
          <View
            key={index}
            style={[
              styles.listItem,
              { backgroundColor: background },
            ]}
          >
            <Text
              style={[
                styles.rankText,
                { color: buttonDisabledText },
              ]}
            >
              {item.rank}
            </Text>

            <Image
              contentFit="cover"
              source={item.image}
              style={styles.avatar}
            />

            <Text
              style={[
                styles.nameText,
                { color: buttonDisabledText },
              ]}
            >
              {item.name}
            </Text>

            <Text
              style={[
                styles.pointText,
                { color: buttonDisabledText },
              ]}
            >
              {item.point} Puan
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default TabContent;

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 8,
  },
  topRanks: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 24,
    marginTop: 50,
  },
  centerLift: {
    marginTop: -50,
  },
  timer: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  timerText: {
    opacity: 0.3,
    fontSize: 10,
    fontFamily: "Sen",
  },
  listContainer: {
    flex: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 20,
    paddingBottom: 20,
  },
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
    width: 16,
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
    marginRight: 16,
  },
});
