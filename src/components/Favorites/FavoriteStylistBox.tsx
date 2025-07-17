import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { useThemeColor } from '@/hooks/useThemeColor';

interface FavoriteStylistBoxProps {
  image: any;
  name: string;
  point: string;
  borderColor: string;
  textColor: string;
}

const FavoriteStylistBox = ({ image, name, point, borderColor, textColor }: FavoriteStylistBoxProps) => {
  const background = useThemeColor("background");
  return (
    <View style={{ alignItems: 'center', width: 100, justifyContent: 'flex-end' }}>
      <View style={{ borderRadius: 100, borderWidth: 2, borderColor, width: 85, height: 85, marginBottom: 4 }}>
        <Image contentFit="cover" style={{ width: '100%', height: '100%', borderRadius: 100, borderWidth: 1, borderColor: background }} source={image} />
      </View>
      <Text numberOfLines={1} ellipsizeMode="tail" style={{ fontSize: 14, fontFamily: 'IBMPlexSansBold', color: textColor }}>{name}</Text>
      <Text numberOfLines={1} ellipsizeMode="tail" style={{ fontSize: 12, fontFamily: 'IBMPlexSansLight', color: textColor, marginTop: 2 }}>{point} Puan</Text>
    </View>
  );
};

export default FavoriteStylistBox; 