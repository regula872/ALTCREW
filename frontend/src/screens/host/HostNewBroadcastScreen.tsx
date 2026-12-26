import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface HostNewBroadcastScreenProps {
  crewName?: string;
  initialTitle?: string;
  initialMessage?: string;
  initialTargetId?: 'everyone' | 'members' | 'going';
  recipientCounts?: {
    everyone?: number;
    members?: number;
    going?: number;
  };
  initialShowConfirmSheet?: boolean;
  onClose: () => void;
  onSend: (data: {
    title: string;
    message: string;
    targetId: 'everyone' | 'members' | 'going';
    recipientCount: number;
  }) => void;
}

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const formatCrewName = (raw: string): string => {
  const cleaned = (raw || 'Your Crew').trim();
  if (!cleaned) return 'Your Crew';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return cleaned;
};

export const HostNewBroadcastScreen: React.FC<HostNewBroadcastScreenProps> = ({
  crewName = '',
  initialTitle = '',
  initialMessage = '',
  initialTargetId = 'everyone',
  recipientCounts,
  initialShowConfirmSheet = false,
  onClose,
  onSend,
}) => {
  const [title, setTitle] = useState(initialTitle || '');
  const [message, setMessage] = useState(initialMessage || '');
  const [selectedTargetId, setSelectedTargetId] = useState<'everyone' | 'members' | 'going'>(
    initialTargetId || 'everyone'
  );
  const [confirmSheetVisible, setConfirmSheetVisible] = useState(initialShowConfirmSheet);

  const counts = {
    everyone: recipientCounts?.everyone ?? 0,
    going: recipientCounts?.going ?? 0,
    members: recipientCounts?.members ?? 0,
  };

  const recipientCount = counts[selectedTargetId];
  const displayCrew = formatCrewName(crewName);
  const initials = getInitials(displayCrew);
  const isValid = title.trim().length > 0 && message.trim().length > 0;

  const targetOptions: {
    id: 'everyone' | 'going' | 'members';
    title: string;
    subtitle: string;
    count: number;
  }[] = [
    {
      id: 'everyone',
      title: 'All crew followers',
      subtitle: `${counts.everyone} ${counts.everyone === 1 ? 'person' : 'people'} in your crew`,
      count: counts.everyone,
    },
    {
      id: 'going',
      title: 'Next event guests',
      subtitle: `${counts.going} ${counts.going === 1 ? 'person' : 'people'} registered`,
      count: counts.going,
    },
    {
      id: 'members',
      title: 'Paid members only',
      subtitle: `${counts.members} active ${counts.members === 1 ? 'member' : 'members'}`,
      count: counts.members,
    },
  ];
  const selectedOption = targetOptions.find((t) => t.id === selectedTargetId) || targetOptions[0];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.82}
            style={styles.closeCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={20} color="#111214" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New broadcast</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionLabel}>Choose who receives this update</Text>
          <View style={styles.audienceStack}>
            {targetOptions.map((opt) => {
              const active = selectedTargetId === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setSelectedTargetId(opt.id)}
                  activeOpacity={0.85}
                  style={[styles.audienceCard, active && styles.audienceCardActive]}
                >
                  <View style={styles.audienceCopy}>
                    <Text style={[styles.targetText, active && styles.targetTextActive]}>
                      {opt.title}
                    </Text>
                    <Text style={[styles.audienceSub, active && styles.audienceSubActive]}>
                      {opt.subtitle}
                    </Text>
                  </View>
                  <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                    <Text style={[styles.countBadgeText, active && styles.countBadgeTextActive]}>
                      {opt.count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Title</Text>
          <View style={styles.inputCard}>
            <TextInput
              style={styles.textInput}
              value={title}
              onChangeText={setTitle}
              placeholder="Broadcast title"
              placeholderTextColor="#9A9994"
            />
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Message</Text>
          <View style={styles.textAreaCard}>
            <TextInput
              style={styles.textAreaInput}
              value={message}
              onChangeText={setMessage}
              placeholder="Write your update..."
              placeholderTextColor="#9A9994"
              multiline
              textAlignVertical="top"
            />
          </View>

          <Text style={styles.recipientNote}>
            {recipientCount > 0
              ? `Will notify ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'} (${selectedOption.title.toLowerCase()}).`
              : `No recipients in "${selectedOption.title}" yet — this will still post to your crew feed.`}
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (isValid) setConfirmSheetVisible(true);
            }}
            disabled={!isValid}
            activeOpacity={0.88}
            style={[styles.blackPillBtn, !isValid && styles.blackPillBtnDisabled]}
          >
            <Text style={[styles.blackPillText, !isValid && styles.blackPillTextDisabled]}>
              Review and send
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* H55: Confirm broadcast sheet */}
      <Modal
        visible={confirmSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setConfirmSheetVisible(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setConfirmSheetVisible(false)}
        >
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />

            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Send to {recipientCount} people?</Text>
              <TouchableOpacity
                onPress={() => setConfirmSheetVisible(false)}
                activeOpacity={0.82}
                style={styles.sheetCloseCircle}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <Text style={styles.previewEyebrow}>This is what they&apos;ll see</Text>

            {/* Dark Push Notification Preview */}
            <View style={styles.pushPreviewCard}>
              <View style={styles.pushBadge}>
                <Text style={styles.pushBadgeText}>{initials}</Text>
              </View>
              <View style={styles.pushCopyCol}>
                <View style={styles.pushTopRow}>
                  <Text style={styles.pushSender}>{displayCrew}</Text>
                  <Text style={styles.pushTime}>now</Text>
                </View>
                <Text style={styles.pushTitle} numberOfLines={1}>
                  {title.trim()}
                </Text>
                <Text style={styles.pushBody} numberOfLines={2}>
                  {message.trim()}
                </Text>
              </View>
            </View>

            <View style={styles.warningRow}>
              <Ionicons
                name="warning-outline"
                size={15}
                color="#7A7974"
                style={{ marginTop: 1 }}
              />
              <Text style={styles.warningText}>
                You can&apos;t unsend a broadcast. To fix a mistake, send a new one.
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                setConfirmSheetVisible(false);
                onSend({
                  title: title.trim(),
                  message: message.trim(),
                  targetId: selectedTargetId,
                  recipientCount,
                });
              }}
              activeOpacity={0.88}
              style={styles.sendNowBtn}
            >
              <Ionicons name="megaphone-outline" size={16} color="#FFFFFF" />
              <Text style={styles.blackPillText}>Send now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setConfirmSheetVisible(false)}
              activeOpacity={0.75}
              style={styles.editMessageBtn}
            >
              <Text style={styles.editMessageText}>Edit message</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  closeCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#111214',
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    marginBottom: 10,
  },
  audienceStack: {
    gap: 8,
    marginBottom: 18,
  },
  audienceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  audienceCardActive: {
    backgroundColor: '#0F1012',
  },
  audienceCopy: {
    flex: 1,
    paddingRight: 10,
  },
  audienceSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  audienceSubActive: {
    color: '#B8B6AE',
  },
  countBadge: {
    minWidth: 32,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 10,
    backgroundColor: STONE_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  countBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#111214',
  },
  countBadgeTextActive: {
    color: '#FFFFFF',
  },
  targetText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#111214',
  },
  targetTextActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#FFFFFF',
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 8,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    justifyContent: 'center',
  },
  textInput: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#111214',
    padding: 0,
  },
  textAreaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    minHeight: 120,
  },
  textAreaInput: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14.5,
    lineHeight: 20,
    color: '#111214',
    minHeight: 88,
    padding: 0,
  },
  recipientNote: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 10,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillBtnDisabled: {
    backgroundColor: '#DCDAD2',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  blackPillTextDisabled: {
    color: '#8E8D87',
  },

  /* H55 Confirm sheet */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 26,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4C2BA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 23,
    color: '#111214',
  },
  sheetCloseCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEyebrow: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 10,
  },
  pushPreviewCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#0F1012',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  pushBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  pushBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11,
    color: '#111214',
  },
  pushCopyCol: {
    flex: 1,
  },
  pushTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pushSender: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#9A9994',
  },
  pushTime: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#9A9994',
  },
  pushTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 2,
  },
  pushBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#D6D4CC',
    marginTop: 2,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 16,
  },
  warningText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
  },
  sendNowBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editMessageBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 2,
  },
  editMessageText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
  },
});
