import { View, Text } from "react-native";
import ThreeDot from '@/assets/icons/three-dot.svg';
import { StyleSheet } from 'react-native';
import { TitleContainerProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const TitleContainer = ({ title, icon: Icon, hasThreeDot }: TitleContainerProps) => {
    const text = useThemeColor('text');
    const titleBackground = useThemeColor('titleBackground');
    return (
        <View style={[styles.titleContainer, { backgroundColor: titleBackground }]}>
            <Icon width={24} height={24} color={text} />
            <Text style={[styles.title, { color: text }]}>{title}</Text>
            {hasThreeDot ? <ThreeDot color={text} /> : null}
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
        fontFamily: "IBMPlexSansBold"
    }
});
