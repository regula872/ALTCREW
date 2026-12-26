import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, typography } from '../../theme/headliner';

export interface SectionHeadingProps {
  title: string;
  accentWord?: string;
  subtitle?: string;
  size?: 'xl' | 'lg' | 'md' | 'card';
  style?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  accentWord,
  subtitle,
  size = 'lg',
  style,
  titleStyle,
  subtitleStyle,
}) => {
  const getTypeStyle = () => {
    switch (size) {
      case 'xl':
        return typography.posterXl;
      case 'lg':
        return typography.posterLg;
      case 'md':
        return typography.posterMd;
      case 'card':
        return typography.cardTitle;
      default:
        return typography.posterLg;
    }
  };

  const baseType = getTypeStyle();

  // If accentWord is specified, highlight occurrences in orange
  const renderTitle = () => {
    if (!accentWord) {
      return (
        <Text style={[styles.title, baseType, titleStyle]}>
          {title.toUpperCase()}
        </Text>
      );
    }

    const upperTitle = title.toUpperCase();
    const upperAccent = accentWord.toUpperCase();

    if (!upperTitle.includes(upperAccent)) {
      return (
        <Text style={[styles.title, baseType, titleStyle]}>
          {upperTitle}
        </Text>
      );
    }

    const parts = upperTitle.split(upperAccent);

    return (
      <Text style={[styles.title, baseType, titleStyle]}>
        {parts.map((part, index) => (
          <React.Fragment key={index}>
            {part}
            {index < parts.length - 1 && (
              <Text style={{ color: colors.orange }}>{upperAccent}</Text>
            )}
          </React.Fragment>
        ))}
      </Text>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {renderTitle()}
      {subtitle ? (
        <Text style={[styles.subtitle, subtitleStyle]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  title: {
    color: colors.cream,
  },
  subtitle: {
    ...typography.body,
    color: colors.mutedOnBlack,
    marginTop: 8,
  },
});
