import React from 'react';
import { View, StyleSheet } from 'react-native';
import FavoriteStyleBox from './FavoriteStyleBox';
import RandomGirl from "@/assets/images/randomGirl.png";
import Person2 from "@/assets/images/person2.webp";
import SectionHeader from './SectionHeader';

const STYLES = [
  { image: RandomGirl, score: '8.8' },
  { image: Person2, score: '7.6' },
];

const BestStyles = ({ textColor }: { textColor: string }) => (
  <View style={styles.sectionContainer}>
    <SectionHeader title="✨  En Yüksek Puanlı Stiller" textColor={textColor} />
    <View style={styles.rowBetween}>
      {STYLES.map((style, idx) => (
        <FavoriteStyleBox
          key={idx}
          image={style.image}
          score={style.score}
          textColor={textColor}
        />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 20,
  },
  rowBetween: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 16,
  },
});

export default BestStyles; 