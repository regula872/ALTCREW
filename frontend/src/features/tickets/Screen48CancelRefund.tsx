import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Ticket } from '../../types';
import { ticketService } from '../../services/ticketService';
import { extractDateParts, parseTimeParts } from '../../utils/ticketQr';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';

function evaluateRefundPolicy(
  policy: string | undefined,
  eventDate: string | undefined,
  eventTime: string | undefined,
  ticketPrice: number
): { eligible: boolean; label: string; refundAmount: number; note: string } {
  const raw = (policy || '').trim();
  const lower = raw.toLowerCase();

  if (ticketPrice <= 0) {
    return {
      eligible: false,
      label: 'Free ticket',
      refundAmount: 0,
      note: 'Your spot will be released for someone else.',
    };
  }

  if (lower.includes('no refund') || lower.includes('non-refundable') || lower === 'no_refunds') {
    return {
      eligible: false,
      label: 'No refund (per host policy)',
      refundAmount: 0,
      note: 'This ticket is non-refundable. You can still pass it to a friend instead.',
    };
  }

  const cutoffHours = lower.includes('3 day') || lower.includes('72 hour')
    ? 72
    : lower.includes('24 hour') || lower.includes('1 day') || lower.includes('day before')
    ? 24
    : null;

  if (cutoffHours !== null && eventDate) {
    const { year, month, day } = extractDateParts(eventDate);
    const { hours, minutes } = parseTimeParts(eventTime || '06:00 AM');
    const startMs = new Date(year, month, day, hours, minutes, 0, 0).getTime();
    if (!Number.isNaN(startMs)) {
      const cutoffMs = startMs - cutoffHours * 60 * 60 * 1000;
      if (Date.now() > cutoffMs) {
        return {
          eligible: false,
          label: `Past ${cutoffHours === 72 ? '3-day' : '24-hour'} cutoff`,
          refundAmount: 0,
          note: `The ${cutoffHours === 72 ? '3-day' : '24-hour'} refund window has passed. You can still pass your ticket to a friend.`,
        };
      }
      return {
        eligible: true,
        label: `₹${ticketPrice}, full refund`,
        refundAmount: ticketPrice,
        note: 'Back to the same UPI or card in 5 to 7 days.',
      };
    }
  }

  if (raw && !lower.includes('full refund')) {
    return {
      eligible: false,
      label: 'Per host custom policy',
      refundAmount: 0,
      note: `Host policy applies: "${raw}". Refunds for custom policies are reviewed by the host.`,
    };
  }

  return {
    eligible: true,
    label: `₹${ticketPrice}, the full amount`,
    refundAmount: ticketPrice,
    note: 'Back to the same UPI or card in 5 to 7 days.',
  };
}

export interface Screen48CancelRefundProps {
  ticket?: Ticket;
  event?: AltEvent;
  onBack: () => void;
  onCancelSuccess?: (ticketId: string, reason?: string) => Promise<void> | void;
  onKeepTicket: () => void;
  onBackToTickets: () => void;
  onFindAnotherEvent: () => void;
  initialStep?: 'form' | 'confirmed';
}

const CANCEL_REASONS = ["Can't make it", 'Feeling unwell', 'Plans changed', 'Other'];

