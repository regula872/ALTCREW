import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { AltCrewLogo, VectorQRCode } from '../../components/common/AltCrewGraphics';
import { useApp } from '../../store/AppContext';
import { Ticket } from '../../types';
import { getEventStartTime, isTicketExpired } from '../../utils/ticketQr';

export interface WalletScreenProps {
  onBack: () => void;
  onOpenTicket?: (ticket: Ticket) => void;
  onBrowseEvents?: () => void;
}

type PassFilter = 'ACTIVE' | 'PAST' | 'ALL';

const PASS_PALETTES = [
  { bg: '#F3F4F2', text: '#0A0A0B', sub: '#5A5D61', badgeBg: '#0A0A0B', badgeText: '#F3F4F2', divider: 'rgba(10,10,11,0.12)' },
  { bg: '#1D353A', text: '#F3F4F2', sub: '#B6CDD1', badgeBg: '#F3F4F2', badgeText: '#0A0A0B', divider: 'rgba(255,255,255,0.16)' },
  { bg: '#22242A', text: '#F3F4F2', sub: '#B9BCBF', badgeBg: '#F3F4F2', badgeText: '#0A0A0B', divider: 'rgba(255,255,255,0.14)' },
  { bg: '#2E1F27', text: '#F3F4F2', sub: '#D7C0CC', badgeBg: '#F3F4F2', badgeText: '#0A0A0B', divider: 'rgba(255,255,255,0.14)' },
];

const getPassQrState = (ticket: Ticket): { unlocked: boolean; label: string } => {
  if ((ticket.status as string) === 'cancelled') {
    return { unlocked: false, label: 'Ticket cancelled' };
  }
  if (ticket.status === 'checked_in') {
    return { unlocked: true, label: 'Checked in' };
  }
  if (isTicketExpired(ticket)) {
    return { unlocked: false, label: 'Event ended' };
  }
  const start = getEventStartTime({ date: ticket.eventDate, time: ticket.eventTime });
  if (!start) {
    return { unlocked: true, label: 'Ready to scan' };
  }
  const unlockAtMs = start.getTime() - 60 * 60 * 1000;
  const nowMs = Date.now();
  if (nowMs >= unlockAtMs) {
    return { unlocked: true, label: 'Ready to scan' };
  }
  const hrsLeft = Math.floor((unlockAtMs - nowMs) / (60 * 60 * 1000));
  const minsLeft = Math.max(1, Math.ceil(((unlockAtMs - nowMs) % (60 * 60 * 1000)) / 60000));
  return {
    unlocked: false,
    label: hrsLeft > 0 ? `QR unlocks in ${hrsLeft}h ${minsLeft}m` : `QR unlocks in ${minsLeft}m`,
  };
};

