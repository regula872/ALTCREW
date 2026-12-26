import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { eventService } from '../../services/eventService';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';

export interface Screen58PrivateFeedbackProps {
  event?: AltEvent;
  onBack: () => void;
  onSkip?: () => void;
  onSubmitted?: (payload: { rating: string; tags: string[]; note: string }) => void;
}

const RATINGS = ['Not great', 'Okay', 'Loved it'] as const;
const STANDOUT_TAGS = [
  'Started on time',
  'Felt welcome',
  'Good route',
  'Pace group fit',
  'Too crowded',
];

export const Screen58PrivateFeedback: React.FC<Screen58PrivateFeedbackProps> = ({
  event,
  onBack,
  onSkip,
  onSubmitted,
}) => {
  const [selectedRating, setSelectedRating] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const eventTitle = event?.title || 'Event';
  const communityName = event?.communityName || 'the host';

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSend = async () => {
    if (submitting) return;
    const payload = { rating: selectedRating || 'Okay', tags: selectedTags, note: note.trim() };
    setSubmitting(true);
    try {
      if (event?.id) {
        await eventService.submitFeedback(event.id, payload);
      }
      if (onSubmitted) {
        onSubmitted(payload);
      }
      Alert.alert(
        'Feedback sent',
        `Shared privately with ${communityName}. It won't appear on their public page.`,
        [{ text: 'Done', onPress: onBack }]
      );
    } catch (e: any) {
      Alert.alert('Could not send', e?.message || 'Please check your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.whiteCircleBtn}
          onPress={onSkip || onBack}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>How was {eventTitle}?</Text>
        <Text style={styles.subtitle}>
          Only {communityName} sees this. It never shows on their page.
        </Text>

        {/* 3 Rating Tiles */}
        <View style={styles.ratingsRow}>
          {RATINGS.map((rating) => {
            const active = selectedRating === rating;
            return (
              <TouchableOpacity
                key={rating}
                style={[styles.ratingCard, active && styles.ratingCardActive]}
                onPress={() => setSelectedRating(rating)}
                activeOpacity={0.85}
              >
                <Text style={[styles.ratingText, active && styles.ratingTextActive]}>
                  {rating}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>What stood out?</Text>
        <View style={styles.tagsWrap}>
          {STANDOUT_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[styles.tagPill, active && styles.tagPillActive]}
                onPress={() => toggleTag(tag)}
                activeOpacity={0.82}
              >
                <Text style={[styles.tagText, active && styles.tagTextActive]}>{tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Anything for the host? (optional)</Text>
        <TextInput
          style={styles.noteInputBox}
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="Write a quick private note for the host..."
          placeholderTextColor="#9A9994"
          textAlignVertical="top"
        />
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={handleSend} activeOpacity={0.88}>
          <Text style={styles.blackPillText}>Send to the host</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.underlineWrap}
          onPress={onSkip || onBack}
          activeOpacity={0.75}
        >
          <Text style={styles.underlineText}>Skip</Text>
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
    marginBottom: 18,
  },
  ratingsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  ratingCard: {
    flex: 1,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  ratingCardActive: {
    backgroundColor: '#111214',
  },
  ratingText: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  ratingTextActive: {
    color: '#FFFFFF',
  },
  sectionLabel: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 10,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 22,
  },
  tagPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tagPillActive: {
    backgroundColor: '#111214',
  },
  tagText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  tagTextActive: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  noteInputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    minHeight: 118,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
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
  underlineWrap: {
    alignSelf: 'center',
  },
  underlineText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
