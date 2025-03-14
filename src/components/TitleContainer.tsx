import { View, Text } from "react-native";
import ThreeDot from '@/assets/icons/three-dot.svg';
import { StyleSheet } from 'react-native';
import { TitleContainerProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollIcon from "./Polls/PollIcon";

const TitleContainer = ({ title, pollType }: TitleContainerProps) => {
    const text = useThemeColor('text');
    const titleBackground = useThemeColor('titleBackground');
    return (
        <View style={[styles.titleContainer, { backgroundColor: titleBackground }]}>
            <PollIcon pollType={pollType} size={24} />
            <Text style={[styles.title, { color: text }]}>{title}</Text>
           <ThreeDot color={text} /> 
        </View>
    )
}

export default TitleContainer;

const styles = StyleSheet.create({
    titleContainer: {
        paddingVertical: 9,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
    },
    title: {
        fontSize: 16,
        fontWeight: "bold",
        flex: 1,
        marginLeft: 12,
        marginRight: 12,
        fontFamily: "IBMPlexSansBold"
    }
});
