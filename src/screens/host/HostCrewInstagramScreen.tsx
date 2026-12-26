import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton } from './HostUI';

export interface HostCrewInstagramScreenProps {
  initialUsername?: string;
  onBack: () => void;
  onContinue: (username: string) => void;
  onSkip: () => void;
}

export const HostCrewInstagramScreen: React.FC<HostCrewInstagramScreenProps> = ({
  initialUsername = '',
  onBack,
  onContinue,
  onSkip,
}) => {
  const [username, setUsername] = useState(initialUsername);

  const cleanUsername = username.replace(/[@\s]/g, '').toLowerCase();
  const isComplete = cleanUsername.length > 0;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HostTopHeader currentStep={1} totalSteps={4} onBack={onBack} />

          <ScrollView
            style={styles.flexOne}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <Text style={styles.heading}>Your Instagram handle</Text>
            <Text style={styles.subtitle}>
              Enter the handle. We&apos;ll copy your name, bio and photos.
            </Text>

            <View style={styles.inputRow}>
              <Text style={styles.atPrefix}>@</Text>
              <TextInput
                style={styles.usernameInput}
                value={username}
                onChangeText={(txt) => setUsername(txt.replace(/[@\s]/g, '').toLowerCase())}
                placeholder="crewusername"
                placeholderTextColor={HOST_COLORS.greyDim}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus={Platform.OS !== 'web'}
              />
            </View>

            <Text style={styles.helperText}>
              We only read public posts. We never post for you. You can edit everything before it goes live.
            </Text>
          </ScrollView>

          <View style={styles.bottomActions}>
            <HostPillButton
              label="Continue"
              variant="paper"
              disabled={!isComplete}
              onPress={() => onContinue(cleanUsername)}
            />
            <TouchableOpacity style={styles.skipWrap} onPress={onSkip} activeOpacity={0.75}>
              <Text style={styles.skipText}>Skip, I&apos;ll fill it in myself</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    color: HOST_COLORS.paper,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
    marginTop: 6,
    marginBottom: 28,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: HOST_COLORS.dividerOnDark,
    paddingVertical: 10,
    gap: 8,
  },
  atPrefix: {
    fontSize: 26,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.bold,
  },
  usernameInput: {
    flex: 1,
    fontSize: 24,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.bold,
  },
  helperText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    marginTop: 14,
  },
  bottomActions: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  skipWrap: {
    alignSelf: 'center',
  },
  skipText: {
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
