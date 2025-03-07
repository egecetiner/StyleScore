import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, View, Button, Pressable, Text } from 'react-native';



export default function VideoScreen() {

    return (
        <View style={styles.contentContainer}>
            <Text>asd</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        flex: 1,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 50,
    },
    video: {
        width: 375,
        height: 378,
    },

});
