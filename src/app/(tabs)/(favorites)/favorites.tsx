import { useThemeColor } from '@/hooks/useThemeColor';
import { View, Text, ScrollView } from 'react-native';
import { Image } from "expo-image";
import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import Person3 from "@/assets/images/person3.webp";
import Person4 from "@/assets/images/person4.webp";

const Favorites = () => {
    const onboarding1 = useThemeColor("onboarding1");
    const onboarding2 = useThemeColor("onboarding2");
    const onboarding3 = useThemeColor("onboarding3");
    const background = useThemeColor("background");
    const text = useThemeColor("text");
    const onboardingTextColor = useThemeColor("onboardingTextColor");
    return (
        <ScrollView style={{ backgroundColor: background, flex: 1, paddingTop: 60 }}>
            <View style={{ marginTop: 24 }}>
                <Text style={{ marginLeft: 24, fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>En İyi Stilistler</Text>
                <View style={{ marginTop: 16, marginLeft: 40, borderTopLeftRadius: 16, borderBottomLeftRadius: 16, height: 170, backgroundColor: onboarding1, alignItems: "center", justifyContent: "space-evenly", flexDirection: "row" }}>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 100, height: 100, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={RandomGirl} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>egectnr</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person2} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>asddas1123</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person1} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>oguzhan_kocmar</Text>
                    </View>

                </View>
            </View>
            <View style={{ marginTop: 24 }}>
                <Text style={{ marginLeft: 24, fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>En Yüksek Puanlı Stiller</Text>
                <View style={{ marginTop: 16, marginRight: 40, borderTopRightRadius: 16, borderBottomRightRadius: 16, height: 170, backgroundColor: onboarding2, alignItems: "center", justifyContent: "space-evenly", flexDirection: "row" }}>

                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person2} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626"}}>asddas1123</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person1} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium",color: "#262626" }}>oguzhan_kocmar</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 100, height: 100, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={RandomGirl} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>egectnr</Text>
                    </View>
                </View>
            </View>
            <View style={{ marginTop: 24 }}>
                <Text style={{ marginLeft: 24, fontSize: 24, fontFamily: "IBMPlexSansBold", color: text }}>Yarışma Şampiyonası</Text>
                <View style={{ marginTop: 16, marginLeft: 40, borderTopLeftRadius: 16, borderBottomLeftRadius: 16, height: 170, backgroundColor: onboarding3, alignItems: "center", justifyContent: "space-evenly", flexDirection: "row" }}>

                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 100, height: 100, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={RandomGirl} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>egectnr</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person2} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>asddas1123</Text>
                    </View>
                    <View style={{ alignItems: "center", height: 130, justifyContent: "flex-end" }}>
                        <Image contentFit="cover" style={{
                            width: 80, height: 80, borderRadius: 100, borderWidth: 1, borderColor: onboardingTextColor, marginBottom: 12
                        }} source={Person1} />
                        <Text style={{ fontSize: 14, fontFamily: "IBMPlexSansMedium", color: "#262626" }}>oguzhan_kocmar</Text>
                    </View>

                </View>
            </View>
        </ScrollView>

    )
};

export default Favorites;