export const WalletScreen: React.FC<WalletScreenProps> = ({
  onBack,
  onOpenTicket,
  onBrowseEvents,
}) => {
  const insets = useSafeAreaInsets();
  const { tickets } = useApp();
  const [filter, setFilter] = useState<PassFilter>('ACTIVE');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const valid = (tickets || []).filter(Boolean);
    const active: Ticket[] = [];
    const past: Ticket[] = [];

    for (const t of valid) {
      const isCancelled = (t.status as string) === 'cancelled';
      const expired = isTicketExpired(t);
      if (isCancelled || t.status === 'past' || expired) {
        past.push(t);
      } else {
        active.push(t);
      }
    }

    const sortByDate = (a: Ticket, b: Ticket) =>
      new Date(b.purchaseDate || 0).getTime() - new Date(a.purchaseDate || 0).getTime();

    active.sort(sortByDate);
    past.sort(sortByDate);

    return {
      ACTIVE: active,
      PAST: past,
      ALL: [...active, ...past],
    };
  }, [tickets]);

  const list = grouped[filter];
  const selectedId =
    expandedId && list.some((t) => t.id === expandedId)
      ? expandedId
      : list[0]?.id || null;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={onBack}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={19} color="#F3F4F2" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wallet</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{grouped.ACTIVE.length}</Text>
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterTrack}>
        {(
          [
            { id: 'ACTIVE', label: `Active (${grouped.ACTIVE.length})` },
            { id: 'PAST', label: `Past (${grouped.PAST.length})` },
            { id: 'ALL', label: `All (${grouped.ALL.length})` },
          ] as const
        ).map((opt) => {
          const isActive = filter === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              onPress={() => setFilter(opt.id)}
              activeOpacity={0.84}
              style={[styles.filterBtn, isActive && styles.filterBtnActive]}
            >
              <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {list.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="wallet-outline" size={26} color="#F3F4F2" />
            </View>
            <Text style={styles.emptyHeading}>
              {filter === 'PAST' ? 'No past passes' : 'Your wallet is empty'}
            </Text>
            <Text style={styles.emptySub}>
              {filter === 'PAST'
                ? 'Expired and cancelled event passes are archived here.'
                : 'Booked event tickets are stored right here like Apple Wallet — ready to scan at the gate.'}
            </Text>
            {onBrowseEvents && (
              <TouchableOpacity
                style={styles.explorePill}
                onPress={onBrowseEvents}
                activeOpacity={0.86}
              >
                <Text style={styles.explorePillText}>Find events</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.passStack}>
            {list.map((ticket, idx) => {
              const palette = PASS_PALETTES[idx % PASS_PALETTES.length];
              const isExpanded = ticket.id === selectedId;
              const isCancelled = (ticket.status as string) === 'cancelled';
              const isCheckedIn = ticket.status === 'checked_in';
              const qrState = getPassQrState(ticket);
              const seats = Math.max(1, Number(ticket.seats || ticket.quantity) || 1);
              const statusLabel = isCancelled
                ? 'Cancelled'
                : isCheckedIn
                  ? 'Checked in'
                  : isTicketExpired(ticket)
                    ? 'Past'
                    : 'Active';
              const qrCode = ticket.qrCode || ticket.id;

              return (
                <TouchableOpacity
                  key={ticket.id}
                  activeOpacity={0.94}
                  onPress={() => setExpandedId(ticket.id)}
                  style={[
                    styles.passCard,
                    {
                      backgroundColor: palette.bg,
                      marginTop: idx === 0 ? 0 : -14,
                      zIndex: isExpanded ? 50 : idx + 1,
                    },
                    isExpanded && styles.passCardExpanded,
                  ]}
                >
                  {/* Pass Header */}
                  <View style={styles.passTopRow}>
                    <AltCrewLogo size={18} textColor={palette.text} showText />
                    <View style={[styles.statusPill, { backgroundColor: palette.badgeBg }]}>
                      <Text style={[styles.statusPillText, { color: palette.badgeText }]}>
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.passTitle, { color: palette.text }]}
                    numberOfLines={isExpanded ? 2 : 1}
                  >
                    {ticket.eventTitle || 'AltCrew Event Pass'}
                  </Text>

                  <View style={styles.passMetaRow}>
                    <Text style={[styles.passMetaText, { color: palette.sub }]} numberOfLines={1}>
                      {ticket.eventDateDisplay || ticket.eventDate || 'Date TBA'}
                      {ticket.eventTime ? ` · ${ticket.eventTime}` : ''}
                    </Text>
                    <Text style={[styles.passSeatsText, { color: palette.text }]}>
                      {seats} {seats === 1 ? 'seat' : 'seats'}
                    </Text>
                  </View>

                  {/* Expanded Apple Wallet Pass Body */}
                  {isExpanded && (
                    <View style={styles.expandedBody}>
                      <View
                        style={[
                          styles.dashedDivider,
                          { borderColor: palette.divider },
                        ]}
                      />

                      <View style={styles.detailGrid}>
                        <View style={styles.detailCell}>
                          <Text style={[styles.detailLabel, { color: palette.sub }]}>
                            Pass type
                          </Text>
                          <Text style={[styles.detailValue, { color: palette.text }]} numberOfLines={1}>
                            {ticket.ticketTypeName || 'General Pass'}
                          </Text>
                        </View>
                        <View style={styles.detailCell}>
                          <Text style={[styles.detailLabel, { color: palette.sub }]}>
                            Venue
                          </Text>
                          <Text style={[styles.detailValue, { color: palette.text }]} numberOfLines={1}>
                            {ticket.eventLocation || 'Gate TBA'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.qrBox}>
                        {qrState.unlocked ? (
                          <View style={styles.qrInnerWhite}>
                            <VectorQRCode code={qrCode} size={136} />
                          </View>
                        ) : (
                          <View style={styles.qrLockedBox}>
                            <Ionicons name="lock-closed" size={24} color="#0A0A0B" />
                            <Text style={styles.qrLockedTitle}>{qrState.label}</Text>
                            <Text style={styles.qrLockedSub}>
                              QR opens 1 hour before event start
                            </Text>
                          </View>
                        )}
                        <Text style={styles.passCodeText} numberOfLines={1}>
                          {ticket.id}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.openPassBtn}
                        activeOpacity={0.88}
                        onPress={() => onOpenTicket?.(ticket)}
                      >
                        <Text style={styles.openPassBtnText}>Open full pass</Text>
                        <Ionicons name="arrow-forward" size={16} color="#F3F4F2" />
                      </TouchableOpacity>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1D1D1F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#F3F4F2',
  },
  countBadge: {
    minWidth: 40,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1D1D1F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  countBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#F3F4F2',
  },
  filterTrack: {
    flexDirection: 'row',
    backgroundColor: '#1D1D1F',
    borderRadius: 999,
    padding: 4,
    marginHorizontal: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  filterBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: '#F3F4F2',
  },
  filterText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#B9BCBF',
  },
  filterTextActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#0A0A0B',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  passStack: {
    paddingBottom: 24,
  },
  passCard: {
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  passCardExpanded: {
    marginBottom: 18,
    paddingBottom: 18,
  },
  passTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11,
  },
  passTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    lineHeight: 28,
    marginBottom: 6,
  },
  passMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  passMetaText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
  },
  passSeatsText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
  },
  expandedBody: {
    marginTop: 14,
  },
  dashedDivider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginBottom: 14,
  },
  detailGrid: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 16,
  },
  detailCell: {
    flex: 1,
  },
  detailLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    marginBottom: 2,
  },
  detailValue: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
  },
  qrBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  qrInnerWhite: {
    padding: 6,
    backgroundColor: '#FFFFFF',
  },
  qrLockedBox: {
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  qrLockedTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
    textAlign: 'center',
  },
  qrLockedSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#5A5D61',
    textAlign: 'center',
  },
  passCodeText: {
    marginTop: 8,
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11,
    color: '#5A5D61',
    letterSpacing: 0.4,
  },
  openPassBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#0A0A0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  openPassBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#F3F4F2',
  },
  emptyCard: {
    backgroundColor: '#1D1D1F',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 32,
    paddingHorizontal: 22,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#F3F4F2',
    marginBottom: 8,
  },
  emptySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#B9BCBF',
    textAlign: 'center',
    marginBottom: 20,
  },
  explorePill: {
    backgroundColor: '#F3F4F2',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  explorePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
  },
});