export const Screen48CancelRefund: React.FC<Screen48CancelRefundProps> = ({
  ticket,
  event,
  onBack,
  onCancelSuccess,
  onKeepTicket,
  onBackToTickets,
  onFindAnotherEvent,
  initialStep = 'form',
}) => {
  const [step, setStep] = useState<'form' | 'confirmed'>(initialStep);
  const [selectedReason, setSelectedReason] = useState<string>('Plans changed');
  const [isCancelling, setIsCancelling] = useState(false);

  const ticketPrice = ticket?.price ?? 0;
  const ticketType = ticket?.ticketTypeName || 'General';
  const refundInfo = evaluateRefundPolicy(
    event?.refundPolicy,
    event?.date || ticket?.eventDate,
    event?.time || ticket?.eventTime,
    ticketPrice
  );

  const handleConfirmCancel = async () => {
    if (isCancelling) return;
    if (!ticket?.id) {
      Alert.alert('No ticket selected', 'Go back to Tickets and pick a ticket to cancel.');
      return;
    }
    setIsCancelling(true);
    try {
      if (onCancelSuccess) {
        await onCancelSuccess(ticket.id, selectedReason);
      } else {
        await ticketService.cancelTicket(ticket.id, selectedReason);
      }
      setStep('confirmed');
    } catch (err: any) {
      Alert.alert('Cancellation Failed', err?.message || 'Unable to cancel your ticket right now.');
    } finally {
      setIsCancelling(false);
    }
  };

  if (step === 'confirmed') {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBackToTickets} activeOpacity={0.8}>
            <Ionicons name="close" size={18} color="#111214" />
          </TouchableOpacity>
        </View>

        <View style={styles.confirmedCenter}>
          <View style={styles.confirmedCheckCircle}>
            <Ionicons name="checkmark" size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.confirmedTitle}>Ticket cancelled</Text>
          <Text style={styles.confirmedSub}>
            {refundInfo.eligible && refundInfo.refundAmount > 0
              ? `₹${refundInfo.refundAmount} refund has been initiated to your original payment method (5 to 7 days). Your spot was released.`
              : ticketPrice > 0
              ? `Your ticket was cancelled and your spot released. ${refundInfo.note}`
              : 'Your spot has been released to the waitlist.'}
          </Text>
        </View>

        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.blackPillBtn} onPress={onFindAnotherEvent} activeOpacity={0.88}>
            <Text style={styles.blackPillText}>Find another event</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.underlineWrap} onPress={onBackToTickets} activeOpacity={0.75}>
            <Text style={styles.underlineText}>Back to Tickets</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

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
      >
        <Text style={styles.heading}>Cancel and get a refund?</Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Ticket</Text>
            <Text style={styles.summaryVal}>
              {ticketType}, ₹{ticketPrice}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Refund</Text>
            <Text style={styles.summaryVal}>{refundInfo.label}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Refund policy</Text>
            <Text style={[styles.summaryVal, { flex: 1, textAlign: 'right', marginLeft: 12 }]}>
              {event?.refundPolicy || 'Set by host'}
            </Text>
          </View>
        </View>

        <Text style={styles.noteText}>{refundInfo.note}</Text>

        <Text style={styles.reasonLabel}>Why? (optional, helps the host)</Text>
        <View style={styles.reasonsWrap}>
          {CANCEL_REASONS.map((reason) => {
            const active = selectedReason === reason;
            return (
              <TouchableOpacity
                key={reason}
                style={[styles.reasonPill, active && styles.reasonPillActive]}
                onPress={() => setSelectedReason(reason)}
                activeOpacity={0.82}
              >
                <Text style={[styles.reasonPillText, active && styles.reasonPillTextActive]}>
                  {reason}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={[styles.redPillBtn, isCancelling && { opacity: 0.7 }]}
          onPress={handleConfirmCancel}
          disabled={isCancelling}
          activeOpacity={0.88}
        >
          <Text style={styles.redPillText}>
            {isCancelling
              ? 'Cancelling...'
              : refundInfo.eligible && refundInfo.refundAmount > 0
              ? `Cancel ticket and refund ₹${refundInfo.refundAmount}`
              : 'Cancel ticket (no refund)'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.underlineWrap} onPress={onKeepTicket} activeOpacity={0.75}>
          <Text style={styles.underlineText}>Keep my ticket</Text>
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
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryKey: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  summaryVal: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  noteText: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 10,
    marginBottom: 22,
  },
  reasonLabel: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 12,
  },
  reasonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  reasonPillText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  reasonPillTextActive: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Confirmed Screen (48b)
  confirmedCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  confirmedCheckCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  confirmedTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    textAlign: 'center',
  },
  confirmedSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    textAlign: 'center',
    marginTop: 8,
  },

  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
  },
  redPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#B32B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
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
