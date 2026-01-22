import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useRef, useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FirstOnboardImage from "@/assets/images/onboard1.webp";
import SecondOnboardImage from "@/assets/images/onboard2.webp";
import ThirdOnboardImage from "@/assets/images/onboard3.webp";
import FirstOnboardImageDark from "@/assets/images/onboard1dark.webp";
import SecondOnboardImageDark from "@/assets/images/onboard2dark.webp";
import ThirdOnboardImageDark from "@/assets/images/onboard3dark.webp";
import { useTranslation } from "react-i18next";
import { useNavigation } from "expo-router";
import { debounce } from "@/utils/scripts/basicScripts";
import { styles } from "./Onboarding.styles";
import { routerPathnames } from "@/utils/constants/routes";
import { useColorScheme } from "react-native";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width, height } = Dimensions.get("window");

export default function Onboarding() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const backgroundColor = useThemeColor("background");
  const onboarding1 = useThemeColor("onboarding1");
  const onboarding2 = useThemeColor("onboarding2");
  const onboarding3 = useThemeColor("onboarding3");
  const titleColor = useThemeColor("onboardingTitleTextColor");
  const textColor = useThemeColor("onboardingTextColor");
  const buttonText = useThemeColor("buttonText");
  const buttonBackground = useThemeColor("buttonBackground");

  const isDark = colorScheme === "dark";
  const insets = useSafeAreaInsets();

  // On Android with edge-to-edge:
  // - 3-button navigation: insets.bottom ~47px → add padding
  // - Gesture navigation: insets.bottom ~16px → no padding (button flush to bottom)
  // Threshold: 30px to distinguish between them
  const buttonContainerPadding = Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom : 0;

  const slides = [
    {
      title: t("onboardTitle1"),
      text: t("onboardText1"),
      backgroundColor: onboarding1,
      image: isDark ? FirstOnboardImageDark : FirstOnboardImage,
    },
    {
      title: t("onboardTitle2"),
      text: t("onboardText2"),
      backgroundColor: onboarding2,
      image: isDark ? SecondOnboardImageDark : SecondOnboardImage,
    },
    {
      title: t("onboardTitle3"),
      text: t("onboardText3"),
      backgroundColor: onboarding3,
      image: isDark ? ThirdOnboardImageDark : ThirdOnboardImage,
    },
  ];

  /* eslint-disable react-hooks/exhaustive-deps */
  const goToNext = useCallback(async () => {
    if (currentIndex < slides.length - 1) {
      scrollViewRef.current?.scrollTo({ x: (currentIndex + 1) * width, animated: true });
    } else {
      await AsyncStorage.setItem("isOnboarded", "true");
      resetToPath(navigation, routerPathnames.signup);
    }
  }, [currentIndex, slides.length, navigation]);

  const debouncedGoToNext = useMemo(() => debounce(goToNext, 200), [goToNext]);

  const handleMomentumScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(newIndex);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      >
        {slides.map((slide, index) => (
          <View key={index} style={styles.slideContainer}>
            <View style={[styles.slide, { backgroundColor: slide.backgroundColor }]}>
              <Image
                source={slide.image}
                resizeMode="contain"
                style={[styles.image, { height: (height - 352) * 0.85 }]}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.title, { color: titleColor }]}>{slide.title}</Text>
              <Text style={[styles.description, { color: textColor }]}>{slide.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.buttonContainer, { paddingBottom: buttonContainerPadding }]}>
        <View style={styles.indicatorContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                index === currentIndex ? styles.activeIndicator : styles.inactiveIndicator,
                {
                  backgroundColor: index === currentIndex ? titleColor : textColor,
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={debouncedGoToNext}
          style={[styles.button, { backgroundColor: buttonBackground }]}
        >
          <Text style={[styles.buttonText, { color: buttonText }]}>
            {currentIndex === slides.length - 1 ? "Get Started" : "Next"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}


