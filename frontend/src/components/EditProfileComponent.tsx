import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuthContext } from "@/context/AuthContext";
import ProfileActionButton from "@/components/Profiles/ProfileActionButton";
import { useTranslation } from "react-i18next";
import { useToast } from "@/context/ToastContext";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { uploadAvatar } from "@/api/client";
import DetailsHeader from "@/components/Headers/DetailsHeader";

export default function EditProfileComponent() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { userData, updateUserStatus } = useAuthContext();

    const [bio, setBio] = useState(userData?.bio || "");
    const [avatar, setAvatar] = useState<string | null>(userData?.avatarUrl || null);
    const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const bgColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");
    const buttonBg = useThemeColor("rateColor");

    const BIO_MAX_LENGTH = 150;

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            const uri = result.assets[0].uri;
            setAvatar(uri);
            setNewAvatarUri(uri);
        }
    };

    const handleSave = async () => {
        if (isLoading) return;

        setIsLoading(true);
        try {
            let avatarUrl = userData?.avatarUrl;

            // If user selected a new avatar, upload it first
            if (newAvatarUri) {
                // Convert image to base64
                const base64 = await FileSystem.readAsStringAsync(newAvatarUri, {
                    encoding: FileSystem.EncodingType.Base64,
                });

                // Get mime type from uri
                const extension = newAvatarUri.split('.').pop()?.toLowerCase() || 'jpeg';
                const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';
                const base64Image = `data:${mimeType};base64,${base64}`;

                console.log('Uploading avatar, base64 length:', base64Image.length);

                // Upload to server
                const uploadResult = await uploadAvatar(base64Image);
                avatarUrl = uploadResult.url;
                console.log('Avatar uploaded successfully:', avatarUrl);
            }

            // Update user profile
            await updateUserStatus({
                bio: bio.trim() || undefined,
                avatarUrl: avatar === null ? null : (avatarUrl || undefined),
            });

            showToast(t("profileUpdated") || "Profile updated successfully", { variant: "success" });
            router.back();
        } catch (error: any) {
            console.error("Failed to save profile:", error);
            console.error("Error message:", error.message);
            showToast(error.message || t("saveProfileError") || "Failed to save profile", { variant: "error" });
        } finally {
            setIsLoading(false);
        }
    };

    const getAvatarSource = () => {
        if (avatar) {
            return { uri: avatar };
        }
        return BlankProfile;
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <Stack.Screen
                options={{
                    header: () => <DetailsHeader title={t("detailsEditProfile")} />,
                }}
            />
            <ScrollView contentContainerStyle={styles.content}>

                {/* Avatar Section */}
                <View style={styles.avatarContainer}>
                    <TouchableOpacity onPress={pickImage} activeOpacity={0.8} disabled={isLoading}>
                        <View style={styles.avatarWrapper}>
                            <Image
                                source={getAvatarSource()}
                                style={[styles.avatar, { borderColor }]}
                                contentFit="cover"
                            />
                            <View style={[styles.cameraIconContainer, { backgroundColor: "#343638", borderColor: bgColor }]}>
                                <Ionicons name="camera" size={20} color="#FFF" />
                            </View>
                        </View>
                    </TouchableOpacity>
                    <View style={styles.photoButtons}>
                        <TouchableOpacity onPress={pickImage} disabled={isLoading}>
                            <Text style={[styles.changePhotoText, { color: textColor }]}>{t("changePhoto")}</Text>
                        </TouchableOpacity>
                        {avatar && (
                            <>
                                <Text style={[styles.photoButtonSeparator, { color: textColor }]}>|</Text>
                                <TouchableOpacity onPress={() => {
                                    setAvatar(null);
                                    setNewAvatarUri(null);
                                }} disabled={isLoading}>
                                    <Text style={[styles.removePhotoText, { color: "#de7979ff" }]}>{t("removePhoto")}</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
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
                        editable={!isLoading}
                    />
                    <Text style={styles.helperText}>
                        {t("bioHelper")}
                    </Text>
                </View>

                <View style={styles.saveButtonContainer}>
                    {isLoading ? (
                        <View style={[styles.loadingButton, { backgroundColor: buttonBg }]}>
                            <ActivityIndicator color="#FFF" />
                        </View>
                    ) : (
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
                    )}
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
    photoButtonSeparator: {
        fontSize: 15,
        marginHorizontal: 10,
        opacity: 0.5,
    },
    removePhotoText: {
        fontSize: 15,
        fontFamily: "ibmplexsans-semibold",
    },
    photoButtons: {
        flexDirection: "row",
        alignItems: "center",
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
    loadingButton: {
        height: 48,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
