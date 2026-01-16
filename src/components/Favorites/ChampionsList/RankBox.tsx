import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';

import { router } from 'expo-router';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface FavoriteStylistBoxProps {
  image: any;
  name: string;
  point: string;
  borderColor: string;
  textColor: string;
  rank: number;
  id: number;
}

const RankBox = ({
  image,
  name,
  point,
  borderColor,
  textColor,
  rank,
  id,
  colors,
}: FavoriteStylistBoxProps & { colors: any }) => {
  const { background } = colors;
  const { t } = useTranslation();

  const goToProfile = () => {
    router.navigate({
      pathname: "/otherProfile",
      params: { id: id },
    });
  }

  return (
    <Pressable
      onPress={goToProfile}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={`${rank}. ${name}, ${point} ${t("pts")}`}
      accessibilityHint={t("accessibility.viewProfileHint") || "Navigates to user profile"}
    >
      <View style={[styles.avatarWrapper, { borderColor }]}>
        <Image
          contentFit="cover"
          source={image}
          style={[styles.avatarImage, { borderColor: background }]}
        />
        <View style={[styles.rankBadge, { backgroundColor: borderColor }]}>
          <Text style={[styles.rankText, { color: background }]}>
            {rank}
          </Text>
        </View>
      </View>

      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[styles.nameText, { color: textColor }]}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[styles.pointText, { color: textColor }]}
      >
        {point} {t("pts")}
      </Text>
    </Pressable>
  );
};

const areEqual = (prevProps: any, nextProps: any) => {
  return (
    prevProps.id === nextProps.id &&
    prevProps.point === nextProps.point &&
    prevProps.rank === nextProps.rank &&
    prevProps.name === nextProps.name &&
    prevProps.colors === nextProps.colors
  );
};

export default memo(RankBox, areEqual);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 100,
    justifyContent: 'flex-end',
  },
  avatarWrapper: {
    borderRadius: 100,
    borderWidth: 2,
    width: 85,
    height: 85,
    marginBottom: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    borderWidth: 1,
  },
  rankBadge: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 100,
    bottom: -14,
    left: 28.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 14,
    fontFamily: 'IBMPlexSansBold',
    textAlign: 'center',
  },
  nameText: {
    fontSize: 14,
    fontFamily: 'IBMPlexSansBold',
  },
  pointText: {
    fontSize: 12,
    fontFamily: 'IBMPlexSansLight',
    marginTop: 2,
  },
});
