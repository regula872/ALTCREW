import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { HandDrawnSignatureCard } from '../../components/waiver/HandDrawnSignatureCard';
import { borderRadius } from '../../theme';
import { waiverService } from '../../services/waiverService';
import { useApp } from '../../store/AppContext';

export interface SmartWaiverScreenProps {
  event?: AltEvent;
  userName?: string;
  ticketId?: string;
  isPostBooking?: boolean;
  onClose?: () => void;
  onBack?: () => void;
  onWaiverComplete?: (signatureSvg: string) => void;
  onOpenFlashAlbum?: () => void;
}

export const SmartWaiverScreen: React.FC<SmartWaiverScreenProps> = ({
  event,
  userName = 'Athlete',
  ticketId = 'TKT-PENDING',
  isPostBooking = true,
  onClose,
  onBack,
  onWaiverComplete,
  onOpenFlashAlbum,
}) => {
  const { user } = useApp();
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = onClose || onBack || (() => {});

  const handleSignatureChange = (valid: boolean, svgD: string) => {
    setHasSignature(valid);
    setSignatureSvg(svgD);
  };

  const handleConfirmSignature = async () => {
    if (!termsAccepted) {
      Alert.alert('Terms Required', 'Please check the box to confirm you accept the terms and safety conditions.');
      return;
    }
    if (!hasSignature) {
      Alert.alert('E-Signature Required', 'Please draw your signature using your finger in the signature card below.');
      return;
    }

    setIsSubmitting(true);
    try {
      await waiverService.signWaiver(
        event?.waiver?.id || 'wv_general',
        event?.id || '',
        ticketId,
        user?.id || 'usr_athlete',
        user?.name || userName,
        event?.waiver?.version || '3.0',
        signatureSvg,
        event?.title || 'Community Session',
        event?.dateDisplay || '',
        event?.meetingPoint || ''
      );
      if (onWaiverComplete) {
        onWaiverComplete(signatureSvg);
      } else if (onOpenFlashAlbum) {
        onOpenFlashAlbum();
      }
    } catch (e: any) {
      console.log('[WAIVER] Record storage notice:', e);
      Alert.alert(
        'Signature Not Recorded',
        e?.message || 'Unable to save your signed waiver. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = hasSignature && termsAccepted;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Top Header Bar: Circular Back button + Top Option Badge */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.closeButton}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color="#08090C" />
          </TouchableOpacity>

          {/* Top Option Badge */}
          <View style={styles.topOptionPill}>
            <Ionicons name="shield-checkmark" size={13} color="#08090C" />
            <Text style={styles.topOptionPillText}>BEFORE YOU START</Text>
          </View>

          <View style={styles.topBarSpacer} />
        </View>

        {/* Big Bold Headline: BEFORE YOU START */}
        <Text style={styles.headline}>BEFORE YOU START</Text>
        <Text style={styles.subtitle}>
          Read the terms and safety conditions below, then draw your e-signature to activate your session pass.
        </Text>

        {/* Event Quick Info Strip */}
        {event && (
          <View style={styles.eventInfoStrip}>
            <Ionicons name="calendar" size={16} color="#FF5500" />
            <View style={{ flex: 1 }}>
              <Text style={styles.eventTitleText} numberOfLines={1}>
                {event.title}
              </Text>
              <Text style={styles.eventMetaSub}>
                {event.dateDisplay} · {event.time} · {event.communityName}
              </Text>
            </View>
          </View>
        )}

        {/* SECTION 1: TERMS & LIABILITY CONDITIONS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionNumber}>01</Text>
          <Text style={styles.sectionTitle}>TERMS & LIABILITY CONDITIONS</Text>
        </View>

        <View style={styles.waiverCard}>
          <ScrollView
            style={{ maxHeight: 155 }}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>1. Voluntary Participation: </Text>
              I voluntarily participate in {event?.title || 'the session'} hosted by {event?.communityName || 'Alt Crew'}.
              I acknowledge that outdoor athletic sessions involve physical exertion and natural conditions.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>2. Physical Health & Pace: </Text>
              I certify that I am physically fit to participate at my chosen pace. I will listen to my body and inform session
              leads immediately if I experience discomfort, dizziness, or fatigue.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>3. Medical & Safety Etiquette: </Text>
              I authorize volunteers and organizers to administer basic first aid and coordinate emergency medical care if needed.
              I will obey traffic rules and respect fellow athletes and the public.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>4. Digital Agreement Release: </Text>
              {event?.waiver?.content ||
                'This agreement acts as a legally binding digital liability release under applicable digital records standards.'}
            </Text>
          </ScrollView>
        </View>

        {/* Terms Agreement Checkbox */}
        <TouchableOpacity
          onPress={() => setTermsAccepted(!termsAccepted)}
          style={[styles.checkboxRow, termsAccepted && styles.checkboxRowActive]}
          activeOpacity={0.8}
        >
          <View style={[styles.checkboxBox, termsAccepted && styles.checkboxBoxChecked]}>
            {termsAccepted && <Ionicons name="checkmark" size={15} color="#08090C" />}
          </View>
          <Text style={styles.checkboxLabel}>
            I have read, understood, and accept the terms & conditions and safety waiver above.
          </Text>
        </TouchableOpacity>

        {/* SECTION 2: DRAW E-SIGNATURE BY HAND ON SCREEN CARD */}
        <View style={[styles.sectionHeaderRow, { marginTop: 14 }]}>
          <Text style={styles.sectionNumber}>02</Text>
          <Text style={styles.sectionTitle}>DRAW YOUR E-SIGNATURE</Text>
        </View>

        <Text style={styles.signatureInstruction}>
          Draw your signature inside the card below using your finger directly on the screen:
        </Text>

        {/* Hand-Drawn Signature Card */}
        <HandDrawnSignatureCard
          signerName={userName}
          onSignatureChange={handleSignatureChange}
          height={165}
        />

        {/* Status verification seal */}
        <View style={styles.verifiedInfoStrip}>
          <Ionicons name="lock-closed" size={14} color="#10B981" />
          <Text style={styles.verifiedInfoText}>
            Hand-drawn e-signature is digitally linked to pass #{ticketId} and legally binding.
          </Text>
        </View>

        {/* Bottom CTA Button: Compulsory Submit & View Ticket */}
        <TouchableOpacity
          onPress={handleConfirmSignature}
          disabled={!isFormValid || isSubmitting}
          style={[styles.confirmButton, !isFormValid && styles.confirmButtonDisabled]}
          activeOpacity={0.88}
        >
          <Text style={[styles.confirmButtonText, !isFormValid && styles.confirmButtonTextDisabled]}>
            {!hasSignature
              ? 'DRAW SIGNATURE IN CARD TO PROCEED'
              : !termsAccepted
              ? 'ACCEPT TERMS & CONDITIONS ABOVE'
              : 'CONFIRM E-SIGNATURE & VIEW TICKET  →'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF2DC',
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 36,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topOptionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: '#08090C',
  },
  topOptionPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  topBarSpacer: {
    width: 38,
  },
  headline: {
    fontSize: 42,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: -1.2,
    fontFamily: 'sans-serif-condensed',
    lineHeight: 44,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    lineHeight: 18,
    marginBottom: 14,
  },
  eventInfoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#08090C',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    marginBottom: 16,
  },
  eventTitleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  eventMetaSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionNumber: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  waiverCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#08090C',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  waiverParagraph: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#1E293B',
    marginBottom: 10,
  },
  termsBold: {
    fontWeight: '800',
    color: '#08090C',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#08090C',
    gap: 10,
    marginBottom: 14,
  },
  checkboxRowActive: {
    backgroundColor: '#FFF8EE',
    borderColor: '#FF5500',
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    backgroundColor: '#FFFFFF',
  },
  checkboxBoxChecked: {
    backgroundColor: '#FF5500',
    borderColor: '#08090C',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: '#08090C',
    lineHeight: 17,
    fontWeight: '700',
  },
  signatureInstruction: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 6,
  },
  verifiedInfoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginTop: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  verifiedInfoText: {
    flex: 1,
    fontSize: 11,
    color: '#0369A1',
    fontWeight: '700',
  },
  confirmButton: {
    backgroundColor: '#08090C',
    height: 52,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFF2DC',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
  },
  confirmButtonTextDisabled: {
    color: '#64748B',
  },
});
