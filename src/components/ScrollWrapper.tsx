import { useThemeColor } from "@/hooks/useThemeColor";
import React from "react";
import { Dimensions, StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Background from "@/assets/icons/background.svg";

interface Props {
  children: React.ReactNode;
}

const ScrollWrapper: React.FC<Props> = ({ children }) => {
  const backgroundColor = useThemeColor("background");
  const onboardBackground = useThemeColor("onboardBackground");
  const windowHeight = Dimensions.get("window").height;
  const contentHeight = 800 - windowHeight > 0 ? 750 : windowHeight;
  const marginTop = 800 - windowHeight > 0 ? -300 : -220;
  const width = Dimensions.get("window").width;

  // Standard bottomOffset: 40 for forms without toolbar, 62 with toolbar (as per Expo docs)
  const bottomOffset = 160

  return (
    <>
      <KeyboardAwareScrollView
        bottomOffset={bottomOffset}
        style={[styles.container, { backgroundColor }]}
        keyboardShouldPersistTaps="handled"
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
    </>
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
