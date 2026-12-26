import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { copyTextToClipboard } from '../../services/instagramService';
import { ticketService } from '../../services/ticketService';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG, resolveBookingPoster } from './BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface Screen45MultiTicketsProps {
  event?: AltEvent;
  primaryTicket?: Ticket;
  friendName?: string;
  friendPhone?: string;
  onBack: () => void;
  onOpenMyTickets: () => void;
  onResendLink?: () => void;
}

export const Screen45MultiTickets: React.FC<Screen45MultiTicketsProps> = ({
  event,
  primaryTicket,
  friendName = 'Guest',
  friendPhone = '',
  onBack,
  onResendLink,
}) => {
  const { user } = useApp();
  const [linkCopied, setLinkCopied] = useState(false);

  const eventTitle = event?.title || primaryTicket?.eventTitle || 'Event';
  const dateDisplay = event?.dateDisplay || primaryTicket?.eventDateDisplay || 'Date TBA';
  const timeDisplay = event?.time || primaryTicket?.eventTime || '';
  const venueStr = event?.meetingPoint || event?.locationName || primaryTicket?.eventLocation || 'Location TBA';
  const shortVenue = venueStr.includes(',') ? venueStr.split(',').slice(-1)[0].trim() : venueStr;
  const posterSource = useMemo(() => resolveBookingPoster(event), [event]);

  const firstName = (user?.name || 'You').trim().split(/\s+/)[0];
  const ticketQty = primaryTicket?.quantity && primaryTicket.quantity > 1 ? primaryTicket.quantity : 2;
  const passLink = `https://altcrew.in/pass/${primaryTicket?.id || 'pass'}`;

  const handleResendLink = () => {
    const cleanPhone = friendPhone.replace(/[^0-9+]/g, '');
    const text = `Hey ${friendName}, claim your pass and sign the waiver for ${eventTitle}: ${passLink}`;
    const url = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
    if (primaryTicket?.id) {
      ticketService.inviteGroupSeat(primaryTicket.id, 2, friendName, friendPhone).catch(() => {});
    }
    Linking.openURL(url).catch(() => {
      Alert.alert('Link sent', `WhatsApp invite ready for ${friendName}.`);
    });
    if (onResendLink) onResendLink();
  };

  const handleCopyLink = () => {
    copyTextToClipboard(passLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2200);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
        <Text style={styles.topCenterTitle}>{ticketQty} tickets</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Event Summary Card */}
        <View style={styles.eventCard}>
          <Image source={posterSource} style={styles.eventThumb} resizeMode="cover" />
          <View style={styles.flexOne}>
            <Text style={styles.eventTitle} numberOfLines={1}>
              {eventTitle}
            </Text>
            <Text style={styles.eventMeta} numberOfLines={1}>
              {dateDisplay}, {timeDisplay}, {shortVenue}
            </Text>
          </View>
        </View>

        {/* Guests Waiver Status Card */}
        <View style={styles.guestsCard}>
          <View style={styles.guestRow}>
            <Image source={WelcomeCollageImg} style={styles.guestAvatar} />
            <View style={styles.flexOne}>
              <Text style={styles.guestName}>{firstName} (you)</Text>
              <Text style={styles.guestSub}>Medium. Waiver signed. Ready</Text>
            </View>
            <Ionicons name="checkmark" size={18} color="#217C53" />
          </View>

          <View style={styles.divider} />

          <View style={styles.guestRowTop}>
            <Image source={DiscoverPoster1} style={styles.guestAvatar} />
            <View style={styles.flexOne}>
              <Text style={styles.guestName}>{friendName}</Text>
              <Text style={styles.waiverMissingLabel}>Waiver not signed</Text>
              <Text style={styles.guestSubMulti}>
                His ticket works once he signs. Link sent on WhatsApp, Thu 7:10 PM
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={handleResendLink} activeOpacity={0.88}>
          <Ionicons name="chatbubble-outline" size={16} color="#FFFFFF" />
          <Text style={styles.blackPillText}>Send the link again</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.whitePillBtn} onPress={handleCopyLink} activeOpacity={0.88}>
          <Ionicons
            name={linkCopied ? 'checkmark-outline' : 'copy-outline'}
            size={16}
            color="#111214"
          />
          <Text style={styles.whitePillText}>{linkCopied ? 'Link copied' : 'Copy link'}</Text>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenterTitle: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  eventThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  eventTitle: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  eventMeta: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  guestsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  guestRowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  guestAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  guestName: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  guestSub: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  waiverMissingLabel: {
    fontSize: 12.5,
    color: '#B82E26',
    fontFamily: ONBOARDING_FONTS.semibold,
    marginTop: 2,
  },
  guestSubMulti: {
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEFEA',
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 10,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whitePillText: {
    color: '#111214',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
