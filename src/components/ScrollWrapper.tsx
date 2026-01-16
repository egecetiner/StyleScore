import { useThemeColor } from "@/hooks/useThemeColor";
import React from "react";
import { Dimensions, StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import Background from "@/assets/icons/background.svg";

interface Props {
  children: React.ReactNode;
  scrollHeight?: number;
}

const ScrollWrapper: React.FC<Props> = ({ children, scrollHeight }) => {
  const backgroundColor = useThemeColor("background");
  const onboardBackground = useThemeColor("onboardBackground");
  const windowHeight = Dimensions.get("window").height;
  const contentHeight = 800 - windowHeight > 0 ? 750 : windowHeight;
  const marginTop = 800 - windowHeight > 0 ? -300 : -220;
  const width = Dimensions.get("window").width;

  return (
    <KeyboardAwareScrollView
      enableResetScrollToCoords={false}
      enableOnAndroid={true}
      keyboardOpeningTime={0}
      extraHeight={70}
      style={[styles.container, { backgroundColor }]}
      keyboardShouldPersistTaps="handled"
      extraScrollHeight={scrollHeight}
      contentContainerStyle={[
        styles.scrollContent,
        {
          minHeight: contentHeight,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Background
        style={{ marginTop }}
        width={width}
        height={650}
        color={onboardBackground}
      />
      {children}
    </KeyboardAwareScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});

export default ScrollWrapper;
