import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useTranslation } from 'react-i18next';

interface FavoriteStylistBoxProps {
  image: any;
  name: string;
  point: string;
  borderColor: string;
}

const FavoriteStylistBox = ({ image, name, point, borderColor }: FavoriteStylistBoxProps) => {
  const { t } = useTranslation();
  const background = useThemeColor("background");
  const textColor = useThemeColor('text');
  return (
    <View style={styles.container}>
      <View style={[styles.avatarWrapper, { borderColor }]}>
        <Image
          contentFit="cover"
          source={image}
          style={[styles.avatarImage, { borderColor: background }]}
        />
      </View>

      <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.nameText, { color: textColor }]}>
        {name}
      </Text>
      <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.pointText, { color: textColor }]}>
        {point} {t("pts")}
      </Text>
    </View>
  );
};

export default FavoriteStylistBox;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 100,
    justifyContent: 'flex-end',
  },
  avatarWrapper: {
    borderRadius: 100,
    borderWidth: 3,
    borderStyle: 'dotted', // ⬅️ dot border
    width: 85,
    height: 85,
    marginBottom: 4,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    borderWidth: 2,
  },
  nameText: {
    fontSize: 14,
    fontFamily: 'ibmplexsans-bold',
  },
  pointText: {
    fontSize: 12,
    fontFamily: 'ibmplexsans-regular',
    marginTop: 2,
  },
});
