import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import ProfileActionButton from "@/components/Profiles/ProfileActionButton";
import { useTranslation } from "react-i18next";
import { useToast } from "@/context/ToastContext";
import BlankProfile from "@/assets/images/blank-profile.png";

export default function EditProfile() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const [bio, setBio] = useState(userData.bio || "");
    const [avatar, setAvatar] = useState(userData.avatar || null);
    const bgColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");
    const buttonBg = useThemeColor("rateColor");

    const BIO_MAX_LENGTH = 150;

    const pickImage = async () => {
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
            // @ts-ignore
            userData.bio = bio;
            // @ts-ignore
            userData.avatar = avatar;
            router.back();
        } catch {
            showToast(t("saveProfileError"), { variant: "error" });
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <ScrollView contentContainerStyle={styles.content}>

                {/* Avatar Section */}
                <View style={styles.avatarContainer}>
                    <TouchableOpacity onPress={pickImage} activeOpacity={0.8}>
                        <View style={styles.avatarWrapper}>
                            <Image
                                source={avatar || BlankProfile}
                                style={[styles.avatar, { borderColor }]}
                                contentFit="cover"
                            />
                            <View style={[styles.cameraIconContainer, { backgroundColor: "#343638", borderColor: bgColor }]}>
                                <Ionicons name="camera" size={20} color="#FFF" />
                            </View>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={pickImage}>
                        <Text style={[styles.changePhotoText, { color: textColor }]}>{t("changePhoto")}</Text>
                    </TouchableOpacity>
                </View>

                {/* Bio Section */}
                <View style={styles.inputContainer}>
                    <View style={styles.labelRow}>
                        <Text style={[styles.label, { color: textColor }]}>{t("bio")}</Text>
                        <Text style={[styles.counter, { color: textColor }]}>{bio.length}/{BIO_MAX_LENGTH}</Text>
                    </View>

                    <TextInput
                        style={[
                            styles.input,
                            {
                                color: textColor,
                                borderColor: borderColor,
                                backgroundColor: bgColor
                            }
                        ]}
                        value={bio}
                        onChangeText={(text) => setBio(text.slice(0, BIO_MAX_LENGTH))}
                        placeholder={t("bioPlaceholder")}
                        placeholderTextColor="#888"
                        multiline
                        textAlignVertical="top"
                    />
                    <Text style={styles.helperText}>
                        {t("bioHelper")}
                    </Text>
                </View>

                <View style={styles.saveButtonContainer}>
                    <ProfileActionButton
                        label={t("save")}
                        backgroundColor={buttonBg}
                        onPress={handleSave}
                        flex
                        containerStyle={{
                            height: 48,
                            borderRadius: 10,
                            justifyContent: "center",
                            alignItems: "center",
                            marginTop: 0
                        }}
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
        alignItems: 'center',
    },
    avatarContainer: {
        alignItems: "center",
        marginBottom: 30,
        marginTop: 10,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 1,
    },
    cameraIconContainer: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
    },
    changePhotoText: {
        fontSize: 15,
        fontFamily: "ibmplexsans-semibold",
        opacity: 0.8,
    },
    inputContainer: {
        width: '100%',
        marginBottom: 30,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    label: {
        fontSize: 14,
        fontFamily: "ibmplexsans-semibold",
        opacity: 0.8,
    },
    counter: {
        fontSize: 12,
        fontFamily: "ibmplexsans-regular",
        opacity: 0.5,
    },
    input: {
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        minHeight: 120,
        lineHeight: 24,
    },
    helperText: {
        marginTop: 8,
        fontSize: 13,
        color: '#888',
        fontFamily: "ibmplexsans-regular",
        paddingHorizontal: 4,
    },
    saveButtonContainer: {
        width: '100%',
        marginTop: 10,
    },
});
