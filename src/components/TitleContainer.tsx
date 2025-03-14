import { View, Text } from "react-native";
import ThreeDot from "@/assets/icons/three-dot.svg";
import { StyleSheet } from "react-native";
import { TitleContainerProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollIcon from "./Polls/PollIcon";
import { Pressable } from "react-native-gesture-handler";

const TitleContainer = ({
  title,
  pollType,
  openPollSettings,
}: TitleContainerProps) => {
  const text = useThemeColor("text");
  const titleBackground = useThemeColor("titleBackground");
  return (
    <View style={[styles.titleContainer, { backgroundColor: titleBackground }]}>
      <PollIcon pollType={pollType} size={24} />
      <Text style={[styles.title, { color: text }]}>{title}</Text>
      <Pressable disabled={!openPollSettings} onPress={openPollSettings} style={styles.threeDotContainer}>
        <ThreeDot color={text} />
      </Pressable>
    </View>
  );
};

export default TitleContainer;

const styles = StyleSheet.create({
  titleContainer: {
    paddingLeft: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    paddingVertical: 9,
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginLeft: 12,
    fontFamily: "IBMPlexSansBold",
  },
  threeDotContainer: {
    height: "100%",
    paddingRight: 16,
    paddingLeft: 12,
    paddingVertical: 9,
    maxHeight: 42,
    justifyContent: "center",
  },
});
