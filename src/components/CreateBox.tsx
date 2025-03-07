import { PollType } from "@/utils/types";
import { Link } from "expo-router";
import { Pressable, Text } from "react-native";

export function CreateBox({
    pollType,
    title,
    containerStyle,
    Icon,
    iconProps,
    titleStyle,
    backgroundColor,
    textColor,
}: {
    pollType: PollType;
    title: string;
    containerStyle: any;
    Icon: React.FC<any>;
    iconProps?: object;
    titleStyle: any;
    backgroundColor: string;
    textColor: string;
}) {
    return (
        <Link
            style={[containerStyle, { backgroundColor }]}
            href={{
                pathname: '/(tabs)/(createPoll)/addContent',
                params: { type: pollType, title },
            }}
            asChild
        >
            <Pressable>
                <Icon {...iconProps} />
                <Text style={[titleStyle, { color: textColor }]}>{title}</Text>
            </Pressable>
        </Link>
    );
}