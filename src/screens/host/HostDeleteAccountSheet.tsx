import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface HostDeleteAccountSheetProps {
  visible: boolean;
  eventName?: string;
  eventDateStr?: string;
  ticketsSold?: number;
  pendingPayout?: string;
  membershipName?: string;
  membershipMembers?: number;
  onClose: () => void;
  onGoToEvent?: () => void;
  onGoToMembership?: () => void;
  onConfirmDelete?: () => Promise<void> | void;
}

export const HostDeleteAccountSheet: React.FC<HostDeleteAccountSheetProps> = ({
  visible,
  eventName = '',
  eventDateStr = '',
  ticketsSold = 0,
  membershipName = '',
  membershipMembers = 0,
  onClose,
  onGoToEvent,
  onGoToMembership,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const isBlocked = Boolean(ticketsSold > 0 || membershipMembers > 0);
  const displayEventTitle =
    eventName && eventName.trim()
      ? eventName.trim() === eventName.trim().toUpperCase()
        ? eventName.trim().charAt(0).toUpperCase() + eventName.trim().slice(1).toLowerCase()
        : eventName.trim()
      : 'Active event';
  const displayTickets = ticketsSold;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.container}>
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
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            {isBlocked ? (
              <>
                <Text style={styles.heading}>You can&apos;t delete your account yet</Text>
                <Text style={styles.subtitle}>
                  People have paid for your events. Sort these out first so nobody loses money.
                </Text>

                {/* Blocking Reasons White Card */}
                <View style={styles.whiteCard}>
                  {ticketsSold > 0 && (
                    <TouchableOpacity
                      onPress={onGoToEvent || onClose}
                      activeOpacity={0.82}
                      style={styles.reasonRow}
                    >
                      <Image source={DiscoverPoster1} style={styles.eventThumb} resizeMode="cover" />
                      <View style={styles.reasonCopy}>
                        <Text style={styles.reasonTitle}>{displayEventTitle}</Text>
                        <Text style={styles.reasonSub}>
                          {displayTickets} paid {displayTickets === 1 ? 'ticket' : 'tickets'}
                          {eventDateStr ? `. ${eventDateStr}` : ''}
                        </Text>
                      </View>
                      <Text style={styles.goLink}>Go</Text>
                    </TouchableOpacity>
                  )}

                  {ticketsSold > 0 && membershipMembers > 0 && <View style={styles.divider} />}

                  {membershipMembers > 0 && (
                    <TouchableOpacity
                      onPress={onGoToMembership || onGoToEvent || onClose}
                      activeOpacity={0.82}
                      style={styles.reasonRow}
                    >
                      <View style={styles.starIconBox}>
                        <Ionicons name="star-outline" size={18} color="#111214" />
                      </View>
                      <View style={styles.reasonCopy}>
                        <Text style={styles.reasonTitle}>{membershipName || 'Crew membership'}</Text>
                        <Text style={styles.reasonSub}>
                          {membershipMembers} active {membershipMembers === 1 ? 'member' : 'members'}
                        </Text>
                      </View>
                      <Text style={styles.goLink}>Go</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.footerNote}>
                  With no events or money left, deleting takes one tap and a code check.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.heading}>Delete your account?</Text>
                <Text style={styles.subtitle}>
                  This removes your host account and hosted crews. This action cannot be undone.
                </Text>
              </>
            )}
          </ScrollView>

          <View style={styles.bottomBar}>
            {isBlocked ? (
              <TouchableOpacity
                onPress={onGoToEvent || onClose}
                activeOpacity={0.88}
                style={styles.blackPillBtn}
              >
                <Text style={styles.blackPillText}>Go to my event</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                disabled={isDeleting}
                onPress={async () => {
                  if (isDeleting) return;
                  if (!onConfirmDelete) {
                    onClose();
                    return;
                  }
                  setIsDeleting(true);
                  try {
                    await onConfirmDelete();
                  } catch (err: any) {
                    Alert.alert('Delete Failed', err?.message || 'Could not delete account. Please try again.');
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                activeOpacity={0.88}
                style={[styles.redPillBtn, isDeleting && { opacity: 0.7 }]}
              >
                <Text style={styles.blackPillText}>{isDeleting ? 'Deleting...' : 'Delete my account'}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={onClose} activeOpacity={0.75} style={styles.closeTextBtn}>
              <Text style={styles.closeLinkText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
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
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  closeCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    lineHeight: 35,
    color: '#111214',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    marginTop: 8,
    marginBottom: 18,
  },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  eventThumb: {
    width: 42,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#111214',
    marginRight: 12,
  },
  starIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: STONE_BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reasonCopy: {
    flex: 1,
    paddingRight: 8,
  },
  reasonTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  reasonSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  goLink: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
    paddingHorizontal: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEBE6',
  },
  footerNote: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
    marginTop: 14,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redPillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#B4281E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  closeTextBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  closeLinkText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    textDecorationLine: 'underline',
  },
});
