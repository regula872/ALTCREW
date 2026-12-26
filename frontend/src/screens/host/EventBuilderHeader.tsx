import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostPillButton } from './HostUI';

export const STONE_BG = HOST_COLORS.black;

export interface EventBuilderHeaderProps {
  currentStep: number;
  totalSteps?: number;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  eventName?: string;
}

export const EventBuilderHeader: React.FC<EventBuilderHeaderProps> = ({
  currentStep,
  totalSteps = 8,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  eventName = '',
}) => {
  const [leaveModalVisible, setLeaveModalVisible] = useState(false);

  const displayTitle = eventName.trim() ? eventName.replace(/\n/g, ' ').trim() : 'Untitled event';
  const clampedStep = Math.max(1, Math.min(totalSteps, currentStep));

  return (
    <>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.82}
          style={styles.circleBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={20} color={HOST_COLORS.paper} />
        </TouchableOpacity>

        <View style={styles.progressSegments}>
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const active = idx < clampedStep;
            return (
              <View
                key={`step-seg-${idx}`}
                style={[styles.segment, active && styles.segmentActive]}
              />
            );
          })}
        </View>

        <TouchableOpacity
          onPress={() => setLeaveModalVisible(true)}
          activeOpacity={0.82}
          style={styles.circleBtn}
          accessibilityRole="button"
          accessibilityLabel="Close event builder"
        >
          <Ionicons name="close" size={20} color={HOST_COLORS.paper} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={leaveModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLeaveModalVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setLeaveModalVisible(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.dialogTitle}>Your draft is saved</Text>
            <Text style={styles.dialogSubtitle}>
              Finish {displayTitle} anytime from Home.
            </Text>

            <Text style={styles.draftStepMeta}>
              {clampedStep} of {totalSteps} steps done
            </Text>

            <HostPillButton
              label="Save draft and leave"
              variant="paper"
              onPress={() => {
                setLeaveModalVisible(false);
                if (onExitBuilder) onExitBuilder();
                else onBack();
              }}
              style={{ width: '100%', marginBottom: 10 }}
            />

            <HostPillButton
              label="Keep editing"
              variant="card"
              onPress={() => setLeaveModalVisible(false)}
              style={{ width: '100%', marginBottom: 8 }}
            />

            <TouchableOpacity
              onPress={() => {
                setLeaveModalVisible(false);
                if (onDeleteDraft) onDeleteDraft();
                else if (onExitBuilder) onExitBuilder();
                else onBack();
              }}
              activeOpacity={0.75}
              style={styles.linkBtn}
            >
              <Text style={styles.deleteDraftText}>Delete draft</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressSegments: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#2A2B2F',
  },
  segmentActive: {
    backgroundColor: HOST_COLORS.paper,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    alignItems: 'center',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    marginBottom: 16,
  },
  dialogTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    lineHeight: 30,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  dialogSubtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    marginTop: 6,
  },
  draftStepMeta: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    marginTop: 8,
    marginBottom: 18,
  },
  linkBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  deleteDraftText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.errorOnBlack,
    textDecorationLine: 'underline',
  },
});
