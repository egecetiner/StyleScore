import { View, Text, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useState, useRef, useMemo } from "react";
import { Image } from "expo-image";
import ImageCropPicker from 'react-native-image-crop-picker';
import { convertAvatarToWebP } from '@/utils/imageUtils';
import * as FileSystem from "expo-file-system/legacy";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuthContext } from "@/context/AuthContext";
import ProfileActionButton from "@/components/Profiles/ProfileActionButton";
import { useTranslation } from "react-i18next";
import { useToast } from "@/context/ToastContext";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { uploadAvatar, checkUsernameAvailability } from "@/api/client";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import { useGalleryPermission } from "@/hooks/useGalleryPermission";

// Debounce helper
const debounce = <T extends (...args: any[]) => any>(fn: T, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: Parameters<T>): Promise<ReturnType<T>> => {
        return new Promise((resolve) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => resolve(fn(...args)), delay);
        });
    };
};

export default function EditProfileComponent() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { showPermissionAlert } = useGalleryPermission();
    const { userData, updateUserStatus } = useAuthContext();

    const [bio, setBio] = useState(userData?.bio || "");
    const [username, setUsername] = useState(userData?.username || "");
    const [avatar, setAvatar] = useState<string | null>(userData?.avatarUrl || null);
    const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [usernameError, setUsernameError] = useState<string | null>(null);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);

    const bgColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");
    const buttonBg = useThemeColor("rateButtonColor");
    const errorColor = "#E74C4C";
    const disabledColor = useThemeColor("buttonDisabledText");

    const BIO_MAX_LENGTH = 150;
    const USERNAME_MIN_LENGTH = 3;
    const USERNAME_MAX_LENGTH = 20;

    // Calculate if username can be changed (not changed within 7 days)
    const usernameChangeInfo = useMemo(() => {
        if (!userData?.usernameChangedAt) {
            return { canChange: true, daysRemaining: 0 };
        }
        const daysSinceChange = Math.floor(
            (Date.now() - new Date(userData.usernameChangedAt).getTime()) / (1000 * 60 * 60 * 24)
        );
        const canChange = daysSinceChange >= 7;
        const daysRemaining = canChange ? 0 : 7 - daysSinceChange;
        return { canChange, daysRemaining };
    }, [userData?.usernameChangedAt]);

    // Debounced username availability check (500ms delay)
    const debouncedCheckAvailability = useRef(
        debounce(checkUsernameAvailability, 500)
    ).current;

    const validateUsername = async (value: string, submiting: boolean = false): Promise<string | null> => {
        if (!value || value.trim() === "") {
            return t("auth.nicknameRequired");
        }
        if (value.length < USERNAME_MIN_LENGTH) {
            return t("auth.nicknameTooShort");
        }
        if (value.length > USERNAME_MAX_LENGTH) {
            return t("auth.nicknameTooLong");
        }
        // Only allow letters, numbers, and underscores
        if (!/^[a-zA-Z0-9_]+$/.test(value)) {
            return t("auth.usernameInvalidChars");
        }

        // Skip availability check if username hasn't changed
        if (value.toLowerCase() === userData?.username?.toLowerCase()) {
            return null;
        }

        // Check availability from backend with debounce
        try {
            !submiting && setIsCheckingUsername(true);
            const isAvailable = await debouncedCheckAvailability(value);
            if (!isAvailable) {
                return t("auth.nicknameAlreadyTaken");
            }
        } catch (error) {
            console.warn("Username availability check failed:", error);
            return "Network error checking username availability.";
        } finally {
            !submiting && setIsCheckingUsername(false);
        }
        return null;
    };

    const handleUsernameChange = async (value: string) => {
        setUsername(value);
        setUsernameError(null);

        if (value.length >= USERNAME_MIN_LENGTH) {
            const error = await validateUsername(value, false);
            setUsernameError(error);
        }
    };

    const pickImage = async () => {
        try {
            const image = await ImageCropPicker.openPicker({
                mediaType: 'photo',
                cropping: true,
                width: 720,
                height: 720, // 1:1 aspect ratio
                cropperChooseText: t('select'),
                cropperCancelText: t('cancel'),
                compressImageQuality: 1,
            });

            // Convert to WebP
            const webpUri = await convertAvatarToWebP(image.path);

            setAvatar(webpUri);
            setNewAvatarUri(webpUri);
        } catch (error: any) {
            if (error?.code === 'E_PICKER_CANCELLED') return;
            if (error?.code === 'E_NO_LIBRARY_PERMISSION') {
                showPermissionAlert();
                return;
            }
            console.error('Image picker error:', error);
        }
    };

    const handleSave = async () => {
        if (isLoading) return;

        // Validate username before saving if it changed
        if (username !== userData?.username) {
            if (!usernameChangeInfo.canChange) {
                showToast(t("usernameChangeWait", { days: usernameChangeInfo.daysRemaining }), { variant: "error" });
                return;
            }
            const error = await validateUsername(username, true);
            if (error) {
                setUsernameError(error);
                return;
            }
        }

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

            // Prepare update payload
            const updatePayload: {
                bio?: string;
                avatarUrl?: string | null;
                username?: string;
            } = {
                bio: bio.trim() || undefined,
                avatarUrl: avatar === null ? null : (avatarUrl || undefined),
            };

            // Only include username if it changed
            if (username !== userData?.username) {
                updatePayload.username = username;
            }

            // Update user profile
            await updateUserStatus(updatePayload);

            showToast(t("profileUpdated") || "Profile updated successfully", { variant: "success" });
            router.back();
        } catch (error: any) {
            console.error("Failed to save profile:", error);
            console.error("Error message:", error.message);

            // Check if it's a username change limit error
            if (error.message?.includes("once per week")) {
                showToast(t("usernameChangeLimit"), { variant: "error" });
            } else {
                showToast(error.message || t("saveProfileError") || "Failed to save profile", { variant: "error" });
            }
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

    const hasUsernameError = !!usernameError;

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <Stack.Screen
                options={{
                    header: () => <DetailsHeader title={t("detailsEditProfile")} />,
                }}
            />
            <KeyboardAwareScrollView
                contentContainerStyle={styles.content}
                bottomOffset={400}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >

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

                {/* Username Section */}
                <View style={styles.inputContainer}>
                    <View style={styles.labelRow}>
                        <Text style={[styles.label, { color: textColor }]}>{t("username")}</Text>
                        {isCheckingUsername && (
                            <ActivityIndicator size="small" color={textColor} />
                        )}
                    </View>

                    <TextInput
                        style={[
                            styles.usernameInput,
                            {
                                color: usernameChangeInfo.canChange ? textColor : disabledColor,
                                borderColor: hasUsernameError ? errorColor : borderColor,
                                backgroundColor: bgColor
                            }
                        ]}
                        value={username}
                        onChangeText={handleUsernameChange}
                        placeholder={t("auth.nicknamePlaceholder")}
                        placeholderTextColor="#888"
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!isLoading && usernameChangeInfo.canChange}
                        maxLength={20}
                    />

                    {hasUsernameError && (
                        <Text style={[styles.errorText, { color: errorColor }]}>{usernameError}</Text>
                    )}

                    {!usernameChangeInfo.canChange && (
                        <Text style={[styles.helperText, { color: disabledColor }]}>
                            {t("usernameChangeWait", { days: usernameChangeInfo.daysRemaining })}
                        </Text>
                    )}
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

            </KeyboardAwareScrollView>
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
        marginBottom: 20,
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
    usernameInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        height: 48,
    },
    helperText: {
        marginTop: 8,
        fontSize: 13,
        color: '#888',
        fontFamily: "ibmplexsans-regular",
        paddingHorizontal: 4,
    },
    errorText: {
        marginTop: 6,
        fontSize: 12,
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
