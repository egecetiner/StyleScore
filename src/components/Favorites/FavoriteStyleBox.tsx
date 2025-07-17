import { View, Text, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import React from 'react';

interface FavoriteStyleBoxProps {
  image: any;
  score: string;
  textColor: string;
}

const FavoriteStyleBox = ({ image, score, textColor }: FavoriteStyleBoxProps) => (
  <View style={{ alignItems: 'center', justifyContent: 'flex-end' }}>
    <Image contentFit="cover" style={{ height: 200, width: (Dimensions.get('window').width - 63) / 2, borderRadius: 10 }} source={image} />
    <BlurView
      intensity={100}
      tint={"extraLight"}
      style={{ height: 25, width: 35, alignItems: 'center', justifyContent: 'center', position: 'absolute', borderTopRightRadius: 8, borderBottomLeftRadius: 8, left: 0, bottom: 0, zIndex: 10, overflow: 'hidden' }}
    >
      <Text style={{ fontSize: 12, fontFamily: 'IBMPlexSansBold', color: "black" }}>{score}</Text>
    </BlurView>
  </View>
);

export default FavoriteStyleBox; 