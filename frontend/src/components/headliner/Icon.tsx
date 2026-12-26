import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../theme/headliner';

export type IconName =
  | 'back'
  | 'chevron'
  | 'close'
  | 'check'
  | 'arrow'
  | 'search'
  | 'bell'
  | 'menu'
  | 'calendar'
  | 'pin'
  | 'cash'
  | 'share'
  | 'save'
  | 'download'
  | 'compass'
  | 'ticket'
  | 'shoe'
  | 'user'
  | 'run';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 20,
  color = colors.cream,
  style,
}) => {
  switch (name) {
    case 'back':
      return <Ionicons name="chevron-back" size={size} color={color} style={style} />;
    case 'chevron':
      return <Ionicons name="chevron-forward" size={size} color={color} style={style} />;
    case 'close':
      return <Ionicons name="close" size={size} color={color} style={style} />;
    case 'check':
      return <Ionicons name="checkmark" size={size} color={color} style={style} />;
    case 'arrow':
      return <Ionicons name="arrow-forward" size={size} color={color} style={style} />;
    case 'search':
      return <Ionicons name="search" size={size} color={color} style={style} />;
    case 'bell':
      return <Ionicons name="notifications-outline" size={size} color={color} style={style} />;
    case 'menu':
      return <Ionicons name="menu" size={size} color={color} style={style} />;
    case 'calendar':
      return <Ionicons name="calendar-outline" size={size} color={color} style={style} />;
    case 'pin':
      return <Ionicons name="location-outline" size={size} color={color} style={style} />;
    case 'cash':
      return <Ionicons name="cash-outline" size={size} color={color} style={style} />;
    case 'share':
      return <Ionicons name="share-social-outline" size={size} color={color} style={style} />;
    case 'save':
      return <Ionicons name="bookmark-outline" size={size} color={color} style={style} />;
    case 'download':
      return <Feather name="download" size={size} color={color} style={style} />;
    case 'compass':
      return <Ionicons name="compass-outline" size={size} color={color} style={style} />;
    case 'ticket':
      return <Ionicons name="ticket-outline" size={size} color={color} style={style} />;
    case 'shoe':
      return <MaterialCommunityIcons name="shoe-sneaker" size={size} color={color} style={style} />;
    case 'user':
      return <Feather name="user" size={size} color={color} style={style} />;
    case 'run':
      return <MaterialCommunityIcons name="run" size={size} color={color} style={style} />;
    default:
      return null;
  }
};
