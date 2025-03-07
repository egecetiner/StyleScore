import { Stack } from 'expo-router';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import BackIcon from '@/assets/icons/back.svg';
import { router } from "expo-router";
import { useThemeColor } from '@/hooks/useThemeColor';
import { styles } from './createPoll.styles';

export default function CreatePollRouter() {
    const textColor = useThemeColor('text');
    const borderColor = useThemeColor('borderColor');
    const Header = () => (
        <View style={[styles.header, { borderColor: borderColor }]}>
            <Text style={[styles.headerText, { color: textColor }]}>Create a poll</Text>
        </View>
    );

    const DetailsHeader = ({ title }: { title: string }) => (
        <View style={[styles.header, styles.detailsHeader, { borderColor: borderColor }]}>
            <Pressable
                onPress={() => router.back()}
                style={styles.backButton}>
                <BackIcon color={textColor} />
            </Pressable>
            <Text style={[styles.semiHeaderText, { color: textColor }]}>{title}</Text>
        </View>
    );

    return (
        <Stack>
            <Stack.Screen name="createPoll" options={{
                header: () => {
                    return (
                        <Header />
                    )
                },
            }} />
            <Stack.Screen name="addContent" options={{
                header: (props) => {
                    return (
                        <DetailsHeader title={props?.route?.params?.title} />
                    )
                },
            }} />

            <Stack.Screen name="preview" options={{
                header: (props) => {
                    return (
                        <DetailsHeader title={"Preview"} />
                    )
                },
            }} />
        </Stack>
    );
}
