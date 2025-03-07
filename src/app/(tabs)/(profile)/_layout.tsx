import { Stack } from 'expo-router';
import { View, Text, StyleSheet, Pressable, useColorScheme } from 'react-native';
import FilterIcon from '@/assets/icons/filter.svg';
import BackIcon from '@/assets/icons/back.svg';
import { router } from "expo-router";
import { useThemeColor } from '@/hooks/useThemeColor';

export default function FavoritesRouter() {
    const textColor = useThemeColor('text');
    const borderColor = useThemeColor('borderColor');
    const Header = () => (
        <View style={[styles.header, { borderColor: borderColor }]}>
            <Text style={[styles.headerText, { color: textColor }]}>Profile</Text>
        </View>
    );

    const DetailsHeader = ({ title }: { title: string }) => (
        <View style={[styles.header, styles.detailsHeader, { borderColor: borderColor }]}>
            <View style={styles.detailsHeaderLeft}>
                <Pressable
                    onPress={() => router.back()}
                    style={styles.backButton}>
                    <BackIcon color={textColor} />
                </Pressable>
                <Text style={[styles.semiHeaderText, { color: textColor }]}>{title}</Text>
            </View>
            <FilterIcon color={textColor} />
        </View>
    );

    return (
        <Stack>
            <Stack.Screen name="profile" options={{
                header: () => {
                    return (
                        <Header />
                    )
                },
            }} />
            <Stack.Screen name="myPolls" options={{
                header: (props) => {
                    return (
                        <DetailsHeader title={props?.route?.params?.title} />
                    )
                },
            }} />
            <Stack.Screen name="changePassword" options={{
                header: (props) => {
                    return (
                        <DetailsHeader title={props?.route?.params?.title} />
                    )
                },
            }} />
            <Stack.Screen name="changeLanguage" options={{
                header: (props) => {
                    return (
                        <DetailsHeader title={props?.route?.params?.title} />
                    )
                },
            }} />
        </Stack>
    );
}

const styles = StyleSheet.create({
    header: {
        display: 'flex',
        flexDirection: 'row',
        marginTop: 50,
        paddingLeft: 21,
        paddingBottom: 10,
        paddingRight: 12,
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    headerText: {
        paddingTop: 5,
        fontSize: 30,
        lineHeight: 30,
        fontFamily: 'IBMPlexSansSemiBold',
    },
    semiHeaderText: {
        fontSize: 25,
        lineHeight: 30,
        fontFamily: 'IBMPlexSansSemiBold',
    },
    detailsHeader: {
        paddingTop: 5,
        paddingLeft: 0,
    },
    detailsHeaderLeft: {
        flexDirection: "row",
        display: "flex",
        alignItems: "center",
    },
    backButton: {
        width: 55,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },
});
