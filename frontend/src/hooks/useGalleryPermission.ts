import { Alert, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';

export const useGalleryPermission = () => {
    const { t } = useTranslation();

    const showPermissionAlert = () => {
        Alert.alert(
            t('galleryPermissionTitle'),
            t('galleryPermissionMessage'),
            [
                { text: t('cancel'), style: 'cancel' },
                { text: t('goToSettings'), onPress: () => Linking.openSettings() },
            ]
        );
    };

    return { showPermissionAlert };
};
