import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScrollToTopButton } from '@/components/buttons/ScrollToTopButton';
import { StickyPublishButton } from '@/components/buttons/StickyPublishButton';

interface HomeFloatingActionsProps {
  showScrollTop: boolean;
  onPublish: () => void;
  onScrollTop: () => void;
}

export const HomeFloatingActions: React.FC<HomeFloatingActionsProps> = ({
  showScrollTop,
  onPublish,
  onScrollTop,
}) => (
  <View style={styles.bar} pointerEvents="box-none">
    <StickyPublishButton onPress={onPublish} inline />
    <View style={styles.spacer} />
    {showScrollTop ? <ScrollToTopButton visible onPress={onScrollTop} inline /> : <View style={styles.placeholder} />}
  </View>
);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  spacer: { flex: 1 },
  placeholder: { width: 48, height: 48 },
});
