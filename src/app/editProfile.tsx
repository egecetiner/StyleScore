import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DetailsHeader from "@/components/Headers/DetailsHeader";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import ProfileActionButton from "@/components/Profiles/ProfileActionButton";

export default function EditProfile() {
    const [bio, setBio] = useState(userData.bio || "");
    const [avatar, setAvatar] = useState(userData.avatar);
    const bgColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonBackground");
    const insets = useSafeAreaInsets();

    const pickImage = async () => {
        // No permissions request is necessary for launching the image library
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            setAvatar({ uri: result.assets[0].uri });
        }
    };

    const handleSave = () => {
        try {
            // Direct mutation of mock object for demo purposes
            // @ts-ignore
            userData.bio = bio;
            // @ts-ignore
            userData.avatar = avatar;

            router.back();
        } catch (error) {
            Alert.alert("Error", "Could not save profile");
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.avatarSection}>
                    <Image
                        source={avatar}
                        style={styles.avatar}
                        contentFit="cover"
                    />
                    <TouchableOpacity onPress={pickImage} style={styles.changePhotoButton}>
                        <Text style={[styles.changePhotoText, { color: textColor }]}>
                            Fotoğrafı Değiştir
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: textColor }]}>Bio</Text>
                    <TextInput
                        style={[styles.input, { color: textColor, borderColor: useThemeColor("borderColor") }]}
                        value={bio}
                        onChangeText={setBio}
                        placeholder="Kendinden bahset..."
                        placeholderTextColor="#888"
                        multiline
                    />
                </View>

                <View style={styles.saveButtonContainer}>
                    <ProfileActionButton
                        label="Kaydet"
                        backgroundColor={buttonBg}
                        onPress={handleSave}
                        flex
                    />
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 20,
    },
    avatarSection: {
        alignItems: "center",
        marginBottom: 30,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        marginBottom: 10,
    },
    changePhotoButton: {
        padding: 10,
    },
    changePhotoText: {
        fontSize: 16,
        fontFamily: "IBMPlexSansSemiBold",
        color: "#007AFF",
    },
    inputSection: {
        marginBottom: 30,
    },
    label: {
        fontSize: 16,
        fontFamily: "IBMPlexSansSemiBold",
        marginBottom: 10,
        marginLeft: 4,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 15,
        fontSize: 16,
        fontFamily: "IBMPlexSans",
        minHeight: 100,
        textAlignVertical: "top",
    },
    saveButtonContainer: {
        marginTop: 10,
    },
});
