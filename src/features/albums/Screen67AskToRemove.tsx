import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Image,
  ImageSourcePropType,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from '../tickets/BookingConfirmationViews';
import { albumService } from '../../services/albumService';

const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');

export interface Screen67AskToRemoveProps {
  eventId?: string;
  photoId?: string;
  uploaderName?: string;
  uploadTime?: string;
  photoSource?: ImageSourcePropType;
  onBack: () => void;
  onRequestSubmitted?: () => void;
}

const REMOVAL_REASONS = [
  "I'm in it and don't want to be",
  'Not flattering',
  'Private moment',
  'Other',
];

export const Screen67AskToRemove: React.FC<Screen67AskToRemoveProps> = ({
  eventId = '',
  photoId = '',
  uploaderName = 'this guest',
  uploadTime = '',
  photoSource,
  onBack,
  onRequestSubmitted,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(REMOVAL_REASONS[0]);
  const [note, setNote] = useState<string>('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (sending) return;
    setSending(true);
    try {
      if (eventId) {
        const uriVal =
          photoSource && typeof photoSource === 'object' && 'uri' in photoSource
            ? String((photoSource as any).uri || '')
            : '';
        await albumService.requestPhotoRemoval(eventId, photoId || 'photo_selected', {
          reason: selectedReason,
          note: note.trim(),
          addedBy: uploaderName,
          addedAtLabel: uploadTime || 'Just now',
          photoUri: uriVal,
        });
      }
      Alert.alert(
        'Request sent',
        `Your removal request was sent privately to the host. Your name stays hidden from ${uploaderName}.`,
        [{ text: 'OK', onPress: () => (onRequestSubmitted ? onRequestSubmitted() : onBack()) }]
      );
    } catch (e: any) {
      Alert.alert('Could not send request', e?.message || 'Please check your connection and retry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Ask to remove</Text>
        <Text style={styles.subtitle}>
          Added by {uploaderName}{uploadTime ? ` • ${uploadTime}` : ''}. The host gets your request and decides, usually within a few hours.
        </Text>

        {/* Preview Row */}
        <View style={styles.previewRow}>
          <Image
            source={photoSource || DiscoverPoster2}
            style={styles.previewThumb}
            resizeMode="cover"
          />
          <Text style={styles.hiddenIdentityNote}>
            Your name stays hidden from {uploaderName}.
          </Text>
        </View>

        <Text style={styles.sectionLabel}>What's wrong?</Text>
        <View style={styles.reasonsWrap}>
          {REMOVAL_REASONS.map((reason) => {
            const active = selectedReason === reason;
            return (
              <TouchableOpacity
                key={reason}
                style={[styles.reasonPill, active && styles.reasonPillActive]}
                onPress={() => setSelectedReason(reason)}
                activeOpacity={0.82}
              >
                <Text style={[styles.reasonText, active && styles.reasonTextActive]}>
                  {reason}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Anything to add? (optional)</Text>
        <TextInput
          style={styles.noteInput}
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="Add context for the host..."
          placeholderTextColor="#9A9994"
          textAlignVertical="top"
        />
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={handleSend} activeOpacity={0.88}>
          <Text style={styles.blackPillText}>Send request</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
    marginBottom: 16,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  previewThumb: {
    width: 60,
    height: 74,
    borderRadius: 10,
  },
  hiddenIdentityNote: {
    flex: 1,
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  sectionLabel: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 10,
  },
  reasonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 22,
  },
  reasonPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  reasonPillActive: {
    backgroundColor: '#111214',
  },
  reasonText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  reasonTextActive: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  noteInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    minHeight: 104,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
