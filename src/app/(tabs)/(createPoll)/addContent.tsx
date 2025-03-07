import { useThemeColor } from '@/hooks/useThemeColor';
import { PollType } from '@/utils/types';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import ImagesIcon from '@/assets/icons/images.svg';



export default function AddContent() {
    const background = useThemeColor('background');
    const textColor = useThemeColor('text');
    const inputBackground = useThemeColor('inputBackground');
    const borderColor = useThemeColor('borderColor');
    const buttonBackground = useThemeColor('buttonBackground');
    const buttonTextColor = useThemeColor('buttonText');
    const params = useLocalSearchParams();
    const [pollTitle, setPollTitle] = useState<string>("");
    const [media, setMedia] = useState<any[]>([]);

    return (
        <View style={[styles.container, { backgroundColor: background }]}>
            {
                params.type !== PollType.Competition ?
                    <View style={styles.pollTitleContainer}>
                        <Text style={[styles.pollTitle, { color: textColor }]}>Title</Text>
                        <TextInput
                            placeholder='Set a poll title...'
                            maxLength={50}
                            onChangeText={text => setPollTitle(text)}
                            value={pollTitle}
                            style={[styles.textInput, { color: textColor, backgroundColor: inputBackground, borderColor: borderColor }]}
                        />
                    </View> : null
            }
            <View style={styles.mediaContainer}>
                <Text style={[styles.pollTitle, { color: textColor }]}>Media</Text>
                <View
                    style={[styles.mediaContent, { backgroundColor: inputBackground, borderColor: borderColor }]}
                >
                    <ImagesIcon />
                    <Text style={styles.mediaTitle}>Touch to upload</Text>
                    <Text style={styles.mediaText}>JPG, JPEG, PNG less than 1MB</Text>
                </View>
            </View>

            <TouchableOpacity
                onPress={() => console.log("asd")}
                style={[styles.buttonContainer, { backgroundColor: buttonBackground }]}
            >
                <Text style={[styles.buttonText, { color: buttonTextColor }]}>Continue to Preview</Text>
            </TouchableOpacity>
        </View>
    );
}



const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 24
    },
    pollTitleContainer: {
        marginTop: 16
    },
    pollTitle: {
        fontFamily: 'SenBold',
        fontSize: 16,
    },
    textInput: {
        marginTop: 10,
        height: 46,
        borderRadius: 8,
        paddingLeft: 16,
        fontSize: 14,
        fontFamily: "Sen",
        borderWidth: 1
    },
    mediaContent: {
        height: 136,
        marginTop: 10,
        borderRadius: 8,
        borderWidth: 1,
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
    },
    mediaText: {
        fontFamily: "Sen",
        color: "#A3A3A3",
        marginTop: 2
    },
    mediaTitle: {
        marginTop: 12,
        fontFamily: "Sen",
        color: "#0EA5E9"
    },
    mediaContainer: {
        marginTop: 16
    },
    buttonText: {
        fontFamily: "Sen",
        fontSize: 14
    },
    buttonContainer: {
        marginTop: 24,
        marginHorizontal: 24,
        height: 48,
        borderRadius: 10,
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
    }
});

