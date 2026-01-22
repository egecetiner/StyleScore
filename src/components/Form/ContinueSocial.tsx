import React from 'react';
import { StyleSheet } from 'react-native';
import { Entypo, FontAwesome6, MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import SocialButton from './SocialButton'; // SocialButton component'inin path'ini güncelle/ AppleIcon component'inin path'ini güncelle
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";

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
    return (
        <>
            <SocialButton
                onPress={() => console.log("Google login")}
                text={t("continueGoogle")}
                icon={GoogleIcon}
            />
            <SocialButton
                onPress={() => console.log("Apple login")}
                text={t("continueApple")}
                icon={AppleIcon}
                iconColor={continueButtonText}
                iconStyle={styles.appleIcon}
            />
            <SocialButton
                onPress={() => console.log("Facebook login")}
                text={t("continueFacebook")}
                icon={() => <Entypo name="facebook" size={20} color="#1877F2" />}
            />
            <SocialButton
                onPress={() => console.log("X login")}
                text={t("continueX")}
                icon={() => (
                    <FontAwesome6
                        name="square-x-twitter"
                        size={20}
                        color={continueButtonText}
                    />
                )}
            />
            <SocialButton
                onPress={() => setIsEmailLogin(true)}
                text={t("continueEmail")}
                icon={() => (
                    <MaterialIcons name="email" size={20} color={continueButtonText} />
                )}
                containerStyle={{ marginBottom: 0 }}
            />
        </>
    );
};

const styles = StyleSheet.create({
    appleIcon: {
        marginBottom: 1.5,
    },
});

export default SocialLoginButtons;