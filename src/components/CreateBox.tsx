import { CreateBoxProps } from "@/utils/types";
import { router } from "expo-router";
import { Pressable, Text, TouchableOpacity } from "react-native";
import PollIcon from "./Polls/PollIcon";
import { routerPathnames } from "@/utils/constants/routes";

export function CreateBox({
  pollType,
  title,
  containerStyle,
  titleStyle,
  backgroundColor,
  textColor,
}: CreateBoxProps) {
  return (
    <Pressable
      style={[containerStyle, { backgroundColor }]}
      onPress={() => {
        router.push({
          pathname: routerPathnames.addContent,
          params: { type: pollType, title },
        });
      }}
    >
      <PollIcon size={70} pollType={pollType} />
      <Text style={[titleStyle, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}
