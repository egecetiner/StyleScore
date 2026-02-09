import React, { useState } from 'react';
import { StyleSheet, ActivityIndicator, View } from 'react-native';
import { Entypo, MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useNavigation } from 'expo-router';
import SocialButton from './SocialButton';
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import { useAuthContext } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { routerPathnames } from '@/utils/constants/routes';
import { resetToPath } from '@/utils/helpers/navigationDispatch';
import { useThemeColor } from '@/hooks/useThemeColor';

interface SocialLoginButtonsProps {
    setIsEmailLogin: (value: boolean) => void;
    continueButtonText: string;
    authType: string;
}

const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({
    setIsEmailLogin,
    continueButtonText,
    authType
}) => {
    const { t } = useTranslation();
    const { signInWithGoogle, signInWithGitHub, signInWithFacebook } = useAuthContext();
    const { showToast } = useToast();
    const navigation = useNavigation();
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [isGitHubLoading, setIsGitHubLoading] = useState(false);
    const [isFacebookLoading, setIsFacebookLoading] = useState(false);
    const continueGoogle = useThemeColor("continueGoogle");

    const handleGoogleSignIn = async () => {
        if (isGoogleLoading) return;
        setIsGoogleLoading(true);
        try {
            await signInWithGoogle();
            // Login goes to home, signup goes to lastStep
            if (authType === "login") {
                resetToPath(navigation, routerPathnames.home);
            } else {
                resetToPath(navigation, routerPathnames.lastStep);
            }
        } catch (error: any) {
            console.error("Google Sign-In error:", error);
            showToast(error.message || t("auth.errors.networkError"), {
                variant: "error",
            });
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleGitHubSignIn = async () => {
        if (isGitHubLoading) return;
        setIsGitHubLoading(true);
        try {
            await signInWithGitHub();
            // Login goes to home, signup goes to lastStep
            if (authType === "login") {
                resetToPath(navigation, routerPathnames.home);
            } else {
                resetToPath(navigation, routerPathnames.lastStep);
            }
        } catch (error: any) {
            console.error("GitHub Sign-In error:", error);
            showToast(error.message || t("auth.errors.networkError"), {
                variant: "error",
            });
        } finally {
            setIsGitHubLoading(false);
        }
    };

    const handleFacebookSignIn = async () => {
        if (isFacebookLoading) return;
        setIsFacebookLoading(true);
        try {
            await signInWithFacebook();
            // Login goes to home, signup goes to lastStep
            if (authType === "login") {
                resetToPath(navigation, routerPathnames.home);
            } else {
                resetToPath(navigation, routerPathnames.lastStep);
            }
        } catch (error: any) {
            console.error("Facebook Sign-In error:", error);
            showToast(error.message || t("auth.errors.networkError"), {
                variant: "error",
            });
        } finally {
            setIsFacebookLoading(false);
        }
    };

    const isSocialLoading = isGoogleLoading || isGitHubLoading || isFacebookLoading;

    return (
        <>
            {isGoogleLoading ? (
                <View style={[styles.loadingButton, { backgroundColor: continueGoogle }]}>
                    <ActivityIndicator size="small" color={continueButtonText} />
                </View>
            ) : (
                <SocialButton
                    onPress={handleGoogleSignIn}
                    text={t("continueGoogle")}
                    icon={GoogleIcon}
                    disabled={isSocialLoading}
                />
            )}
            <SocialButton
                onPress={() => console.log("Apple login")}
                text={t("continueApple")}
                icon={AppleIcon}
                iconColor={continueButtonText}
                iconStyle={styles.appleIcon}
                disabled={isSocialLoading}
            />
            {isFacebookLoading ? (
                <View style={[styles.loadingButton, { backgroundColor: continueGoogle }]}>
                    <ActivityIndicator size="small" color={continueButtonText} />
                </View>
            ) : (
                <SocialButton
                    onPress={handleFacebookSignIn}
                    text={t("continueFacebook")}
                    icon={() => <Entypo name="facebook" size={20} color="#1877F2" />}
                    disabled={isSocialLoading}
                />
            )}
            {isGitHubLoading ? (
                <View style={[styles.loadingButton, { backgroundColor: continueGoogle }]}>
                    <ActivityIndicator size="small" color={continueButtonText} />
                </View>
            ) : (
                <SocialButton
                    onPress={handleGitHubSignIn}
                    text={t("continueGitHub")}
                    icon={() => <Entypo name="github" size={20} color={continueButtonText} />}
                    disabled={isSocialLoading}
                />
            )}
            <SocialButton
                onPress={() => setIsEmailLogin(true)}
                text={t("continueEmail")}
                icon={() => (
                    <MaterialIcons name="email" size={20} color={continueButtonText} />
                )}
                containerStyle={{ marginBottom: 0 }}
                disabled={isSocialLoading}
            />
        </>
    );
};

const styles = StyleSheet.create({
    appleIcon: {
        marginBottom: 1.5,
    },
    loadingButton: {
        flex: 1,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
        marginHorizontal: 40,
    },
    loadingContainer: {
        justifyContent: "center",
        alignItems: "center",
    },
});

export default SocialLoginButtons;