import { CreateBoxProps } from "@/utils/types";
import { Link } from "expo-router";
import { Text, TouchableOpacity } from "react-native";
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
    <Link
      style={[containerStyle, { backgroundColor }]}
      href={{
        pathname: routerPathnames.addContent,
        params: { type: pollType, title },
      }}
      asChild
    >
      <TouchableOpacity activeOpacity={1}>
        <PollIcon size={70} pollType={pollType} />
        <Text style={[titleStyle, { color: textColor }]}>{title}</Text>
      </TouchableOpacity>
    </Link>
  );
}
