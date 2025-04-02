import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
} from "react-native";
import FirstOnboardImage from "@/assets/images/onboard1.png";
import SecondOnboardImage from "@/assets/images/onboard2.png";
import ThirdOnboardImage from "@/assets/images/onboard3.png";
import { useTranslation } from "react-i18next";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { debounce } from "@/utils/scripts/basicScripts";

export default function Onboarding() {
  const { width } = Dimensions.get("window");

  const { t } = useTranslation();
  const router = useRouter();
  const backgroundColor = useThemeColor("background");
  const onboarding1 = useThemeColor("onboarding1");
  const onboarding2 = useThemeColor("onboarding2");
  const onboarding3 = useThemeColor("onboarding3");
  const titleColor = useThemeColor("onboardingTitleTextColor");
  const textColor = useThemeColor("onboardingTextColor");
  const buttonText = useThemeColor("buttonText");
  const buttonBackground = useThemeColor("buttonBackground");
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const slides = [
    {
      title: t("onboardTitle1"),
      text: t("onboardText1"),
      backgroundColor: onboarding1,
      image: FirstOnboardImage,
    },
    {
      title: t("onboardTitle2"),
      text: t("onboardText2"),
      backgroundColor: onboarding2,
      image: SecondOnboardImage,
    },
    {
      title: t("onboardTitle3"),
      text: t("onboardText3"),
      backgroundColor: onboarding3,
      image: ThirdOnboardImage,
    },
  ];

  const goToNext = async () => {
    if (currentIndex < slides.length - 1) {
      const newIndex = currentIndex + 1;
      scrollViewRef.current?.scrollTo({ x: newIndex * width, animated: true });
    } else {
      await AsyncStorage.setItem("isOnboarded", "true");
      router.replace("/signup");
    }
  };

  const debouncedGoToNext = useCallback(debounce(goToNext, 200), [goToNext]);

  const handleMomentumScrollEnd = useCallback((event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(newIndex);
  }, []);
  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        ref={scrollViewRef}
        showsHorizontalScrollIndicator={false}
        horizontal
        pagingEnabled
        onMomentumScrollEnd={handleMomentumScrollEnd}
        scrollEnabled={true}
        scrollEventThrottle={16}
        contentOffset={{ x: currentIndex * width, y: 0 }}
      >
        {slides.map((slide, index) => {
          return (
            <View key={index} style={{ width }}>
              <View
                style={[
                  styles.slide,
                  { backgroundColor: slide.backgroundColor },
                ]}
              >
                <Image
                  source={slide.image}
                  resizeMode="contain"
                  style={{ position: "absolute", bottom: 0, height: (Dimensions.get("window").height-352)*0.85 }}
                />
              </View>

              <View style={{ marginTop: 34, marginLeft: 30 }}>
                <Text
                  style={{
                    fontFamily: "SenBold",
                    fontSize: 40,
                    lineHeight: 56,
                    color: titleColor,
                  }}
                >
                  {slide.title}
                </Text>
                <Text
                  style={{
                    fontFamily: "Sen",
                    fontSize: 16,
                    lineHeight: 26,
                    color: textColor,
                    marginTop: 10,
                    marginRight: 60,
                  }}
                >
                  {slide.text}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={styles.buttonContainer}>
        <View style={styles.indicatorContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                {
                  backgroundColor:
                    index === currentIndex ? titleColor : textColor,
                  width: index === currentIndex ? 10 : 5,
                },
              ]}
            ></View>
          ))}
        </View>
        <TouchableOpacity
          onPress={debouncedGoToNext}
          style={{
            width: 190,
            height: 70,
            borderTopLeftRadius: 34,
            backgroundColor: buttonBackground,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{ fontFamily: "SenBold", fontSize: 18, color: buttonText }}
          >
            {currentIndex === 2 ? "Get Started" : "Next"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slide: {
    justifyContent: "center",
    alignItems: "center",
    height: Dimensions.get("window").height - 352,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    paddingLeft: 30,
    alignItems: "center",
  },
  indicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 20,
  },
  indicator: {
    marginRight: 8,
    height: 5,
    borderRadius: 5,
  },
});
