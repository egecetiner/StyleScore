import { View, StyleSheet } from 'react-native';
import RightArrow from "@/assets/icons/right-arrow.svg";
import { Text } from 'react-native';

const SectionHeader = ({ title, textColor }: { title: string; textColor: string }) => (
    <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
        <RightArrow color={textColor} />
    </View>
);

const styles = StyleSheet.create({
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginHorizontal: 24,
    },
    sectionTitle: {
        fontSize: 24,
        fontFamily: 'IBMPlexSansSemiBold',
    }
});

export default SectionHeader; 