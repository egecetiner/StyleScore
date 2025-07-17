import { useThemeColor } from '@/hooks/useThemeColor';
import { View, Text, ScrollView, Dimensions } from 'react-native';
import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import RightArrow from "@/assets/icons/right-arrow.svg";
import FavoriteStylistBox from './FavoriteStylistBox';
import FavoriteStyleBox from './FavoriteStyleBox';

const Favorites = () => {
  const background = useThemeColor("background");
  const progressBarBackground = useThemeColor("progressBarBackground");
  const text = useThemeColor("text");
  return (
    <ScrollView style={{ backgroundColor: background, flex: 1, paddingTop: 60 }}>
      <View style={{ marginBottom: 16 }}>
        <View style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginRight: 24, marginLeft: 24, }}>
          <Text style={{ fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>🏆  En İyi Stilistler</Text>
          <RightArrow color={text} />
        </View>
        <View style={{ height: Dimensions.get("window").height - 674, backgroundColor: progressBarBackground, borderTopLeftRadius: 20, borderBottomLeftRadius: 20,  marginLeft: 24, marginTop: 16, justifyContent: "space-evenly", alignItems: "center", paddingLeft: 24 }}>
          <View style={{ width: "100%", height: (Dimensions.get("window").height - 674) / 5, borderTopLeftRadius: 20, borderBottomLeftRadius: 20,  backgroundColor: "#EDBE1A", opacity: 0.6, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingLeft: 24, paddingRight: 24  }} >
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>egectnr</Text>
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>567 Puan</Text>
          </View>
          <View style={{ width: "100%", height: (Dimensions.get("window").height - 674) / 5, borderTopLeftRadius: 20, borderBottomLeftRadius: 20, backgroundColor: "#B8B8B8", opacity: 0.6,flexDirection: "row", justifyContent: "space-between", alignItems: "center",paddingLeft: 24 ,paddingRight: 24  }} >
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>senem12</Text>
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>323 Puan</Text>          </View>
          <View style={{ width: "100%", height: (Dimensions.get("window").height - 674) / 5, borderTopLeftRadius: 20, borderBottomLeftRadius: 20,  backgroundColor: "#E68A00", opacity: 0.6,flexDirection: "row", justifyContent: "space-between", alignItems: "center",paddingLeft: 24 ,paddingRight: 24 }} >
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>asd13d</Text>
            <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansBold", color: "black" }}>25 Puan</Text>        </View>

        </View>
      </View>
      <View style={{ marginBottom: 20 }}>
        <View style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginRight: 24, marginLeft: 24, }}>
          <Text style={{ fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>👑  Yarışma Şampiyonası</Text>
          <RightArrow color={text} />
        </View>
        <View style={{ alignItems: "center", justifyContent: "space-between", flexDirection: "row", marginHorizontal: 24, marginTop: 16 }}>
          <FavoriteStylistBox image={RandomGirl} name="egectnr" point="688" borderColor="#EDBE1A" textColor={text} />
          <FavoriteStylistBox image={Person2} name="asddas1123" point="477" borderColor="#B8B8B8" textColor={text} />
          <FavoriteStylistBox image={Person1} name="oguzhan_kocmar" point="344" borderColor="#E68A00" textColor={text} />
        </View>
      </View>
      <View style={{ marginBottom: 20 }}>
        <View style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginRight: 24, marginLeft: 24, }}>
          <Text style={{ fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>✨  En Yüksek Puanlı Stiller</Text>
          <RightArrow color={text} />
        </View>
        <View style={{ alignItems: "center", justifyContent: "space-between", flexDirection: "row", marginHorizontal: 24, marginTop: 16 }}>
          <FavoriteStyleBox image={RandomGirl} score="8.8" textColor={text} />
          <FavoriteStyleBox image={Person2} score="7.6" textColor={text} />
        </View>
      </View>
    </ScrollView>
  )
};

export default Favorites; 