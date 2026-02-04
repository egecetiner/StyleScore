import React, { memo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MEDIA_SIZE = SCREEN_WIDTH - 32; // Same as actual poll media

// Ultra-lightweight skeleton - matches actual poll item layout
export const SkeletonItem = memo(({ bgColor }: { bgColor: string }) => (
  <View style={styles.itemContainer}>
    {/* Title bar placeholder */}
    <View style={[styles.titleBar, { backgroundColor: bgColor }]} />
    {/* Media placeholder */}
    <View style={[styles.mediaPlaceholder, { backgroundColor: bgColor }]} />
    {/* Vote buttons placeholder */}
    <View style={styles.voteButtons}>
      <View style={[styles.voteButton, { backgroundColor: bgColor }]} />
      <View style={[styles.voteButton, { backgroundColor: bgColor }]} />
    </View>
    {/* Action bar placeholder */}
    <View style={styles.actionBar}>
      <View style={[styles.actionButton, { backgroundColor: bgColor }]} />
      <View style={[styles.actionButton, { backgroundColor: bgColor }]} />
      <View style={[styles.actionButton, { backgroundColor: bgColor }]} />
    </View>
  </View>
));

SkeletonItem.displayName = 'SkeletonItem';

const styles = StyleSheet.create({
  itemContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  titleBar: {
    height: 42,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    opacity: 0.2,
  },
  mediaPlaceholder: {
    width: MEDIA_SIZE,
    height: MEDIA_SIZE,
    opacity: 0.15,
  },
  voteButtons: {
    flexDirection: 'column',
    gap: 8,
    marginTop: 8,
  },
  voteButton: {
    height: 56,
    borderRadius: 12,
    opacity: 0.15,
  },
  actionBar: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 16,
  },
  actionButton: {
    width: 50,
    height: 32,
    borderRadius: 8,
    opacity: 0.15,
  },
});

