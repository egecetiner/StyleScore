import { memo } from 'react';
import { View, Image, Text, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { FavBoxTypes } from '@/utils/types';
import { useThemeColor } from '@/hooks/useThemeColor';
import { styles } from './FavBox.styles';
import { getBoxConfig } from './boxConfig';

const FavBox = memo(({ type }: FavBoxTypes) => {
    const text = useThemeColor('text');
    const hotFav = useThemeColor('hotColor');
    const bestFav = useThemeColor('bestColor');
    const rateFav = useThemeColor('rateColor');
    const competitionFav = useThemeColor('competitionColor');

    const pollConfig = getBoxConfig({ hotFav, bestFav, rateFav, competitionFav });
    const config = pollConfig[type];

    if (!config) return null;

    const { image, title, headerTitle, styles: typeStyles } = config;

    return (
        <Link
            href={{
                pathname: '/(tabs)/(favorites)/details',
                params: { type, title: headerTitle },
            }}
            asChild
        >
            <Pressable style={typeStyles.box}>
                <Image
                    resizeMode="contain"
                    style={typeStyles.image}
                    source={image}
                />
                <View style={styles.titleContainer}>
                    <Text style={[styles.title, { color: text }]}>{title}</Text>
                </View>
            </Pressable>
        </Link>
    );
});

export default FavBox;
