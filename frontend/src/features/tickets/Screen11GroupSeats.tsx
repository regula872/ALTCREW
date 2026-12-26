import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { Ticket } from '../../types';
import { ticketService } from '../../services/ticketService';
import { copyTextToClipboard } from '../../services/instagramService';

interface SeatStateItem {
  seatNumber: number;
  guestName: string;
  guestPhone?: string;
  status: 'open' | 'invited' | 'claimed';
  inviteLink?: string;
}

interface Screen11GroupSeatsProps {
  userName?: string;
  ticket?: Ticket;
  onBack: () => void;
}

export const Screen11GroupSeats: React.FC<Screen11GroupSeatsProps> = ({
  userName = 'Athlete',
  ticket,
  onBack,
}) => {
  const initialTotal = Math.max(2, Number(ticket?.quantity || ticket?.seats || 2));
  const [seats, setSeats] = useState<SeatStateItem[]>(() => {
    const arr: SeatStateItem[] = [{ seatNumber: 1, guestName: userName, status: 'claimed' }];
    for (let i = 2; i <= initialTotal; i++) {
      arr.push({
        seatNumber: i,
        guestName: '',
        status: 'open',
        inviteLink: `https://altcrew.in/pass/${ticket?.id || 'group'}?seat=${i}`,
      });
    }
    return arr;
  });

  useEffect(() => {
    if (!ticket?.id) return;
    let mounted = true;
    ticketService.getGroupSeats(ticket.id).then((res) => {
      if (mounted && res?.seats?.length) {
        setSeats(res.seats);
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, [ticket?.id]);

  const totalSeats = seats.length;
  const claimedCount = seats.filter((s) => s.status === 'claimed').length;

  const copyInviteLink = (seatNum?: number) => {
    const url = `https://altcrew.in/pass/${ticket?.id || 'group'}${seatNum ? `?seat=${seatNum}` : ''}`;
    copyTextToClipboard(url);
    Alert.alert('Invite link copied', `Share ${url} with friends to claim their seat.`);
  };

  const handleClaimSeat = async (seatNumber: number) => {
    setSeats((prev) =>
      prev.map((s) =>
        s.seatNumber === seatNumber ? { ...s, status: 'claimed', guestName: s.guestName || `Guest ${seatNumber}` } : s
      )
    );
    if (ticket?.id) {
      const updated = await ticketService.updateGroupSeatStatus(ticket.id, seatNumber, 'claimed');
      if (updated) setSeats(updated);
    }
  };

  const handleInviteSeat = async (seatNumber: number) => {
    setSeats((prev) =>
      prev.map((s) => (s.seatNumber === seatNumber ? { ...s, status: 'invited' } : s))
    );
    if (ticket?.id) {
      const res = await ticketService.inviteGroupSeat(ticket.id, seatNumber, `Seat ${seatNumber}`, '');
      if (res?.seats) setSeats(res.seats);
    }
    copyInviteLink(seatNumber);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.headerStep}>Group ticket • {totalSeats} seats</Text>
          <Text style={styles.headerSub}>{ticket?.ticketTypeName || 'Session Pass'} • Verified Group</Text>
        </View>

        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{claimedCount} of {totalSeats} seats claimed</Text>
        <Text style={styles.subtitle}>
          Each person claims their seat, picks their own pace and signs their own waiver.
        </Text>

        {seats.map((seat) => {
          const isOrganizer = seat.seatNumber === 1;
          const isClaimed = seat.status === 'claimed';
          const isInvited = seat.status === 'invited';

          return (
            <View key={seat.seatNumber} style={styles.seatRow}>
              {isOrganizer ? (
                <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarLetter}>Y</Text>
                </View>
              ) : (
                <View style={styles.numberCircle}>
                  <Text style={styles.numberText}>{seat.seatNumber}</Text>
                </View>
              )}

              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={styles.seatPerson}>
                  {isOrganizer
                    ? `You (${userName})`
                    : seat.guestName || (isClaimed ? 'Guest (Claimed)' : `Seat ${seat.seatNumber}`)}
                </Text>
                <Text style={styles.seatStatus}>
                  {isOrganizer
                    ? 'Claimed • Organizer seat • waiver at check-in'
                    : isClaimed
                    ? 'Claimed • waiver at check-in'
                    : isInvited
                    ? 'Invite sent • waiting for claim'
                    : 'Open seat'}
                </Text>
              </View>

              {isClaimed ? (
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
              ) : isInvited ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity onPress={() => handleClaimSeat(seat.seatNumber)} style={styles.claimActionBtn}>
                    <Text style={styles.claimActionText}>Mark claimed</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => copyInviteLink(seat.seatNumber)} style={styles.inviteActionBtn}>
                    <Text style={styles.inviteActionText}>Share</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity onPress={() => handleClaimSeat(seat.seatNumber)} style={styles.claimActionBtn}>
                    <Text style={styles.claimActionText}>Claim</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleInviteSeat(seat.seatNumber)} style={styles.inviteActionBtn}>
                    <Text style={styles.inviteActionText}>Invite</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}

        <Text style={styles.unclaimedHint}>
          Unclaimed seats get a reminder 24h before. You can reassign until check-in opens.
        </Text>
      </ScrollView>

      {/* Bottom CTA: Copy invite link */}
      <View style={styles.bottomBar}>
        <TouchableOpacity onPress={() => copyInviteLink()} activeOpacity={0.88} style={styles.copyBtn}>
          <Ionicons name="link-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.copyBtnText}>Copy invite link</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#262A37',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E212B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerStep: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  headerSub: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 24,
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161820',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#262A37',
    padding: 14,
    marginBottom: 10,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  numberCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#262A37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94A3B8',
  },
  seatPerson: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  seatStatus: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  claimActionBtn: {
    backgroundColor: '#262A37',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  claimActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inviteActionBtn: {
    backgroundColor: '#262A37',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  inviteActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  unclaimedHint: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginTop: 16,
    textAlign: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#14161D',
    borderTopWidth: 1,
    borderTopColor: '#262A37',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  copyBtn: {
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
