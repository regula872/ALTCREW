import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, borders, spacing } from '../../theme/headliner';

export interface ListGroupProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const ListGroup: React.FC<ListGroupProps> = ({ children, style }) => {
  return <View style={[styles.container, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cream,
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: spacing.gutter,
  },
});

export default ListGroup;
