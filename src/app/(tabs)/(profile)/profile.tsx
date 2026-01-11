import Header from "@/components/Headers/BasicHeader";
import { View, Text } from "react-native";
import Hamburger from "@/assets/icons/hamburger.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { router } from "expo-router";
import { userData } from "@/utils/mockData";
import { Image } from 'expo-image';
import RandomGirl from "@/assets/images/randomGirl.png";
import GridPoll from "@/components/Polls/GridPoll";
import { debounce } from "@/utils/scripts/basicScripts";

export default function Profile() {
  const textColor = useThemeColor("text");
  const background = useThemeColor("background");

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <Header
        containerStyle={{ borderWidth: 0, borderColor: "transparent", backgroundColor: background }}
        title={userData.username}
        icon={<Hamburger width={24} height={24} color={textColor} />}
        onPressIcon={debounce(() => { router.push(routerPathnames.settings) },500)}
      />
      <View style={{ marginTop: 5, marginLeft: 21, flexDirection: "row" }}>
        <Image contentFit="cover" style={{ borderRadius: 100, width: 85, height: 85, }} source={RandomGirl} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flex: 1, marginHorizontal: 40 }}>
          <View>
            <Text style={{ fontFamily: "IBMPlexSansSemiBold", fontSize: 16, color: textColor }}>15</Text>
            <Text style={{ fontFamily: "IBMPlexSansRegular", fontSize: 16, color: textColor }}>anket</Text>
          </View>
          <View style={{ marginLeft: 24 }}>
            <Text style={{ fontFamily: "IBMPlexSansSemiBold", fontSize: 16, color: textColor }}>15</Text>
            <Text style={{ fontFamily: "IBMPlexSansRegular", fontSize: 16, color: textColor }}>takipçi</Text>
          </View>
          <View style={{ marginLeft: 24 }}>
            <Text style={{ fontFamily: "IBMPlexSansSemiBold", fontSize: 16, color: textColor }}>15</Text>
            <Text style={{ fontFamily: "IBMPlexSansRegular", fontSize: 16, color: textColor }}>takip</Text>
          </View>
        </View>

      </View>
      <Text style={{ marginTop: 16, marginLeft: 21, fontFamily: "IBMPlexSansRegular", fontSize: 16, color: textColor, marginBottom: 16 }}>Wait for it</Text>
      <GridPoll />
    </View>
  )
}
