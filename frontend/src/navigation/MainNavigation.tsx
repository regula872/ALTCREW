import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Platform,
  Modal,
  ScrollView,
  BackHandler,
  ToastAndroid,
  Animated,
  Easing,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, borderRadius } from '../theme';
import { useApp } from '../store/AppContext';
import { AltEvent, Community, CommunityClub, Ticket } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../utils/responsive';

// Screen Imports
import {
  Screen00RoleLanding,
  Screen01UserWelcome,
  Screen02Phone,
  Screen03Code,
  Screen04Name,
  Screen05Photo,
  Screen06Activities,
  Screen07Location,
  Screen02WelcomeBack,
  Screen08Offline,
  Screen08Notifications,
  Screen02SignIn,
  Screen03PickActivities,
} from '../features/auth';
import { Screen04Discover } from '../features/discovery/Screen04Discover';
import { Screen05SearchFilter } from '../features/discovery/Screen05SearchFilter';
import { Screen06EventDetails } from '../features/discovery/Screen06EventDetails';
import { Screen07EventChat } from '../features/discovery/Screen07EventChat';
import { Screen08BookingWho } from '../features/tickets/Screen08BookingWho';
import { Screen09PacePals } from '../features/tickets/Screen09PacePals';
import { Screen10YoureIn } from '../features/tickets/Screen10YoureIn';
import { Screen11GroupSeats } from '../features/tickets/Screen11GroupSeats';
import { Screen12MyTickets } from '../features/tickets/Screen12MyTickets';
import {
  Screen40PaymentFailed,
  Screen41SoldOut,
  Screen42Waitlist,
  Screen44WhoIsComing,
  Screen45MultiTickets,
  Screen47EventCancelled,
  Screen48CancelRefund,
  Screen49PassItOn,
  Screen51TicketPass,
  Screen54FlashAlbumOpen,
  Screen58PrivateFeedback,
} from '../features/tickets';
import { Screen13CheckIn } from '../features/checkin/Screen13CheckIn';
import { SmartWaiverScreen } from '../features/waivers/SmartWaiverScreen';
import {
  Screen14FlashAlbum,
  Screen15PhotoViewer,
  Screen60FlashAlbumFeed,
  Screen61PickPhotos,
  Screen62UploadSheet,
  Screen63PhotoViewer,
  Screen64ShareStory,
  Screen67AskToRemove,
  Screen68AlbumLocked,
  Screen69AlbumClosed,
} from '../features/albums';
import { photoDiscoveryService } from '../services/photoDiscoveryService';
import { albumService } from '../services/albumService';
import { eventService } from '../services/eventService';
import { authService, isValidDisplayName } from '../services/authService';
import { communityService } from '../services/communityService';
import { checkinService } from '../services/checkinService';
import { ticketService } from '../services/ticketService';
import { shoeService } from '../services/shoeService';
import { notificationService } from '../services/notificationService';
import { whatsappService, ALTCREW_OFFICIAL_WHATSAPP } from '../services/whatsappService';
import { hostStorage, HostPaymentStatus, HostBankDetails } from '../services/hostStorage';
import { ApiClient, resolveMediaUrl } from '../services/apiClient';
import { extractDateParts, getEventStartTime, getLateRegistrationStatus } from '../utils/ticketQr';
import { Screen18Community } from '../features/community/Screen18Community';
import { Screen19Membership } from '../features/community/Screen19Membership';
import { Screen13Saved } from '../features/discovery/Screen13Saved';
import { Screen14Crews } from '../features/community/Screen14Crews';
import { Screen15CrewDetail } from '../features/community/Screen15CrewDetail';
import {
  Screen70YouTab,
  Screen75EditProfile,
  Screen76LogoutSheet,
  Screen77DeleteAccount,
  WalletScreen,
} from '../features/profile';
import {
  Screen71ShoeLocker,
  Screen72AddPair,
  Screen73AfterSessionPrompt,
  Screen74ShoeHealth,
} from '../features/shoes';
import { PrivacyScreen } from '../features/profile/PrivacyScreen';
import { NotificationsScreen } from '../features/profile/NotificationsScreen';
import { Screen20AccountDeleted } from '../features/profile/Screen20AccountDeleted';

import { HowAltCrewWorksModal } from '../components/common/HowAltCrewWorksModal';
import { AltCrewLoadingOverlay, AltCrewOverlayMode } from '../components/common/AltCrewLoadingOverlay';
import { InAppNotificationBanner } from '../components/common/InAppNotificationBanner';
import { CompulsoryWaiverScreen } from '../features/waivers/CompulsoryWaiverScreen';
import {
  HostWelcomeScreen,
  HostPhoneScreen,
  HostCodeScreen,
  HostNameScreen,
  HostChoiceScreen,
  HostCrewIntroScreen,
  HostCrewInstagramScreen,
  HostCrewImportingScreen,
  HostCrewNameScreen,
  HostCrewActivitiesScreen,
  HostCrewCheckScreen,
  HostHomeScreen,
  HostCrewTabScreen,
  DevGalleryScreen,
  HostEventKindScreen,
  HostEventNameScreen,
  HostEventDescScreen,
  HostEventWhenScreen,
  HostEventWhereScreen,
  HostEventCoverScreen,
  HostEventPastPhotosScreen,
  HostEventPriceScreen,
  HostEventDetailsScreen,
  HostEventPreviewScreen,
  HostEventLiveScreen,
  HostSetupPaymentsScreen,
  HostPaymentsCheckingScreen,
  HostPaymentsMismatchScreen,
  HostPayoutsScreen,
  HostShareScreen,
  HostDraftSheet,
  HostDatePickerSheet,
  HostLocationSearchScreen,
  HostPhotoSheet,
  HostEventWaiverScreen,
  HostEventPaceGroupsScreen,
  HostEventScheduleScreen,
  HostEventRefundsScreen,
  HostEventQuestionsScreen,
  HostEventCoHostScreen,
  HostEventManageScreen,
  HostEventRecapScreen,
  HostFlashAlbumScreen,
  HostFlashAlbumRemovalRequestsScreen,
  FlashAlbumRemovalRequest,
  HostEventScanTicketScreen,
  HostEventGuestListScreen,
  HostEventSponsorsScreen,
  HostMembershipNameScreen,
  HostMembershipPriceScreen,
  HostMembershipPerksScreen,
  HostMembershipMembersScreen,
  HostNewBroadcastScreen,
  HostEventsTabScreen,
  HostYouTabScreen,
  HostEditCrewScreen,
  HostAddCrewFlowScreen,
  HostAllCrewsScreen,
  HostCrewTeamScreen,
} from '../screens/host';

export type ScreenId =
  | '01_welcome'
  | '01_user_welcome'
  | '02_phone'
  | '02_welcome_back'
  | '03_code'
  | '04_name'
  | '05_photo'
  | '06_activities'
  | '07_location'
  | '08_notifications'
  | '08_offline'
  | '02_signin'
  | '03_pick_activities'
  | '04_discover'
  | '05_search'
  | '06_event_details'
  | '07_event_chat'
  | '08_booking_who'
  | '09_pacepals'
  | 'compulsory_waiver'
  | '10_youre_in'
  | '11_group_seats'
  | '12_my_tickets'
  | '13_checkin'
  | '13_saved'
  | '14_crews'
  | '15_crew_detail'
  | 'smart_waiver'
  | '14_flash_album'
  | '15_photo_viewer'
  | '16_shoe_locker'
  | '17_add_pair'
  | '18_community'
  | '19_membership'
  | 'profile'
  | 'privacy'
  | 'notifications'
  | 'wallet'
  | '20_account_deleted'
  | 'host_welcome'
  | 'host_phone'
  | 'host_code'
  | 'host_name'
  | 'host_choice'
  | 'host_crew_intro'
  | 'host_crew_instagram'
  | 'host_crew_importing'
  | 'host_crew_name'
  | 'host_crew_activities'
  | 'host_crew_check'
  | 'host_home'
  | 'host_crew_tab'
  | 'host_edit_crew'
  | 'host_add_crew'
  | 'host_all_crews'
  | 'host_crew_team'
  | 'host_event_kind'
  | 'host_event_name'
  | 'host_event_desc'
  | 'host_event_when'
  | 'host_event_where'
  | 'host_event_cover'
  | 'host_event_past_photos'
  | 'host_event_price'
  | 'host_event_details'
  | 'host_event_preview'
  | 'host_event_live'
  | 'host_setup_payments'
  | 'host_payments_checking'
  | 'host_payments_mismatch'
  | 'host_payouts'
  | 'host_share_sheet'
  | 'host_event_draft'
  | 'host_event_calendar'
  | 'host_location_search'
  | 'host_photo_sheet'
  | 'host_event_waiver'
  | 'host_event_pace_groups'
  | 'host_event_schedule'
  | 'host_event_refunds'
  | 'host_event_questions'
  | 'host_event_co_host'
  | 'host_event_manage'
  | 'host_event_recap'
  | 'host_flash_album'
  | 'host_flash_album_removals'
  | 'host_event_scan_ticket'
  | 'host_event_guest_list'
  | 'host_event_sponsors'
  | 'host_membership_name'
  | 'host_membership_price'
  | 'host_membership_perks'
  | 'host_membership_members'
  | 'host_new_broadcast'
  | 'host_events_tab'
  | 'host_you_tab'
  | 'host_my_crews'
  | 'host_logout'
  | 'host_delete_account'
  | '40_payment_failed'
  | '41_sold_out'
  | '42_waitlist'
  | '44_who_is_coming'
  | '45_multi_tickets'
  | '47_event_cancelled'
  | '48_cancel_refund'
  | '48b_ticket_cancelled'
  | '49_pass_it_on'
  | '49b_sent_to_friend'
  | '51_ticket_pass'
  | '52_ticket_options'
  | '53_ticket_day_of'
  | '54_scanned_flash_album'
  | '58_private_feedback'
  | '60_flash_album'
  | '61_pick_photos'
  | '62_upload_sheet'
  | '63_photo_viewer'
  | '63m_my_photo_viewer'
  | '64_share_story'
  | '67_ask_to_remove'
  | '68_album_locked'
  | '69_album_closed'
  | '70_you_tab'
  | '71_shoe_locker'
  | '72_add_pair'
  | '73_after_session_prompt'
  | '74_shoe_health'
  | '75_edit_profile'
  | '76_logout'
  | '77_delete_account'
  | 'dev_gallery';

const EMPTY_FALLBACK_EVENT: AltEvent = {
  id: 'evt_fallback',
  title: 'Community Session',
  activity: 'Running',
  communityId: 'comm_general',
  communityName: 'AltCrew Community',
  hostName: 'Host Captain',
  date: new Date().toISOString().split('T')[0],
  dateDisplay: 'Upcoming Session',
  time: '6:00 AM',
  meetingPoint: 'Location to be announced',
  locationCity: 'Bengaluru',
  coordinates: { latitude: 12.9716, longitude: 77.5946 },
  distanceKm: 0,
  coverImage: '',
  description: 'Community workout and session',
  isRecurring: false,
  levels: [{ id: 'lvl_1', name: 'Open to All', description: 'Captain' }],
  ticketTypes: [{ id: 'tt_1', name: 'Community Pass', price: 0, quantity: 100, availableQuantity: 100, description: 'RSVP' }],
  capacity: 100,
  attendeeCount: 0,
  refundPolicy: 'Flexible cancellations',
  waiver: { id: 'wv_std', title: 'Smart Waiver', content: 'Standard terms', version: '1.0', required: true },
  status: 'upcoming',
  albumStatus: 'open',
  isAlbumPinned: false,
};

export const MainNavigation: React.FC = () => {
  const { user, logout, setSessionUser, updateProfile, setRole, role, isAuthenticated, isAuthReady, isOnline, events, tickets, notifications, setActiveTicket, refreshEvents, refreshTickets, refreshNotifications, refreshProfile, setUserLocation, deleteAccount, saveTicket } = useApp();
  const insets = useSafeAreaInsets();
  const { isTablet, contentMaxWidth } = useResponsive();

  const [currentScreen, setCurrentScreen] = useState<ScreenId>('01_user_welcome');
  const [isReturningUser, setIsReturningUser] = useState<boolean>(false);
  const [history, setHistory] = useState<ScreenId[]>([]);
  const historyRef = useRef<ScreenId[]>([]);
  const currentScreenRef = useRef<ScreenId>('01_user_welcome');
  const lastBackPressRef = useRef<number>(0);

  // Keep references synchronized for Android hardware back callback
  useEffect(() => {
    currentScreenRef.current = currentScreen;
  }, [currentScreen]);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const navDirectionRef = useRef<'forward' | 'back' | 'tab'>('forward');
  const isFirstScreenMountRef = useRef(true);
  const didInitialSessionRouteRef = useRef(false);
  const hasExplicitNavRef = useRef(false);
  const programmaticHashRef = useRef<string | null>(null);
  const isPublishingEventRef = useRef(false);
  const isLoggingOutRef = useRef(false);
  const isRequestingOtpRef = useRef(false);
  const lastPublishedEventRef = useRef<{ sig: string; at: number } | null>(null);
  const draftPublishKeyRef = useRef<string | null>(null);
  const transitionAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const milestoneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [milestoneOverlay, setMilestoneOverlay] = useState<{
    visible: boolean;
    mode: AltCrewOverlayMode;
    title: string;
    subtitle?: string;
  }>({ visible: false, mode: 'loading', title: '' });

  const triggerMilestone = useCallback(
    (mode: AltCrewOverlayMode, title: string, subtitle?: string, durationMs = 1100) => {
      if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
      setMilestoneOverlay({ visible: true, mode, title, subtitle });
      milestoneTimerRef.current = setTimeout(() => {
        setMilestoneOverlay((prev) => ({ ...prev, visible: false }));
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
    };
  }, []);

  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const screenSlideAnim = useRef(new Animated.Value(0)).current;
  const screenSlideYAnim = useRef(new Animated.Value(0)).current;
  const screenScaleAnim = useRef(new Animated.Value(1)).current;

  // Silky 60fps editorial depth-glide transition across screens
  useEffect(() => {
    if (isFirstScreenMountRef.current) {
      isFirstScreenMountRef.current = false;
      return;
    }

    transitionAnimRef.current?.stop();

    const dir = navDirectionRef.current;
    const isBack = dir === 'back';
    const isTab = dir === 'tab';
    const duration = isTab ? 210 : isBack ? 215 : 265;
    const editorialEase = Easing.bezier(0.16, 1, 0.3, 1);

    screenSlideAnim.setValue(isTab ? 0 : isBack ? -24 : 28);
    screenSlideYAnim.setValue(isTab ? 6 : 0);
    screenScaleAnim.setValue(isTab ? 0.986 : isBack ? 0.988 : 0.976);
    screenFadeAnim.setValue(0);

    const anim = Animated.parallel([
      Animated.timing(screenFadeAnim, {
        toValue: 1,
        duration,
        easing: editorialEase,
        useNativeDriver: true,
      }),
      Animated.timing(screenSlideAnim, {
        toValue: 0,
        duration,
        easing: editorialEase,
        useNativeDriver: true,
      }),
      Animated.timing(screenSlideYAnim, {
        toValue: 0,
        duration,
        easing: editorialEase,
        useNativeDriver: true,
      }),
      Animated.timing(screenScaleAnim, {
        toValue: 1,
        duration,
        easing: editorialEase,
        useNativeDriver: true,
      }),
    ]);

    transitionAnimRef.current = anim;
    anim.start();

    return () => {
      anim.stop();
    };
  }, [currentScreen, screenFadeAnim, screenSlideAnim, screenSlideYAnim, screenScaleAnim]);

  const syncActiveTabForScreen = useCallback((screen: ScreenId) => {
    if (['04_discover', '05_search', '06_event_details', '13_saved'].includes(screen)) {
      setActiveTab('Discover');
    } else if (['12_my_tickets'].includes(screen)) {
      setActiveTab('Tickets');
    } else if (['14_crews', '15_crew_detail', '18_community', '19_membership'].includes(screen)) {
      setActiveTab('Crews');
    } else if (['profile', '70_you_tab', 'privacy', 'notifications', 'wallet', '71_shoe_locker', '16_shoe_locker', '72_add_pair', '17_add_pair', '74_shoe_health', '75_edit_profile'].includes(screen)) {
      setActiveTab('Profile');
    }
  }, []);

  const syncWebHash = useCallback((screen: ScreenId, replace: boolean = false) => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const nextHash = `#/${screen}`;
    if (window.location.hash === nextHash) return;
    if (replace && window.history?.replaceState) {
      window.history.replaceState(null, '', nextHash);
      return;
    }
    programmaticHashRef.current = nextHash;
    window.location.hash = nextHash;
  }, []);

  /**
   * Pushes the current screen to history and transitions smoothly to nextScreen.
   */
  const navigateTo = useCallback((nextScreen: ScreenId, replace: boolean = false) => {
    hasExplicitNavRef.current = true;
    const prevScreen = currentScreenRef.current;
    if (nextScreen === prevScreen) return;
    navDirectionRef.current = 'forward';

    if (replace) {
      setHistory((prev) => {
        if (prev.length === 0) return prev;
        if (prev[prev.length - 1] === nextScreen) {
          const trimmed = prev.slice(0, -1);
          historyRef.current = trimmed;
          return trimmed;
        }
        return prev;
      });
    } else {
      const attendeeTabRoots: ScreenId[] = ['04_discover', '12_my_tickets', '14_crews', '70_you_tab', 'profile'];
      const hostTabRoots: ScreenId[] = ['host_home', 'host_events_tab', 'host_crew_tab', 'host_you_tab'];
      if (
        (attendeeTabRoots.includes(prevScreen) && attendeeTabRoots.includes(nextScreen)) ||
        (hostTabRoots.includes(prevScreen) && hostTabRoots.includes(nextScreen))
      ) {
        navDirectionRef.current = 'tab';
      }
      setHistory((prev) => {
        if (attendeeTabRoots.includes(prevScreen) && attendeeTabRoots.includes(nextScreen)) {
          const next: ScreenId[] = nextScreen === '04_discover' ? [] : ['04_discover'];
          historyRef.current = next;
          return next;
        }
        if (hostTabRoots.includes(prevScreen) && hostTabRoots.includes(nextScreen)) {
          const next: ScreenId[] = nextScreen === 'host_home' ? [] : ['host_home'];
          historyRef.current = next;
          return next;
        }
        if (prev[prev.length - 1] === prevScreen) {
          historyRef.current = prev;
          return prev;
        }
        const terminalScreens: ScreenId[] = [
          'host_event_live',
          '10_youre_in',
          '08_notifications',
          '20_account_deleted',
          '48b_ticket_cancelled',
          '49b_sent_to_friend',
        ];
        if (terminalScreens.includes(prevScreen)) {
          historyRef.current = prev;
          return prev;
        }
        const next = [...prev, prevScreen];
        historyRef.current = next;
        return next;
      });
    }

    currentScreenRef.current = nextScreen;
    setCurrentScreen(nextScreen);
    syncWebHash(nextScreen, replace);
    syncActiveTabForScreen(nextScreen);
  }, [syncWebHash, syncActiveTabForScreen]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handleHashChange = () => {
        const currentHash = window.location.hash;
        if (programmaticHashRef.current && programmaticHashRef.current === currentHash) {
          programmaticHashRef.current = null;
          return;
        }
        const hash = currentHash.replace('#/', '').replace('#', '') as ScreenId;
        if (hash && hash !== currentScreenRef.current) {
          const idxInHistory = historyRef.current.lastIndexOf(hash);
          if (idxInHistory >= 0) {
            navDirectionRef.current = 'back';
            const trimmed = historyRef.current.slice(0, idxInHistory);
            historyRef.current = trimmed;
            setHistory(trimmed);
          } else {
            navDirectionRef.current = 'back';
          }
          currentScreenRef.current = hash;
          setCurrentScreen(hash);
          syncActiveTabForScreen(hash);
        }
      };
      if (window.location.hash) {
        const initialHash = window.location.hash.replace('#/', '').replace('#', '');
        if (initialHash && initialHash !== '01_user_welcome' && initialHash !== '01_welcome') {
          hasExplicitNavRef.current = true;
        }
        handleHashChange();
      }
      window.addEventListener('hashchange', handleHashChange);
      return () => window.removeEventListener('hashchange', handleHashChange);
    }
  }, [syncActiveTabForScreen]);

  // Auto-restore an already-authenticated attendee/host session on app launch/reload
  useEffect(() => {
    if (!isAuthReady || didInitialSessionRouteRef.current) return;
    didInitialSessionRouteRef.current = true;

    if (hasExplicitNavRef.current) return;
    if (currentScreenRef.current !== '01_user_welcome' && currentScreenRef.current !== '01_welcome') return;
    if (!isAuthenticated || !user || (!user.phone && !user.email)) return;

    const trimmedName = (user.name || '').trim();
    const isPlaceholder = ['athlete', 'altcrew athlete', 'host captain', 'host', 'user'].includes(
      trimmedName.toLowerCase()
    );
    const targetScreen: ScreenId =
      role === 'organiser'
        ? 'host_home'
        : trimmedName && !isPlaceholder
          ? '04_discover'
          : '04_name';

    if (trimmedName) {
      setOnboardingName(trimmedName);
    }
    if (user.phone) {
      setOnboardingPhone(user.phone.replace(/\D/g, '').slice(-10));
    }
    if (Array.isArray(user.activityInterests) && user.activityInterests.length > 0) {
      setUserSelectedActivities(user.activityInterests as string[]);
    }
    setIsReturningUser(true);
    setHistory([]);
    historyRef.current = [];
    if (targetScreen === '04_discover') {
      setActiveTab('Discover');
    }
    currentScreenRef.current = targetScreen;
    setCurrentScreen(targetScreen);
    syncWebHash(targetScreen, true);
  }, [isAuthReady, isAuthenticated, user, role, syncWebHash]);

  /**
   * Pops previous screen from stack and navigates back with smooth motion.
   * If history is empty, falls back gracefully to Discover or exits cleanly.
   */
  const goBack = useCallback((): boolean => {
    navDirectionRef.current = 'back';
    if (historyRef.current.length > 0) {
      const prevHistory = [...historyRef.current];
      const previousScreen = prevHistory.pop()!;
      historyRef.current = prevHistory;
      setHistory(prevHistory);

      currentScreenRef.current = previousScreen;
      setCurrentScreen(previousScreen);
      syncWebHash(previousScreen, true);
      syncActiveTabForScreen(previousScreen);
      return true;
    }

    const curr = currentScreenRef.current;
    if (curr === '01_user_welcome') {
      if (isAuthenticated && user) {
        currentScreenRef.current = '04_discover';
        setCurrentScreen('04_discover');
        syncWebHash('04_discover', true);
        syncActiveTabForScreen('04_discover');
        return true;
      }
      return false;
    }

    if (curr.startsWith('host_')) {
      if (curr === 'host_welcome') {
        setRole('attendee');
        setActiveTab('Discover');
        const fallbackHome: ScreenId = isAuthenticated && user ? '04_discover' : '01_welcome';
        currentScreenRef.current = fallbackHome;
        setCurrentScreen(fallbackHome);
        syncWebHash(fallbackHome, true);
        syncActiveTabForScreen(fallbackHome);
        return true;
      }
      if (curr === 'host_home') {
        return false;
      }
      const hostStepBackMap: Partial<Record<ScreenId, ScreenId>> = {
        host_phone: isAuthenticated && user ? '04_discover' : 'host_welcome',
        host_code: 'host_phone',
        host_name: 'host_code',
        host_choice: 'host_name',
        host_photo_sheet: 'host_name',
        host_crew_intro: 'host_choice',
        host_crew_instagram: 'host_crew_intro',
        host_crew_importing: 'host_crew_instagram',
        host_crew_name: 'host_crew_instagram',
        host_crew_activities: 'host_crew_name',
        host_crew_check: 'host_crew_activities',
        host_add_crew: 'host_crew_tab',
        host_all_crews: 'host_crew_tab',
        host_crew_team: 'host_crew_tab',
        host_edit_crew: 'host_crew_tab',
        host_events_tab: 'host_home',
        host_crew_tab: 'host_home',
        host_you_tab: 'host_home',
        host_new_broadcast: 'host_home',
        host_setup_payments: 'host_home',
        host_payments_checking: 'host_home',
        host_payments_mismatch: 'host_setup_payments',
        host_payouts: 'host_home',
        host_event_kind: 'host_home',
        host_event_name: 'host_event_kind',
        host_event_desc: 'host_event_name',
        host_event_when: 'host_event_desc',
        host_event_where: 'host_event_when',
        host_location_search: 'host_event_where',
        host_event_cover: 'host_event_where',
        host_event_past_photos: 'host_event_cover',
        host_event_price: 'host_event_cover',
        host_event_details: 'host_event_price',
        host_event_co_host: 'host_event_details',
        host_event_sponsors: 'host_event_details',
        host_event_preview: 'host_event_details',
        host_event_live: 'host_home',
        host_event_manage: 'host_events_tab',
        host_event_recap: 'host_event_manage',
        host_event_guest_list: 'host_event_manage',
        host_event_scan_ticket: 'host_event_manage',
        host_flash_album: 'host_event_manage',
        host_flash_album_removals: 'host_flash_album',
        host_share_sheet: 'host_home',
      };
      const targetHost: ScreenId = hostStepBackMap[curr] || 'host_home';
      if (targetHost === '04_discover') {
        setRole('attendee');
        setActiveTab('Discover');
      }
      currentScreenRef.current = targetHost;
      setCurrentScreen(targetHost);
      syncWebHash(targetHost, true);
      syncActiveTabForScreen(targetHost);
      return true;
    }

    const attendeeStepBackMap: Partial<Record<ScreenId, ScreenId>> = {
      '01_welcome': '01_user_welcome',
      '02_phone': '01_welcome',
      '02_welcome_back': '01_user_welcome',
      '02_signin': '01_user_welcome',
      '03_code': isReturningUser ? '02_welcome_back' : '02_phone',
      '04_name': '03_code',
      '06_activities': '04_name',
      '05_photo': '06_activities',
      '07_location': '05_photo',
      '08_notifications': '07_location',
      '05_search': '04_discover',
      '06_event_details': '04_discover',
      '07_event_chat': '06_event_details',
      '08_booking_who': '06_event_details',
      '09_pacepals': '08_booking_who',
      compulsory_waiver: '08_booking_who',
      '41_sold_out': '06_event_details',
      '42_waitlist': '06_event_details',
      '44_who_is_coming': '06_event_details',
      '10_youre_in': '04_discover',
      '11_group_seats': '12_my_tickets',
      '12_my_tickets': '04_discover',
      '13_checkin': '12_my_tickets',
      smart_waiver: '12_my_tickets',
      '40_payment_failed': '12_my_tickets',
      '45_multi_tickets': '12_my_tickets',
      '47_event_cancelled': '12_my_tickets',
      '48_cancel_refund': '12_my_tickets',
      '48b_ticket_cancelled': '12_my_tickets',
      '49_pass_it_on': '12_my_tickets',
      '49b_sent_to_friend': '12_my_tickets',
      '51_ticket_pass': '12_my_tickets',
      '53_ticket_day_of': '12_my_tickets',
      '54_scanned_flash_album': '12_my_tickets',
      '58_private_feedback': '12_my_tickets',
      '14_crews': '04_discover',
      '15_crew_detail': '14_crews',
      '18_community': '14_crews',
      '19_membership': '14_crews',
      '14_flash_album': '12_my_tickets',
      '60_flash_album': '12_my_tickets',
      '61_pick_photos': '60_flash_album',
      '62_upload_sheet': '60_flash_album',
      '63_photo_viewer': '60_flash_album',
      '63m_my_photo_viewer': '60_flash_album',
      '64_share_story': '60_flash_album',
      '67_ask_to_remove': '60_flash_album',
      '68_album_locked': '12_my_tickets',
      '69_album_closed': '12_my_tickets',
      '70_you_tab': '04_discover',
      profile: '04_discover',
      '13_saved': '70_you_tab',
      '71_shoe_locker': '70_you_tab',
      '16_shoe_locker': '70_you_tab',
      '72_add_pair': '71_shoe_locker',
      '17_add_pair': '71_shoe_locker',
      '73_after_session_prompt': '71_shoe_locker',
      '74_shoe_health': '71_shoe_locker',
      '75_edit_profile': '70_you_tab',
      '76_logout': '70_you_tab',
      '77_delete_account': '70_you_tab',
      privacy: '70_you_tab',
      notifications: '70_you_tab',
      wallet: '70_you_tab',
    };
    const attendeePrev = attendeeStepBackMap[curr];
    if (attendeePrev) {
      currentScreenRef.current = attendeePrev;
      setCurrentScreen(attendeePrev);
      syncWebHash(attendeePrev, true);
      syncActiveTabForScreen(attendeePrev);
      return true;
    }

    if (curr !== '04_discover') {
      const targetAttendee: ScreenId = isAuthenticated && user ? '04_discover' : '01_welcome';
      setActiveTab('Discover');
      currentScreenRef.current = targetAttendee;
      setCurrentScreen(targetAttendee);
      syncWebHash(targetAttendee, true);
      syncActiveTabForScreen(targetAttendee);
      return true;
    }

    if (Platform.OS === 'android' && curr === '04_discover') {
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastBackPressRef.current = now;
      ToastAndroid.show('Press back again to exit Alt Crew', ToastAndroid.SHORT);
      return true;
    }

    return false;
  }, [setRole, isAuthenticated, user, isReturningUser, syncWebHash, syncActiveTabForScreen]);

  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [authMode, setAuthMode] = useState<'phone' | 'email'>('phone');
  const [onboardingPhone, setOnboardingPhone] = useState<string>('');
  const [onboardingOtp, setOnboardingOtp] = useState<string>('');
  const [onboardingName, setOnboardingName] = useState<string>('');
  const [onboardingPhotoUri, setOnboardingPhotoUri] = useState<string | undefined>(undefined);
  const [onboardingActivities, setOnboardingActivities] = useState<string[]>(['RUNNING', 'TREKKING']);
  const [activeTab, setActiveTab] = useState<'Discover' | 'Tickets' | 'Crews' | 'Profile' | 'Locker'>('Discover');
  const [selectedEvent, setSelectedEvent] = useState<AltEvent | undefined>(undefined);
  const activeEvent = selectedEvent || events[0] || EMPTY_FALLBACK_EVENT;
  const [bookingTier, setBookingTier] = useState({ name: 'Single', price: 199, seats: 1 });
  const [selectedPace, setSelectedPace] = useState('Easy, chatting');
  const [viewerPhotoIndex, setViewerPhotoIndex] = useState(1);
  const [viewerPhotoId, setViewerPhotoId] = useState<string | undefined>(undefined);
  const [viewerPhotoUri, setViewerPhotoUri] = useState<string | undefined>(undefined);
  const [viewerPhotoUploader, setViewerPhotoUploader] = useState<string | undefined>(undefined);
  const [multiTicketGuest, setMultiTicketGuest] = useState<{ name: string; phone: string } | null>(null);
  const [userSelectedActivities, setUserSelectedActivities] = useState<string[]>([]);
  const [shoeScreenMode, setShoeScreenMode] = useState<'log_run' | 'add_shoe'>('log_run');
  const [signatureSvgD, setSignatureSvgD] = useState<string>('');
  const [bookedTicketId, setBookedTicketId] = useState<string>('TKT-20413');
  const [bookedTicket, setBookedTicket] = useState<Ticket | undefined>(undefined);
  const [selectedClubForEvent, setSelectedClubForEvent] = useState<CommunityClub | undefined>(undefined);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | undefined>(undefined);
  const [checkInSource, setCheckInSource] = useState<'my_tickets' | 'youre_in'>('my_tickets');
  const [groupSeatsSource, setGroupSeatsSource] = useState<'my_tickets' | 'youre_in'>('my_tickets');
  const [hostedCrews, setHostedCrews] = useState<Community[]>([]);
  const [hostPhone, setHostPhone] = useState<string>(user?.phone ? user.phone.replace(/^\+91\s*/, '') : '');
  const [hostOtp, setHostOtp] = useState<string>('');
  const [isHostLoginMode, setIsHostLoginMode] = useState<boolean>(false);
  const [hostName, setHostName] = useState<string>(user?.name || '');
  const [hostPhotoUri, setHostPhotoUri] = useState<string | null>(null);
  const [hostInstagram, setHostInstagram] = useState<string>('');
  const [hostCrewName, setHostCrewName] = useState<string>('');
  const [hostCrewSlug, setHostCrewSlug] = useState<string>('');
  const [hostCrewCoverUri, setHostCrewCoverUri] = useState<string | null>(null);
  const [hostCrewLogoUri, setHostCrewLogoUri] = useState<string | null>(null);
  const [hostActivities, setHostActivities] = useState<string[]>(user?.activityInterests && user.activityInterests.length > 0 ? user.activityInterests : ['Running']);
  const [hostSelectedGoal, setHostSelectedGoal] = useState<'crew' | 'event'>('crew');
  const [createdEventKind, setCreatedEventKind] = useState<string>('RUN');
  const [createdEventName, setCreatedEventName] = useState<string>('');
  const [createdEventHostedBy, setCreatedEventHostedBy] = useState<string>('');
  const [createdEventDesc, setCreatedEventDesc] = useState<string>('');
  const getDefaultEventWhen = () => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    return {
      date: iso,
      time: '6:00',
      ampm: 'AM',
      duration: '2 HR',
      isWeekly: false,
    };
  };
  const [createdEventWhen, setCreatedEventWhen] = useState<{
    date: string;
    time: string;
    ampm: string;
    duration: string;
    isWeekly: boolean;
  }>(getDefaultEventWhen);
  const [createdEventWhere, setCreatedEventWhere] = useState<{
    locationName: string;
    tips: string;
  }>({
    locationName: '',
    tips: '',
  });
  const [hasCreatedHostEvent, setHasCreatedHostEvent] = useState<boolean>(false);
  const [createdEventCover, setCreatedEventCover] = useState<'orange' | 'cobalt' | 'green' | 'pink' | 'gray'>('orange');
  const [createdEventCoverUri, setCreatedEventCoverUri] = useState<string | null>(null);
  const [createdEventPastPhotos, setCreatedEventPastPhotos] = useState<string[]>([]);
  const [youKmLogged, setYouKmLogged] = useState<number>(0);
  const [flashAlbumRemovalRequests, setFlashAlbumRemovalRequests] = useState<FlashAlbumRemovalRequest[]>([]);
  const [createdEventPrice, setCreatedEventPrice] = useState<{
    priceType: 'FREE' | 'PAID' | 'DONATION';
    price: number;
    originalPrice?: number;
    discountEnabled?: boolean;
    discountType?: 'percentage' | 'flat';
    discountValue?: number;
    bulkDiscounts?: Array<{ minQuantity: number; discountType: 'percentage' | 'flat'; discountValue: number }>;
    capacity: number;
    gateway?: 'razorpay' | 'direct_upi';
    feePayer?: 'host' | 'buyer';
  }>({
    priceType: 'FREE',
    price: 0,
    originalPrice: 0,
    discountEnabled: false,
    discountType: 'percentage',
    discountValue: 0,
    bulkDiscounts: [],
    capacity: 30,
    gateway: 'razorpay',
    feePayer: 'host',
  });
  const [createdEventRefundRule, setCreatedEventRefundRule] = useState<string>('full_1_day');
  const [createdEventRefundsCustomized, setCreatedEventRefundsCustomized] = useState<boolean>(false);
  const [eventBuilderSessionKey, setEventBuilderSessionKey] = useState<number>(0);
  const [isAddingAnotherCrew, setIsAddingAnotherCrew] = useState<boolean>(false);
  const [newCrewName, setNewCrewName] = useState<string>('');
  const [newCrewSlug, setNewCrewSlug] = useState<string>('');
  const [newCrewCoverUri, setNewCrewCoverUri] = useState<string | null>(null);
  const [newCrewLogoUri, setNewCrewLogoUri] = useState<string | null>(null);
  const [newCrewActivities, setNewCrewActivities] = useState<string[]>(['Running']);
  const [createdMembershipName, setCreatedMembershipName] = useState<string>('');
  const [createdMembershipPrice, setCreatedMembershipPrice] = useState<number>(0);
  const [createdMembershipPerks, setCreatedMembershipPerks] = useState<string[]>([]);
  const [hasPublishedMembership, setHasPublishedMembership] = useState<boolean>(false);
  const [showMembershipSavedToast, setShowMembershipSavedToast] = useState<boolean>(false);
  const [hasSetupPayments, setHasSetupPayments] = useState<boolean>(false);
  const [hostPaymentStatus, setHostPaymentStatus] = useState<HostPaymentStatus>('not_setup');
  const [hostBankDetails, setHostBankDetails] = useState<HostBankDetails | null>(null);
  const [activeHostEvent, setActiveHostEvent] = useState<AltEvent | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [createdEventCoHost, setCreatedEventCoHost] = useState<{ phone: string; permissions?: any } | null>(null);
  const [hostEventTickets, setHostEventTickets] = useState<Ticket[]>([]);
  const [waitlistQueuePosition, setWaitlistQueuePosition] = useState<number>(1);
  const [membershipDashboardData, setMembershipDashboardData] = useState<{
    membershipName: string;
    monthlyNet: number;
    leftThisMonth: number;
    members: Array<{ id: string; name: string; subtitle: string; avatar?: any }>;
  }>({
    membershipName: 'Membership',
    monthlyNet: 0,
    leftThisMonth: 0,
    members: [],
  });

  // Synchronize live attendee profile & shoe mileage when viewing the You tab
  useEffect(() => {
    if (currentScreen !== '70_you_tab' && currentScreen !== 'profile') return;
    let mounted = true;
    refreshProfile().catch(() => { });
    shoeService
      .getShoes()
      .then((shoes) => {
        if (!mounted || !Array.isArray(shoes)) return;
        const totalKm = shoes.reduce((sum, s) => sum + (Number(s.distanceKm) || 0), 0);
        setYouKmLogged(Math.round(totalKm * 10) / 10);
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, [currentScreen]);

  // Refresh live events when viewing host dashboard or event management screens (plus 10s live sync)
  useEffect(() => {
    const isHostLiveScreen =
      currentScreen === 'host_home' ||
      currentScreen === 'host_events_tab' ||
      currentScreen === 'host_crew_tab' ||
      currentScreen === 'host_event_manage' ||
      currentScreen === 'host_event_recap' ||
      currentScreen === 'host_event_guest_list' ||
      currentScreen === 'host_event_scan_ticket';
    if (!isHostLiveScreen) return;

    refreshEvents().catch(() => { });
    const timer = setInterval(() => {
      if (ApiClient.isOnline()) {
        refreshEvents().catch(() => { });
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [currentScreen]);

  // Keep activeHostEvent synced with fresh server event data (attendeeCount, status, capacity)
  useEffect(() => {
    if (!activeHostEvent?.id || !Array.isArray(events) || events.length === 0) return;
    const latest = events.find((e) => e.id === activeHostEvent.id);
    if (!latest) return;
    if (
      latest.attendeeCount !== activeHostEvent.attendeeCount ||
      latest.capacity !== activeHostEvent.capacity ||
      latest.status !== activeHostEvent.status ||
      latest.title !== activeHostEvent.title
    ) {
      setActiveHostEvent(latest);
    }
  }, [events, activeHostEvent]);

  // Synchronize live event tickets for host event views (only for events/crews owned by active user)
  useEffect(() => {
    const myPhoneDigits = (hostPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
    const activeEventPhoneDigits = ((activeHostEvent as any)?.hostPhone || '').replace(/\D/g, '').slice(-10);
    const activeEventOwned = Boolean(
      activeHostEvent &&
      user?.id &&
      (
        (activeHostEvent as any).hostOwnerId === user.id ||
        (myPhoneDigits && activeEventPhoneDigits && myPhoneDigits === activeEventPhoneDigits) ||
        hostedCrews.some((c) => c.id === activeHostEvent.communityId && c.hostOwnerId === user.id)
      )
    );
    if (
      activeEventOwned &&
      activeHostEvent?.id &&
      (currentScreen === 'host_event_manage' ||
        currentScreen === 'host_event_recap' ||
        currentScreen === 'host_event_guest_list' ||
        currentScreen === 'host_event_scan_ticket')
    ) {
      ticketService
        .getEventTickets(activeHostEvent.id)
        .then((t: Ticket[]) => {
          if (Array.isArray(t)) setHostEventTickets(t);
        })
        .catch((err: any) => console.warn('[HOST] Failed to load event tickets:', err));
    }
    if (
      activeEventOwned &&
      activeHostEvent?.id &&
      (currentScreen === 'host_event_manage' ||
        currentScreen === 'host_flash_album' ||
        currentScreen === 'host_flash_album_removals')
    ) {
      albumService
        .getRemovalRequests(activeHostEvent.id)
        .then((reqs) => {
          if (Array.isArray(reqs)) setFlashAlbumRemovalRequests(reqs);
        })
        .catch(() => { });
    }
    if (currentScreen === 'host_membership_members' || currentScreen === 'host_home') {
      const targetCrew =
        hostedCrews.find((c) => c.name && hostCrewName && c.name.toLowerCase() === hostCrewName.toLowerCase()) ||
        hostedCrews[0];
      if (targetCrew?.id && user?.id && targetCrew.hostOwnerId === user.id) {
        communityService
          .getMembershipMembers(targetCrew.id)
          .then((data) => {
            if (data) setMembershipDashboardData(data);
          })
          .catch(() => { });
      }
    }
  }, [activeHostEvent?.id, currentScreen, hostedCrews, hostCrewName, user?.id]);

  const [createdEventPaceGroups, setCreatedEventPaceGroups] = useState<any[]>([]);
  const [createdEventWaiver, setCreatedEventWaiver] = useState<any | null>(null);
  const [createdEventSchedule, setCreatedEventSchedule] = useState<any[]>([]);
  const [createdEventQuestions, setCreatedEventQuestions] = useState<any[]>([]);
  const [createdEventSponsors, setCreatedEventSponsors] = useState<any[]>([]);

  // Synchronize host user profile, saved host details, and hosted crews
  useEffect(() => {
    let isMounted = true;
    const syncHostDetails = async () => {
      try {
        const phoneToLookup = hostPhone || (user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '');
        if (!phoneToLookup && !user?.id) {
          return;
        }
        const saved = phoneToLookup ? await hostStorage.getHostProfile(phoneToLookup) : null;
        if (isMounted && saved) {
          const validSavedName = isValidDisplayName(saved.name) ? saved.name.trim() : '';
          const validUserName = isValidDisplayName(user?.name) ? user!.name.trim() : '';
          const preferredName = validSavedName || validUserName;
          if (preferredName && (!isValidDisplayName(hostName) || hostName !== preferredName)) {
            setHostName(preferredName);
          }
          if (validSavedName && !validUserName && updateProfile) {
            updateProfile({ name: validSavedName }).catch(() => { });
          }
          if (saved.photoUri && !hostPhotoUri) setHostPhotoUri(saved.photoUri);
          if (saved.crewName && (!hostCrewName || hostCrewName === 'YOUR CREW')) setHostCrewName(saved.crewName);
          if (saved.crewSlug && (!hostCrewSlug || hostCrewSlug === 'your-crew')) setHostCrewSlug(saved.crewSlug);
          if (saved.activities && saved.activities.length > 0) setHostActivities(saved.activities);
          if (saved.hasCreatedHostEvent) setHasCreatedHostEvent(true);
          if (saved.membership) {
            if (saved.membership.name) setCreatedMembershipName(saved.membership.name);
            if (saved.membership.price !== undefined) setCreatedMembershipPrice(saved.membership.price);
            if (saved.membership.perks && saved.membership.perks.length > 0) setCreatedMembershipPerks(saved.membership.perks);
            if (saved.membership.hasPublished) setHasPublishedMembership(true);
          }
          if (saved.hasSetupPayments !== undefined) setHasSetupPayments(saved.hasSetupPayments);
          if (saved.paymentStatus) setHostPaymentStatus(saved.paymentStatus);
          else if (saved.hasSetupPayments) setHostPaymentStatus('verified');
          if (saved.bankDetails) setHostBankDetails(saved.bankDetails);
          if (saved.activeEventId && !activeHostEvent) {
            const found = events.find(e => e.id === saved.activeEventId);
            if (found) {
              setActiveHostEvent(found);
              setHasCreatedHostEvent(true);
            }
          }
        } else if (isMounted) {
          if (isValidDisplayName(user?.name) && !isValidDisplayName(hostName)) {
            setHostName(user!.name.trim());
          }
          if (user?.phone && !hostPhone) setHostPhone(user.phone.replace(/\D/g, '').slice(-10));
        }

        // Fetch hosted crews owned by the active user
        const list = await communityService.getMyHostedCommunities();
        const ownedCrews = (list || []).filter(
          (c) => !user?.id || c.hostOwnerId === user.id || (hostPhone && (c as any).hostPhone?.replace(/\D/g, '').slice(-10) === hostPhone.replace(/\D/g, '').slice(-10))
        );

        // Match existing events strictly by owner ID, phone, or owned crew ID (never by display name alone)
        if (isMounted && !activeHostEvent && events.length > 0 && user?.id) {
          const cleanHostPhone = (hostPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
          const isHostMatch = (e: AltEvent) =>
            (e as any).hostOwnerId === user.id ||
            (Boolean(cleanHostPhone) &&
              Boolean((e as any).hostPhone) &&
              String((e as any).hostPhone).replace(/\D/g, '').slice(-10) === cleanHostPhone) ||
            ownedCrews.some((c) => c.id === e.communityId);
          const matching =
            events.find((e) => e.status !== 'cancelled' && isHostMatch(e)) ||
            events.find(isHostMatch);
          if (matching) {
            setActiveHostEvent(matching);
            setHasCreatedHostEvent(true);
          }
        }

        if (isMounted) {
          const activeComm = await communityService.getActiveHostCommunity().catch(() => undefined);
          const preferredId = activeComm?.id;
          const orderedCrews = preferredId
            ? [
              ...ownedCrews.filter((c) => c.id === preferredId),
              ...ownedCrews.filter((c) => c.id !== preferredId),
            ]
            : ownedCrews;
          setHostedCrews(orderedCrews);
          if (orderedCrews.length > 0) {
            if (!hostCrewName || hostCrewName === 'YOUR CREW') {
              setHostCrewName(orderedCrews[0].name);
              setHostCrewSlug(orderedCrews[0].handle || orderedCrews[0].name.toLowerCase().replace(/\s+/g, '-'));
            }
            if (!hasPublishedMembership && orderedCrews[0].membershipTiers && orderedCrews[0].membershipTiers.length > 0) {
              const tier = orderedCrews[0].membershipTiers[0];
              setCreatedMembershipName(tier.name);
              setCreatedMembershipPrice(tier.priceMonthly || tier.priceAnnual || 0);
              setCreatedMembershipPerks(tier.perks || []);
              setHasPublishedMembership(true);
            }
          }
        }
      } catch (err) {
        console.warn('[HOST] Failed to sync host details:', err);
      }
    };
    syncHostDetails();
    return () => { isMounted = false; };
  }, [user, hostPhone, events]);
  const [createdEventCity, setCreatedEventCity] = useState<string>('');
  const [createdEventCoordinates, setCreatedEventCoordinates] = useState<{ latitude: number; longitude: number }>({
    latitude: 12.9716,
    longitude: 77.5946,
  });

  // Android Mobile Hardware & Edge-Swipe Back Gesture Handler
  useEffect(() => {
    const handleHardwareBackPress = () => {
      // 1. Close open overlay modals first
      if (showHowItWorks) {
        setShowHowItWorks(false);
        return true;
      }
      // 2. Perform page-by-page back return navigation
      return goBack();
    };

    const backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleHardwareBackPress
    );
    return () => backSubscription.remove();
  }, [goBack, showHowItWorks]);

  // Tab switching handles (Discover, Tickets, Crews, Profile)
  const handleTabPress = (tab: 'Discover' | 'Tickets' | 'Crews' | 'Profile' | 'Locker') => {
    setActiveTab(tab);
    let target: ScreenId = '04_discover';
    if (tab === 'Discover') target = '04_discover';
    else if (tab === 'Tickets') target = '12_my_tickets';
    else if (tab === 'Crews') target = '14_crews';
    else if (tab === 'Locker') target = '71_shoe_locker';
    else if (tab === 'Profile') target = '70_you_tab';

    if (target !== currentScreen) {
      navigateTo(target);
    }
  };

  const showTabBar = [
    '04_discover',
    '12_my_tickets',
    '13_saved',
    '14_crews',
    '18_community',
    'profile',
    '70_you_tab',
  ].includes(currentScreen);

  const clearOptionalEventDetails = () => {
    setCreatedEventPaceGroups([]);
    setCreatedEventSchedule([]);
    setCreatedEventWaiver(null);
    setCreatedEventQuestions([]);
    setCreatedEventRefundRule('full_1_day');
    setCreatedEventRefundsCustomized(false);
    setCreatedEventCoHost(null);
    setCreatedEventSponsors([]);
  };

  const resetEventDraft = () => {
    draftPublishKeyRef.current = null;
    setEditingEventId(null);
    setCreatedEventKind('RUN');
    setCreatedEventName('');
    setCreatedEventHostedBy('');
    setCreatedEventDesc('');
    setCreatedEventWhen(getDefaultEventWhen());
    setCreatedEventWhere({ locationName: '', tips: '' });
    setCreatedEventCity('');
    setCreatedEventCoordinates({ latitude: 12.9716, longitude: 77.5946 });
    setCreatedEventCover('orange');
    setCreatedEventCoverUri(null);
    setCreatedEventPastPhotos([]);
    setCreatedEventPrice({
      priceType: 'FREE',
      price: 0,
      capacity: 30,
      gateway: 'razorpay',
      feePayer: 'host',
    });
    clearOptionalEventDetails();
    setEventBuilderSessionKey((k) => k + 1);
  };

  const startNewEventFlow = () => {
    resetEventDraft();
    navigateTo('host_event_kind');
  };

  const startNewCrewFlow = () => {
    setIsAddingAnotherCrew(true);
    setNewCrewName('');
    setNewCrewSlug('');
    setNewCrewCoverUri(null);
    setNewCrewActivities(['Running']);
    navigateTo('host_crew_intro');
  };

  const getHostBroadcastsList = () => {
    const annItems = (hostedCrews[0]?.announcements || []).map((a: any) => ({
      id: a.id,
      title: (a.title || 'Crew broadcast').replace(/^📢\s*/, ''),
      subtitle: a.content || 'Sent to crew',
      message: a.content || '',
      createdAt: a.createdAt,
      targetGroup: a.targetGroup,
    }));
    const seenKeys = new Set(annItems.map((a) => `${a.title}::${a.message}`));
    const notifItems = notifications
      .filter((n) => n.category === 'community')
      .map((n) => ({
        id: n.id,
        title: n.title.replace(/^📢\s*/, ''),
        subtitle: n.message || n.subtitle || 'Sent to crew',
        message: n.message || n.subtitle || '',
        createdAt: (n as any).createdAt || (n as any).timestamp,
        targetGroup: (n as any).targetGroup,
      }))
      .filter((n) => !seenKeys.has(`${n.title}::${n.message}`));
    return [...annItems, ...notifItems];
  };

  const exitEventBuilderToHome = (clearDraft: boolean = false) => {
    draftPublishKeyRef.current = null;
    setEditingEventId(null);
    if (clearDraft) {
      resetEventDraft();
    }
    setHistory([]);
    historyRef.current = [];
    navigateTo('host_home', true);
  };

  const startEditingEvent = (evt: AltEvent) => {
    setEditingEventId(evt.id);
    setCreatedEventKind((evt.activity || 'RUN').toUpperCase());
    setCreatedEventName(evt.title || '');
    setCreatedEventHostedBy(
      evt.communityId === 'comm_solo' || (evt.communityName && evt.hostName && evt.communityName === evt.hostName)
        ? `Just you, ${evt.hostName}`
        : (evt.communityName || '')
    );
    setCreatedEventDesc(evt.description || '');
    const rawTime = (evt.time || '6:00 AM').trim();
    const ampmMatch = rawTime.match(/\b(AM|PM)\b/i);
    setCreatedEventWhen({
      date: evt.date || createdEventWhen.date,
      time: rawTime.replace(/\s*(AM|PM)$/i, '').trim() || '6:00',
      ampm: ampmMatch ? ampmMatch[1].toUpperCase() : 'AM',
      duration: evt.duration || '2 HR',
      isWeekly: Boolean(evt.isRecurring),
    });
    setCreatedEventWhere({
      locationName: evt.meetingPoint || evt.locationName || '',
      tips: evt.coverPageSettings?.meetingTips || '',
    });
    setCreatedEventCity(evt.locationCity || '');
    if (evt.coordinates) {
      setCreatedEventCoordinates(evt.coordinates);
    }
    const themeFromCover = evt.coverImage?.startsWith('theme:')
      ? evt.coverImage.slice(6)
      : evt.coverPageSettings?.coverTheme || 'orange';
    setCreatedEventCover((themeFromCover as any) || 'orange');
    setCreatedEventCoverUri(evt.coverImage && !evt.coverImage.startsWith('theme:') ? evt.coverImage : null);
    const price = evt.isPaidEvent === false ? 0 : (evt.eventPrice ?? evt.ticketTypes?.[0]?.price ?? 0);
    setCreatedEventPrice({
      priceType: price > 0 ? 'PAID' : 'FREE',
      price,
      originalPrice: evt.originalPrice ?? price,
      discountEnabled: Boolean(evt.discountEnabled),
      discountType: evt.discountType || 'percentage',
      discountValue: evt.discountValue || 0,
      bulkDiscounts: Array.isArray(evt.bulkDiscounts) ? evt.bulkDiscounts : [],
      capacity: evt.capacity || 30,
      gateway: 'razorpay',
      feePayer: 'host',
    });
    setCreatedEventRefundRule(
      (evt.refundPolicy || '').toLowerCase().includes('3 day')
        ? 'full_3_days'
        : (evt.refundPolicy || '').toLowerCase().includes('non')
          ? 'no_refunds'
          : 'full_1_day'
    );
    setCreatedEventRefundsCustomized(true);
    setCreatedEventPaceGroups(Array.isArray(evt.levels) ? evt.levels : []);
    setCreatedEventSchedule(
      Array.isArray(evt.agenda)
        ? evt.agenda.map((a, idx) => ({ id: `sch_${idx}`, time: a.time, title: a.title }))
        : []
    );
    setCreatedEventWaiver(evt.waiver || null);
    setCreatedEventSponsors(Array.isArray(evt.sponsors) ? evt.sponsors : []);
    setCreatedEventQuestions(Array.isArray(evt.questionnaire) ? evt.questionnaire : []);
    if (Array.isArray(evt.coHosts) && evt.coHosts.length > 0 && evt.coHosts[0]?.phone) {
      const ch = evt.coHosts[0];
      setCreatedEventCoHost({
        phone: ch.phone || '',
        permissions: {
          checkIn: ch.canCheckIn ?? true,
          sendBroadcasts: ch.canSendBroadcasts ?? Boolean(ch.canManageAttendees),
          editEvent: ch.canEditEvent ?? Boolean(ch.canManageAttendees),
        },
      });
    } else {
      setCreatedEventCoHost(null);
    }
    navigateTo('host_event_name');
  };

  const handleSwitchActiveCrew = async (crewId: string) => {
    const chosen = hostedCrews.find((c) => c.id === crewId);
    if (!chosen) return;
    setHostCrewName(chosen.name);
    setHostCrewSlug(chosen.handle || chosen.name.toLowerCase().replace(/\s+/g, '-'));
    if (chosen.primaryActivity) {
      setHostActivities([chosen.primaryActivity]);
    }
    await communityService.setActiveHostCommunity(chosen.id).catch(() => { });
    const crewEvt =
      events.find((e) => e.communityId === chosen.id && e.status !== 'cancelled') ||
      events.find((e) => e.communityId === chosen.id) ||
      null;
    setActiveHostEvent(crewEvt);
    if (hostPhone) {
      await hostStorage
        .saveHostProfile(hostPhone, {
          crewName: chosen.name,
          crewSlug: chosen.handle,
          activeEventId: crewEvt?.id || null,
          isHostOnboarded: true,
        })
        .catch(() => { });
    }
  };

  const handlePublishCurrentEvent = async (customOverrides?: {
    priceType?: 'FREE' | 'PAID' | 'DONATION';
    price?: number;
    capacity?: number;
    theme?: string;
    coverUri?: string | null;
  }) => {
    if (isPublishingEventRef.current) {
      return;
    }

    const publishSig = [
      createdEventName.replace(/\n/g, ' ').trim(),
      createdEventKind,
      createdEventWhen.date,
      createdEventWhen.time,
      createdEventWhere.locationName.trim(),
    ].join('::');

    if (
      lastPublishedEventRef.current &&
      lastPublishedEventRef.current.sig === publishSig &&
      Date.now() - lastPublishedEventRef.current.at < 8000
    ) {
      return;
    }

    isPublishingEventRef.current = true;
    if (!draftPublishKeyRef.current) {
      draftPublishKeyRef.current = `pub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    try {
      const { year: targetYear, month: targetMonth, day: targetDay } = extractDateParts(createdEventWhen.date || '18');
      const eventDate = new Date(targetYear, targetMonth, targetDay);
      const isoDate = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}`;
      const timeWithAmpm = `${createdEventWhen.time} ${createdEventWhen.ampm}`;
      if (!editingEventId) {
        const startDt = getEventStartTime({ date: isoDate, time: timeWithAmpm });
        if (startDt && startDt.getTime() <= Date.now()) {
          Alert.alert(
            'Past event time',
            'Events cannot be created for a past date or time. Please choose a future start time.'
          );
          navigateTo('host_event_when');
          return;
        }
      }
      const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dateDisplay = `${dayNames[eventDate.getDay()]} ${eventDate.getDate()} ${monthNames[eventDate.getMonth()]}`;

      const activityMap: Record<string, string> = {
        RUN: 'Running',
        RUNNING: 'Running',
        RIDE: 'Cycling',
        CYCLE: 'Cycling',
        CYCLING: 'Cycling',
        TREK: 'Trekking',
        TREKKING: 'Trekking',
        YOGA: 'Yoga',
        HYROX: 'HIIT',
        HIIT: 'HIIT',
        CROSSFIT: 'Strength',
        STRENGTH: 'Strength',
        SWIM: 'Swimming',
        SWIMMING: 'Swimming',
        FOOTBALL: 'Football',
        PICKLEBALL: 'Pickleball',
        DANCE: 'Dance',
        WALK: 'Walking',
        WALKING: 'Walking',
        CLIMB: 'Climbing',
        CLIMBING: 'Climbing',
        HIKING: 'Hiking',
        TRIATHLON: 'Triathlon',
        OTHER: 'Running',
      };
      const activityName = activityMap[createdEventKind.toUpperCase()] || 'Running';

      const effPriceType = customOverrides?.priceType || createdEventPrice.priceType;
      const effPrice = customOverrides?.price !== undefined ? customOverrides.price : createdEventPrice.price;
      const effCapacity = customOverrides?.capacity || createdEventPrice.capacity || 50;
      const isPaid = effPriceType === 'PAID' || effPriceType === 'DONATION';
      const priceVal = isPaid ? effPrice : 0;
      const chosenTheme = customOverrides?.theme || createdEventCover || 'orange';
      const resolvedCustomCover =
        customOverrides?.coverUri !== undefined ? customOverrides.coverUri : createdEventCoverUri;
      const finalCoverImage = resolvedCustomCover ? resolvedCustomCover : `theme:${chosenTheme}`;
      const isSoloHost = createdEventHostedBy.toLowerCase().startsWith('just you');

      const eventPayload: Omit<AltEvent, 'id' | 'distanceKm' | 'attendeeCount' | 'status' | 'albumStatus' | 'isAlbumPinned'> & {
        idempotencyKey?: string;
      } = {
        idempotencyKey: draftPublishKeyRef.current || undefined,
        title: createdEventName.replace(/\n/g, ' ').trim() || 'Community Session',
        activity: activityName as any,
        communityId: isSoloHost
          ? 'comm_solo'
          : (hostedCrews[0]?.id || (hostCrewSlug ? `comm_${hostCrewSlug.replace(/[^a-zA-Z0-9]/g, '_')}` : 'comm_general')),
        communityName: isSoloHost
          ? (hostName || user?.name || 'Solo Host')
          : (hostedCrews[0]?.name || hostCrewName || 'Your Crew'),
        hostName: hostName || user?.name || 'Host',
        hostAvatar: hostPhotoUri || user?.avatarUrl || '',
        coverImage: finalCoverImage,
        date: isoDate,
        dateDisplay: dateDisplay,
        time: `${createdEventWhen.time} ${createdEventWhen.ampm}`,
        duration: createdEventWhen.duration || '2 HR',
        meetingPoint: createdEventWhere.locationName?.trim() || 'Community Assembly Base',
        locationCity: (() => {
          const loc = `${createdEventWhere.locationName || ''} ${createdEventCity || ''}`.toLowerCase();
          if (loc.includes('hyderabad')) return 'Hyderabad';
          if (
            loc.includes('vizag') ||
            loc.includes('visakhapatnam') ||
            loc.includes('gajuwaka') ||
            loc.includes('mvp colony') ||
            loc.includes('rushikonda') ||
            loc.includes('kailasagiri') ||
            loc.includes('madhurawada')
          ) {
            return 'Vizag';
          }
          if (loc.includes('vijayawada')) return 'Vijayawada';
          if (loc.includes('chennai')) return 'Chennai';
          if (loc.includes('mumbai')) return 'Mumbai';
          if (loc.includes('delhi')) return 'New Delhi';
          if (createdEventCity) return createdEventCity;
          return user?.location?.city || 'Bengaluru';
        })(),
        coordinates: createdEventCoordinates || { latitude: 12.9716, longitude: 77.5946 },
        description: createdEventDesc || `Join ${hostCrewName || 'our crew'} for an energized ${activityName} session.`,
        capacity: effCapacity,
        isPaidEvent: isPaid,
        eventPrice: priceVal,
        originalPrice: isPaid ? (createdEventPrice.originalPrice ?? priceVal) : 0,
        discountEnabled: effPriceType === 'PAID' && Boolean(createdEventPrice.discountEnabled),
        discountType: createdEventPrice.discountType || 'percentage',
        discountValue: effPriceType === 'PAID' && createdEventPrice.discountEnabled ? (createdEventPrice.discountValue || 0) : 0,
        bulkDiscounts: effPriceType === 'PAID' && Array.isArray(createdEventPrice.bulkDiscounts) ? createdEventPrice.bulkDiscounts : [],
        refundPolicy:
          createdEventRefundRule === 'full_3_days'
            ? 'Full refund up to 3 days before the event start.'
            : createdEventRefundRule === 'full_1_day'
              ? 'Full refund up to 24 hours before the event start.'
              : createdEventRefundRule === 'no_refunds' || !createdEventRefundRule?.trim()
                ? 'Non-refundable.'
                : createdEventRefundRule.trim(),
        ticketTypes: [
          {
            id: `tt_${Date.now()}`,
            name: effPriceType === 'DONATION'
              ? 'Community Donation Pass'
              : isPaid
                ? 'General Entry Pass'
                : 'Free Community Pass',
            price: priceVal,
            quantity: effCapacity,
            availableQuantity: effCapacity,
            description: isPaid ? 'Full access to event session' : 'Complimentary RSVP',
          },
        ],
        levels: createdEventPaceGroups.length > 0
          ? createdEventPaceGroups
          : [
            { id: 'lvl_easy', name: 'Easy Pace', description: 'Social & conversational' },
            { id: 'lvl_med', name: 'Medium Pace', description: 'Steady aerobic tempo' },
            { id: 'lvl_fast', name: 'Fast Pace', description: 'Challenging pace group' },
          ],
        waiver: createdEventWaiver || {
          id: `wv_${Date.now()}`,
          title: `${createdEventName.replace(/\n/g, ' ')} Safety Waiver`,
          content: 'I understand and accept all physical activity safety guidelines and acknowledge inherent risks.',
          version: '1.0',
          required: true,
        },
        isRecurring: createdEventWhen.isWeekly,
        agenda: createdEventSchedule.length > 0
          ? createdEventSchedule.map(s => ({ time: s.time, title: s.title }))
          : undefined,
        coverPageSettings: {
          ...(createdEventSchedule.length > 0
            ? { schedule: createdEventSchedule.map(s => ({ time: s.time, item: s.title })) }
            : {}),
          coverTheme: chosenTheme,
          ...(createdEventWhere.tips.trim() ? { meetingTips: createdEventWhere.tips.trim() } : {}),
        },
        sponsors: createdEventSponsors.length > 0
          ? createdEventSponsors.map(s => ({
            id: s.id,
            name: s.name,
            tier: 'Community Partner' as const,
            websiteUrl: s.link,
            logoUrl: s.logoUri || undefined,
          }))
          : undefined,
        questionnaire: createdEventQuestions.length > 0
          ? createdEventQuestions.map((q, i) => ({
            id: q.id || `q_${i}`,
            question: (q.question || q.title || '').trim() || `Question ${i + 1}`,
            required: Boolean(q.required),
            type: (
              q.type === 'pick_one' || q.type === 'choice'
                ? 'choice'
                : q.type === 'yes_no' || q.type === 'boolean'
                  ? 'boolean'
                  : q.type === 'phone_number' || q.type === 'phone'
                    ? 'phone'
                    : 'text'
            ) as 'text' | 'choice' | 'boolean' | 'phone',
            ...(Array.isArray(q.options) && q.options.length > 0 ? { options: q.options } : {}),
          }))
          : undefined,
        coHosts: createdEventCoHost
          ? [
            {
              id: `cohost_${createdEventCoHost.phone.replace(/\D/g, '').slice(-10) || Date.now()}`,
              name: 'Co-Host',
              role: 'Co-Host',
              phone: createdEventCoHost.phone,
              canCheckIn: Boolean(createdEventCoHost.permissions?.checkIn ?? true),
              canSendBroadcasts: Boolean(createdEventCoHost.permissions?.sendBroadcasts),
              canEditEvent: Boolean(createdEventCoHost.permissions?.editEvent),
              canManageAttendees: Boolean(
                createdEventCoHost.permissions?.editEvent || createdEventCoHost.permissions?.sendBroadcasts
              ),
            },
          ]
          : undefined,
      };

      const savedEvent = editingEventId
        ? await eventService.updateEvent(editingEventId, eventPayload)
        : await eventService.createEvent(eventPayload);
      const pastPhotosToUpload = [...createdEventPastPhotos];
      resetEventDraft();
      if (pastPhotosToUpload.length > 0) {
        const uploaderId = user?.id || 'usr_host';
        const uploaderName = hostName || user?.name || 'Host';
        for (let i = 0; i < pastPhotosToUpload.length; i += 5) {
          const batch = pastPhotosToUpload.slice(i, i + 5);
          try {
            await albumService.uploadBatch(savedEvent.id, uploaderId, uploaderName, batch);
          } catch (uploadErr) {
            console.warn('[HOST] Event photo batch upload notice:', uploadErr);
          }
        }
      }
      setActiveHostEvent(savedEvent);
      setHasCreatedHostEvent(true);
      lastPublishedEventRef.current = { sig: publishSig, at: Date.now() };
      draftPublishKeyRef.current = null;
      await refreshEvents();
      await hostStorage.saveHostProfile(hostPhone, {
        hasCreatedHostEvent: true,
        activeEventId: savedEvent.id,
        isHostOnboarded: true,
      });
      setHistory([]);
      historyRef.current = [];
      triggerMilestone('success', 'Your event is live', 'Share the link with your crew', 1200);
      navigateTo('host_event_live', true);
    } catch (err: any) {
      console.error('[HOST] Event publishing failed:', err);
      Alert.alert(
        'Event Creation Failed',
        err?.message || 'Unable to publish event to the server. Please check your connection and try again.'
      );
    } finally {
      isPublishingEventRef.current = false;
    }
  };

  const resetAllNavSessionState = () => {
    isPublishingEventRef.current = false;
    lastPublishedEventRef.current = null;
    draftPublishKeyRef.current = null;
    setOnboardingPhone('');
    setOnboardingOtp('');
    setHostOtp('');
    setOnboardingName('');
    setOnboardingPhotoUri(undefined);
    setOnboardingActivities([]);
    setIsReturningUser(false);
    setUserSelectedActivities([]);
    setSelectedEvent(undefined);
    setBookedTicket(undefined);
    setMultiTicketGuest(null);
    setSelectedCommunityId(undefined);

    setHostName('');
    setHostPhone('');
    setHostPhotoUri(null);
    setHostInstagram('');
    setHostCrewName('');
    setHostCrewSlug('');
    setHostActivities(['Running']);
    setCreatedEventKind('RUN');
    setCreatedEventName('');
    setCreatedEventHostedBy('');
    setCreatedEventDesc('');
    setCreatedEventCity('');
    setCreatedEventCover('orange');
    setCreatedEventCoverUri(null);
    setCreatedEventPastPhotos([]);
    setYouKmLogged(0);
    setHasCreatedHostEvent(false);
    setActiveHostEvent(null);
    setEditingEventId(null);
    setCreatedMembershipName('');
    setCreatedMembershipPrice(0);
    setCreatedMembershipPerks([]);
    setHasPublishedMembership(false);
    setShowMembershipSavedToast(false);
    setHasSetupPayments(false);
    setHostPaymentStatus('not_setup');
    setHostBankDetails(null);
    setHostedCrews([]);
    setIsHostLoginMode(false);
    setHostSelectedGoal('crew');
  };

  /**
   * Logs out active host session, purges user/host cache & tokens, resets states,
   * and cleanly redirects back to the host welcome screen so a new host/crew can be created.
   */
  const handleHostLogout = async (targetScreen: ScreenId = 'host_welcome') => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logout();
    } catch (e: any) {
      console.log('[AUTH] Logout note:', e?.message || e);
    } finally {
      isLoggingOutRef.current = false;
    }

    try {
      if (hostPhone) {
        await hostStorage.clearHostProfile(hostPhone);
      }
      await hostStorage.clearCurrentHostSession();
    } catch (e: any) {
      console.log('[HOST] Clear host profile note:', e?.message || e);
    }

    resetAllNavSessionState();

    setRole(targetScreen === 'host_welcome' ? 'organiser' : 'attendee');
    setActiveTab('Discover');
    setHistory([]);
    historyRef.current = [];

    navigateTo(targetScreen, true);
  };

  /**
   * Deletes the active host/user account on the backend, clears host & app session state,
   * and navigates to the Account Deleted screen.
   */
  const handleHostDeleteAccount = async () => {
    try {
      await deleteAccount();
    } catch (e: any) {
      console.log('[AUTH] Delete account note:', e?.message || e);
    }
    try {
      if (hostPhone) {
        await hostStorage.clearHostProfile(hostPhone);
      }
      await hostStorage.clearCurrentHostSession();
    } catch (e: any) {
      console.log('[HOST] Clear host profile note:', e?.message || e);
    }
    resetAllNavSessionState();
    setRole('attendee');
    setActiveTab('Discover');
    setHistory([]);
    historyRef.current = [];
    navigateTo('20_account_deleted', true);
  };

  const resolveValidName = (...candidates: (string | null | undefined)[]): string => {
    for (const candidate of candidates) {
      if (isValidDisplayName(candidate)) {
        return candidate.trim();
      }
    }
    return '';
  };

  /**
   * Switches from Host view back to Attendee view while preserving the account's
   * entered display name, phone number, and profile avatar across role switches.
   */
  const handleSwitchToAttendeeView = async (options?: { syncEventLocation?: boolean }) => {
    triggerMilestone('loading', 'Switching to guest view', 'Loading events near you', 950);
    const effectiveName = resolveValidName(hostName, user?.name, onboardingName);
    const effectiveAvatar = hostPhotoUri || user?.avatarUrl || onboardingPhotoUri || undefined;
    const cleanPhone10 = (hostPhone || user?.phone || onboardingPhone || '').replace(/\D/g, '').slice(-10);
    const effectivePhone = cleanPhone10.length === 10 ? `+91${cleanPhone10}` : user?.phone;

    if (effectiveName) {
      setOnboardingName(effectiveName);
    }
    if (effectiveAvatar && !onboardingPhotoUri) {
      setOnboardingPhotoUri(effectiveAvatar);
    }

    setRole('attendee');
    setActiveTab('Discover');

    if (updateProfile) {
      await updateProfile({
        role: 'attendee',
        ...(effectiveName ? { name: effectiveName } : {}),
        ...(effectiveAvatar ? { avatarUrl: effectiveAvatar } : {}),
        ...(effectivePhone ? { phone: effectivePhone } : {}),
      });
    }

    if (options?.syncEventLocation && activeHostEvent?.locationCity) {
      await setUserLocation({
        city: activeHostEvent.locationCity,
        address: activeHostEvent.meetingPoint || `${activeHostEvent.locationCity}, India`,
        coordinates: {
          latitude: activeHostEvent.coordinates?.latitude || 12.9716,
          longitude: activeHostEvent.coordinates?.longitude || 77.5946,
        },
        isCurrentLocation: true,
      });
    }

    await refreshEvents();
    setHistory([]);
    historyRef.current = [];
    navigateTo('04_discover', true);
  };

  /**
   * Switches from Guest/Attendee mode to Host mode WITHOUT logging out or forcing
   * an already-authenticated user back through "Get started" / OTP onboarding.
   */
  const handleSwitchToHostMode = async () => {
    triggerMilestone('loading', 'Switching to host mode', 'Opening your host dashboard', 950);
    if (!isAuthenticated || !user) {
      setRole('organiser');
      navigateTo('host_welcome');
      return;
    }

    const cleanPhone = (hostPhone || user.phone || onboardingPhone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone && cleanPhone !== hostPhone) {
      setHostPhone(cleanPhone);
    }

    const savedHost = cleanPhone
      ? await hostStorage.getHostProfile(cleanPhone)
      : await hostStorage.getHostProfile();

    const hasLocalHostSetup = Boolean(
      hostedCrews.length > 0 ||
      hasCreatedHostEvent ||
      (hostCrewName && hostCrewName.trim() && hostCrewName !== 'YOUR CREW') ||
      (savedHost &&
        (savedHost.isHostOnboarded ||
          savedHost.hasCreatedHostEvent ||
          (savedHost.crewName && savedHost.crewName !== 'YOUR CREW')))
    );

    let portal: any = null;
    let liveHostedCrews: Community[] = hostedCrews;

    const applyHostHydration = (nextPortal: any, crewsList: Community[]) => {
      const crewObj = nextPortal?.crew || (crewsList.length > 0 ? crewsList[0] : null);
      const effectiveRealName = resolveValidName(
        nextPortal?.user?.name,
        savedHost?.name,
        hostName,
        user?.name,
        onboardingName
      );
      const effectiveAvatar =
        hostPhotoUri || nextPortal?.user?.avatar || savedHost?.photoUri || user?.avatarUrl || onboardingPhotoUri || null;
      const effectiveCrew =
        nextPortal?.crew?.name || savedHost?.crewName || crewObj?.name || hostCrewName || '';
      const effectiveSlug =
        nextPortal?.crew?.handle ||
        savedHost?.crewSlug ||
        crewObj?.handle ||
        hostCrewSlug ||
        (effectiveCrew ? effectiveCrew.toLowerCase().replace(/\s+/g, '-') : '');
      const effectiveActivities =
        nextPortal?.crew?.activities?.length > 0
          ? nextPortal.crew.activities
          : savedHost?.activities && savedHost.activities.length > 0
            ? savedHost.activities
            : hostActivities.length > 0
              ? hostActivities
              : ((user?.activityInterests as string[]) || ['Running']);

      if (effectiveRealName) {
        setHostName(effectiveRealName);
        setOnboardingName(effectiveRealName);
      } else if (effectiveCrew && !hostName) {
        setHostName(effectiveCrew);
      }
      if (effectiveAvatar) setHostPhotoUri(effectiveAvatar);
      if (effectiveCrew) setHostCrewName(effectiveCrew);
      if (effectiveSlug) setHostCrewSlug(effectiveSlug);
      if (effectiveActivities.length > 0) setHostActivities(effectiveActivities);

      if (crewsList.length > 0) {
        setHostedCrews(crewsList);
      } else if (nextPortal?.crew) {
        setHostedCrews([
          {
            id: nextPortal.crew.id || `crew_${cleanPhone || Date.now()}`,
            name: nextPortal.crew.name,
            handle: nextPortal.crew.handle || effectiveSlug,
            description: nextPortal.crew.description || '',
            logoUrl: nextPortal.crew.logoUrl || '',
            coverUrl: nextPortal.crew.coverUrl || nextPortal.crew.coverImage || '',
            primaryActivity: (effectiveActivities[0] || 'Running') as any,
            locationCity: nextPortal.crew.locationCity || user?.location?.city || 'Chennai',
            memberCount: nextPortal.crew.memberCount || 1,
            isJoined: true,
            isHost: true,
          },
        ]);
      }

      if (nextPortal?.activeEvent) {
        setActiveHostEvent(nextPortal.activeEvent);
        setHasCreatedHostEvent(true);
      } else if (savedHost?.activeEventId) {
        const matched = events.find((e) => e.id === savedHost.activeEventId);
        if (matched) {
          setActiveHostEvent(matched);
          setHasCreatedHostEvent(true);
        }
      }

      if (nextPortal?.membership) {
        setCreatedMembershipName(nextPortal.membership.name);
        setCreatedMembershipPrice(nextPortal.membership.price);
        setCreatedMembershipPerks(nextPortal.membership.perks || []);
        setHasPublishedMembership(nextPortal.membership.hasPublished !== false);
      } else if (savedHost?.membership) {
        setCreatedMembershipName(savedHost.membership.name);
        setCreatedMembershipPrice(savedHost.membership.price);
        setCreatedMembershipPerks(savedHost.membership.perks || []);
        setHasPublishedMembership(savedHost.membership.hasPublished);
      }

      const paymentSt: HostPaymentStatus =
        nextPortal?.paymentStatus || savedHost?.paymentStatus || hostPaymentStatus || 'not_setup';
      const bankDet: HostBankDetails | null =
        nextPortal?.bankDetails || savedHost?.bankDetails || hostBankDetails || null;
      setHostPaymentStatus(paymentSt);
      setHostBankDetails(bankDet);
      setHasSetupPayments(paymentSt === 'verified');
    };

    const effectiveName = resolveValidName(savedHost?.name, hostName, user?.name, onboardingName);
    const effectiveAvatar =
      hostPhotoUri || savedHost?.photoUri || user?.avatarUrl || onboardingPhotoUri || undefined;

    setRole('organiser');
    if (updateProfile) {
      updateProfile({
        role: 'organiser',
        ...(effectiveName ? { name: effectiveName } : {}),
        ...(effectiveAvatar ? { avatarUrl: effectiveAvatar } : {}),
      }).catch(() => { });
    }

    if (hasLocalHostSetup) {
      applyHostHydration(null, liveHostedCrews);
      setHistory([]);
      historyRef.current = [];
      navigateTo('host_home', true);

      // Refresh authoritative host portal & crews silently in background
      if (cleanPhone) {
        hostStorage
          .fetchAndCacheHostPortal(cleanPhone)
          .then(async (fetched) => {
            const crewsList = await communityService.getMyHostedCommunities().catch(() => liveHostedCrews);
            if (fetched?.hostPortal || (crewsList && crewsList.length > 0)) {
              applyHostHydration(fetched?.hostPortal, crewsList || []);
            }
          })
          .catch(() => { });
      }
      return;
    }

    // Check backend for an existing host portal / hosted crews on this account before showing setup
    try {
      const [fetchedPortal, fetchedCrews] = await Promise.all([
        cleanPhone ? hostStorage.fetchAndCacheHostPortal(cleanPhone) : Promise.resolve({ profile: null, hostPortal: null }),
        communityService.getMyHostedCommunities().catch(() => [] as Community[]),
      ]);
      portal = fetchedPortal?.hostPortal || null;
      if (Array.isArray(fetchedCrews) && fetchedCrews.length > 0) {
        liveHostedCrews = fetchedCrews;
      }
    } catch { }

    const hasServerHostSetup = Boolean(
      portal?.isHost ||
      portal?.crew ||
      (portal?.events && portal.events.length > 0) ||
      liveHostedCrews.length > 0
    );

    if (hasServerHostSetup) {
      applyHostHydration(portal, liveHostedCrews);
      setHistory([]);
      historyRef.current = [];
      navigateTo('host_home', true);
      return;
    }

    // Already authenticated user with no crew yet: skip logged-out welcome/OTP flow!
    if (effectiveName) {
      setHostName(effectiveName);
      setOnboardingName(effectiveName);
      if (effectiveAvatar) setHostPhotoUri(effectiveAvatar);
      navigateTo('host_choice');
    } else {
      navigateTo('host_name');
    }
  };

  const handleAttendeeLogout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logout();
    } catch (e: any) {
      console.log('[AUTH] Attendee logout note:', e?.message || e);
    } finally {
      isLoggingOutRef.current = false;
    }

    try {
      await hostStorage.clearCurrentHostSession();
    } catch { }

    resetAllNavSessionState();
    setRole('attendee');
    setActiveTab('Discover');
    setHistory([]);
    historyRef.current = [];
    navigateTo('01_user_welcome', true);
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={currentScreen === '01_user_welcome' ? ['left', 'right'] : ['top', 'left', 'right']}
    >
      <StatusBar barStyle="light-content" />



      {/* Screen Render Switch with Silky 60fps Transition Motion */}
      <Animated.View
        style={[
          styles.screenContainer,
          {
            opacity: screenFadeAnim,
            transform: [
              { translateX: screenSlideAnim },
              { translateY: screenSlideYAnim },
              { scale: screenScaleAnim },
            ],
          },
        ]}
      >
        {/* 00 Role Landing (How will you use altcrew?) */}
        {currentScreen === '01_welcome' && (
          <Screen00RoleLanding
            initialRole={role === 'organiser' ? 'host' : 'join'}
            onBack={goBack}
            onContinue={(chosenRole) => {
              if (chosenRole === 'host') {
                setRole('organiser');
                navigateTo('host_welcome');
              } else {
                setRole('attendee');
                setActiveTab('Discover');
                setIsReturningUser(false);
                setOnboardingName('');
                setOnboardingPhotoUri(undefined);
                setOnboardingPhone('');
                setUserSelectedActivities([]);
                navigateTo('02_phone');
              }
            }}
          />
        )}

        {/* 01 User Welcome (App Entry & Attendee Sign-Up Screen 1) */}
        {currentScreen === '01_user_welcome' && (
          <Screen01UserWelcome
            onBack={() => {
              if (!goBack()) {
                navigateTo('01_user_welcome', true);
              }
            }}
            onGetStarted={() => {
              navigateTo('01_welcome');
            }}
            onAlreadyHaveAccount={() => {
              setIsReturningUser(true);
              setOnboardingName('');
              setOnboardingPhotoUri(undefined);
              setOnboardingPhone('');
              setUserSelectedActivities([]);
              navigateTo('02_welcome_back');
            }}
            onTerms={() => navigateTo('privacy')}
            onPrivacy={() => navigateTo('privacy')}
          />
        )}

        {/* 02 Phone (New User) */}
        {currentScreen === '02_phone' && (
          <Screen02Phone
            initialPhone={onboardingPhone}
            onBack={goBack}
            onSubmit={async (formattedPhone, rawDigits) => {
              if (isRequestingOtpRef.current) return;
              isRequestingOtpRef.current = true;
              const clean = (rawDigits || formattedPhone).replace(/\D/g, '').slice(-10);
              if (clean !== onboardingPhone) {
                setHostName('');
                setOnboardingName('');
                setHostPhotoUri(null);
                setOnboardingPhotoUri(undefined);
                setUserSelectedActivities([]);
              }
              setOnboardingPhone(clean);
              setOnboardingOtp('');
              try {
                const res = await authService.requestOtp(clean, 'phone');
                if (res?.devCode) {
                  setOnboardingOtp(res.devCode);
                }
              } catch (e: any) {
                console.log('[AUTH] User requestOtp notice:', e);
                Alert.alert('Unable to Send Code', e?.message || 'Could not send verification code. Please check your phone number and connection.');
                return;
              } finally {
                isRequestingOtpRef.current = false;
              }
              setIsReturningUser(false);
              navigateTo('03_code');
            }}
          />
        )}

        {/* 02 Welcome Back (Returning User) */}
        {currentScreen === '02_welcome_back' && (
          <Screen02WelcomeBack
            initialPhone={onboardingPhone}
            onBack={goBack}
            onCreateAccount={() => {
              setIsReturningUser(false);
              setOnboardingName('');
              setOnboardingPhotoUri(undefined);
              navigateTo('02_phone');
            }}
            onSubmit={async (formattedPhone, rawDigits) => {
              if (isRequestingOtpRef.current) return;
              isRequestingOtpRef.current = true;
              const clean = (rawDigits || formattedPhone).replace(/\D/g, '').slice(-10);
              if (clean !== onboardingPhone) {
                setHostName('');
                setOnboardingName('');
                setHostPhotoUri(null);
                setOnboardingPhotoUri(undefined);
                setUserSelectedActivities([]);
              }
              setOnboardingPhone(clean);
              setOnboardingOtp('');
              try {
                const res = await authService.requestOtp(clean, 'phone');
                if (res?.devCode) {
                  setOnboardingOtp(res.devCode);
                }
              } catch (e: any) {
                console.log('[AUTH] User requestOtp notice:', e);
                Alert.alert('Unable to Send Code', e?.message || 'Could not send verification code. Please check your phone number and connection.');
                return;
              } finally {
                isRequestingOtpRef.current = false;
              }
              setIsReturningUser(true);
              navigateTo('03_code');
            }}
          />
        )}

        {/* 03 Code (SMS OTP verification) */}
        {currentScreen === '03_code' && (
          <Screen03Code
            phone={onboardingPhone}
            initialCode={onboardingOtp}
            isReturning={isReturningUser}
            onBack={goBack}
            onChangeNumber={() => navigateTo(isReturningUser ? '02_welcome_back' : '02_phone')}
            onResend={async () => {
              const res = await authService.requestOtp(onboardingPhone, 'phone');
              setOnboardingOtp(res?.devCode || '');
            }}
            onVerifySuccess={async (enteredCode) => {
              const codeToVerify = (enteredCode || onboardingOtp || '').trim();
              if (codeToVerify.length < 6) {
                throw new Error('Please enter the 6-digit verification code.');
              }
              const cleanPhone = onboardingPhone.replace(/\D/g, '').slice(-10);
              const authRes = await authService.verifyOtp(
                cleanPhone,
                'phone',
                codeToVerify,
                undefined,
                'attendee'
              );
              if (!authRes?.user || !authRes?.tokens?.accessToken) {
                throw new Error('Authentication failed. Please verify the code and try again.');
              }
              const nextUser = authRes.user;
              const isNewServerUser = authRes.isNewUser;

              await setSessionUser(nextUser);

              const resolvedName = (nextUser.name || '').trim();
              const validResolvedName = isValidDisplayName(resolvedName) ? resolvedName : '';
              const isExistingRegistered =
                isReturningUser ||
                (isNewServerUser === false && Boolean(validResolvedName));

              if (isExistingRegistered) {
                setIsReturningUser(true);
                if (validResolvedName) {
                  setOnboardingName(validResolvedName);
                  setHostName(validResolvedName);
                }
                setUserSelectedActivities((nextUser.activityInterests as string[]) || []);
                setActiveTab('Discover');
                setHistory([]);
                historyRef.current = [];
                navigateTo('04_discover', true);
              } else {
                setOnboardingName(validResolvedName);
                setOnboardingPhotoUri(undefined);
                setOnboardingActivities([]);
                navigateTo('04_name');
              }
            }}
          />
        )}

        {/* 04 Name */}
        {currentScreen === '04_name' && (
          <Screen04Name
            initialName={resolveValidName(onboardingName, user?.name, hostName)}
            initialGender={user?.gender}
            initialDateOfBirth={user?.dateOfBirth}
            initialEmail={user?.email}
            onBack={goBack}
            onSavePassDetails={async (details) => {
              if (updateProfile) {
                await updateProfile({
                  ...(details.gender ? { gender: details.gender } : {}),
                  ...(details.dateOfBirth ? { dateOfBirth: details.dateOfBirth } : {}),
                  ...(details.email ? { email: details.email } : {}),
                });
              }
            }}
            onSubmit={async (enteredName) => {
              const trimmedName = enteredName.trim();
              setOnboardingName(trimmedName);
              if (trimmedName) {
                setHostName(trimmedName);
              }
              if (updateProfile && trimmedName) {
                await updateProfile({ name: trimmedName });
              }
              navigateTo('06_activities');
            }}
          />
        )}

        {/* 06 Activities */}
        {currentScreen === '06_activities' && (
          <Screen06Activities
            initialSelected={onboardingActivities}
            onBack={goBack}
            onSubmit={(activities) => {
              setOnboardingActivities(activities);
              setUserSelectedActivities(activities);
              navigateTo('05_photo');
            }}
          />
        )}

        {/* 05 Photo */}
        {currentScreen === '05_photo' && (
          <Screen05Photo
            userName={resolveValidName(onboardingName, user?.name, hostName)}
            initialPhotoUri={onboardingPhotoUri}
            selectedActivities={onboardingActivities}
            onBack={goBack}
            onSkip={() => navigateTo('07_location')}
            onSubmit={(photo) => {
              setOnboardingPhotoUri(photo);
              if (photo && updateProfile) {
                updateProfile({ avatarUrl: photo }).catch(() => { });
              }
              navigateTo('07_location');
            }}
          />
        )}

        {/* 07 Location */}
        {currentScreen === '07_location' && (
          <Screen07Location
            userAvatarUrl={onboardingPhotoUri || user?.avatarUrl}
            eventCount={events.length}
            onBack={goBack}
            onNotNow={async () => {
              const effectiveName = resolveValidName(onboardingName, user?.name, hostName);
              const cleanPhone10 = (onboardingPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
              const formattedPhone = cleanPhone10.length === 10 ? `+91${cleanPhone10}` : user?.phone;
              if (updateProfile) {
                await updateProfile({
                  ...(effectiveName ? { name: effectiveName } : {}),
                  ...(formattedPhone ? { phone: formattedPhone } : {}),
                  ...(onboardingPhotoUri ? { avatarUrl: onboardingPhotoUri } : {}),
                  activityInterests: onboardingActivities as any,
                });
              }
              navigateTo('08_notifications');
            }}
            onComplete={async (loc) => {
              const userLoc = {
                address: `${loc.area}, ${loc.city}`,
                city: loc.city,
                neighborhood: loc.area,
                coordinates: { latitude: loc.latitude, longitude: loc.longitude },
                isCurrentLocation: true,
              };
              const effectiveName = resolveValidName(onboardingName, user?.name, hostName);
              const cleanPhone10 = (onboardingPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
              const formattedPhone = cleanPhone10.length === 10 ? `+91${cleanPhone10}` : user?.phone;
              if (updateProfile) {
                await updateProfile({
                  ...(effectiveName ? { name: effectiveName } : {}),
                  ...(formattedPhone ? { phone: formattedPhone } : {}),
                  ...(onboardingPhotoUri ? { avatarUrl: onboardingPhotoUri } : {}),
                  activityInterests: onboardingActivities as any,
                  ...(loc.radiusKm ? { preferredRadiusKm: loc.radiusKm } : {}),
                  location: userLoc,
                });
              }
              if (setUserLocation) {
                await setUserLocation(userLoc);
              }
              navigateTo('08_notifications');
            }}
          />
        )}

        {/* 08 Notifications (Attendee Sign-Up: Know when it matters) */}
        {currentScreen === '08_notifications' && (
          <Screen08Notifications
            onNotNow={() => {
              triggerMilestone('success', 'Your profile is created', 'Welcome to AltCrew', 1200);
              setActiveTab('Discover');
              setHistory([]);
              historyRef.current = [];
              navigateTo('04_discover', true);
            }}
            onEnableNotifications={() => {
              triggerMilestone('success', 'Your profile is created', 'Welcome to AltCrew', 1200);
              setActiveTab('Discover');
              setHistory([]);
              historyRef.current = [];
              navigateTo('04_discover', true);
            }}
          />
        )}

        {/* 08 Offline */}
        {currentScreen === '08_offline' && (
          <Screen08Offline
            onOpenTickets={() => navigateTo('12_my_tickets')}
            onTryAgain={() => {
              if (isOnline) {
                goBack();
              } else {
                Alert.alert('Still Offline', 'Please check your internet connection.');
              }
            }}
          />
        )}

        {/* 02 Sign In (Legacy Fallback - Dev Only) */}
        {__DEV__ && currentScreen === '02_signin' && (
          <Screen02SignIn
            initialMode={authMode}
            onBack={goBack}
            onCodeVerified={async (enteredName, enteredContact, type) => {
              try {
                await setSessionUser({
                  id: `usr_${enteredContact.replace(/[^a-zA-Z0-9]/g, '') || Date.now()}`,
                  name: enteredName,
                  phone: type === 'phone' ? enteredContact : undefined,
                  email: type === 'email' ? enteredContact : undefined,
                  activityInterests: [],
                  defaultNameVisibility: true,
                  role: 'attendee',
                  createdAt: new Date().toISOString(),
                });
              } catch (e) {
                console.log('[NAV] updateProfile note:', e);
              }
              navigateTo('03_pick_activities');
            }}
          />
        )}

        {/* 03 Pick Activities (Legacy Fallback - Dev Only) */}
        {__DEV__ && currentScreen === '03_pick_activities' && (
          <Screen03PickActivities
            userName={user?.name || 'Athlete'}
            initialSelected={userSelectedActivities}
            onBack={goBack}
            onSelectEvent={(evt) => {
              setSelectedEvent(evt);
              navigateTo('06_event_details');
            }}
            onComplete={(selected) => {
              setUserSelectedActivities(selected);
              if (user && updateProfile) {
                updateProfile({ activityInterests: selected as any });
              }
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {/* 04 Discover */}
        {currentScreen === '04_discover' && (
          <Screen04Discover
            userActivities={userSelectedActivities}
            highlightEventId={activeHostEvent?.id}
            onSelectEvent={evt => {
              setSelectedEvent(evt);
              navigateTo('06_event_details');
            }}
            onOpenSearch={() => navigateTo('05_search')}
            onOpenTickets={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onOpenCrews={() => {
              setActiveTab('Crews');
              navigateTo('14_crews');
            }}
            onOpenProfile={() => {
              setActiveTab('Profile');
              navigateTo('70_you_tab');
            }}
            onOpenNotifications={() => navigateTo('notifications')}
            onOpenSaved={() => navigateTo('13_saved')}
          />
        )}

        {/* 05 Search and filter */}
        {currentScreen === '05_search' && (
          <Screen05SearchFilter
            onBack={goBack}
            onSelectEvent={evt => {
              setSelectedEvent(evt);
              navigateTo('06_event_details');
            }}
            onStartOwnCrew={() => navigateTo('host_welcome')}
          />
        )}

        {/* 06 Event details */}
        {currentScreen === '06_event_details' && (
          <Screen06EventDetails
            event={activeEvent}
            onBack={goBack}
            onOpenExistingTicket={(existing) => {
              setActiveTicket(existing);
              setBookedTicket(existing);
              setBookedTicketId(existing.id);
              navigateTo('51_ticket_pass');
            }}
            onGetTickets={async () => {
              const previousBookedSeats = tickets
                .filter(
                  (t) =>
                    t.eventId === activeEvent.id &&
                    (t.status as string) !== 'cancelled' &&
                    t.status !== 'past'
                )
                .reduce((sum, t) => sum + Math.max(1, Number(t.quantity || t.seats) || 1), 0);
              const committedSeats = Math.max(activeEvent.attendeeCount || 0, previousBookedSeats);
              if (activeEvent.capacity > 0 && committedSeats >= activeEvent.capacity) {
                navigateTo('41_sold_out');
                return;
              }
              const [accessToken, refreshToken] = await Promise.all([
                ApiClient.getAccessToken(),
                ApiClient.getRefreshToken(),
              ]);
              if (!isAuthenticated || !user || (!accessToken && !refreshToken)) {
                Alert.alert(
                  'Sign In Required',
                  'Please sign in to book tickets.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Sign In', onPress: () => navigateTo('02_phone') },
                  ]
                );
                return;
              }
              const effPrice = activeEvent.isPaidEvent === false ? 0 : (activeEvent.eventPrice ?? activeEvent.ticketTypes?.[0]?.price ?? 0);
              setBookingTier({ name: effPrice === 0 ? 'Free Community Pass' : 'General Entry Pass', price: effPrice, seats: 1 });
              navigateTo('08_booking_who');
            }}
            onOpenCommunity={() => {
              setSelectedCommunityId(activeEvent?.communityId);
              setActiveTab('Crews');
              navigateTo('15_crew_detail');
            }}
            onOpenShoeLocker={() => {
              navigateTo('71_shoe_locker');
            }}
          />
        )}

        {/* 07 Event chat */}
        {currentScreen === '07_event_chat' && (
          <Screen07EventChat
            eventId={activeEvent.id}
            eventTitle={activeEvent.title}
            onBack={goBack}
          />
        )}

        {/* 08 Single, Couple ... */}
        {currentScreen === '08_booking_who' && (
          <Screen08BookingWho
            event={activeEvent}
            onBack={goBack}
            onContinue={tier => {
              setBookingTier(tier);
              const isRunning = (activeEvent?.activity || '').toLowerCase().includes('run');
              if (isRunning) {
                navigateTo('09_pacepals');
              } else {
                const defaultTier = activeEvent?.levels?.[0]?.name || activeEvent?.activity || 'General';
                setSelectedPace(defaultTier);
                navigateTo('compulsory_waiver');
              }
            }}
            onPaymentSuccess={async (ticket, sig) => {
              triggerMilestone('processing', 'Transaction is processing', 'Confirming your spot', 800);
              setSignatureSvgD(sig);
              setBookedTicketId(ticket.id);
              setBookedTicket(ticket);
              if (saveTicket) await saveTicket(ticket);
              await refreshTickets();
              triggerMilestone('success', 'Your ticket is booked', 'See you there!', 1100);
              setHistory([]);
              historyRef.current = [];
              navigateTo('10_youre_in', true);
            }}
            onDone={async () => {
              await refreshTickets();
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onOpenMyTickets={async () => {
              await refreshTickets();
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onBackToDiscover={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {/* 09 PacePals */}
        {currentScreen === '09_pacepals' && (
          <Screen09PacePals
            event={activeEvent}
            price={bookingTier.price}
            onBack={goBack}
            onContinueToWaiver={(pace, _showName) => {
              setSelectedPace(pace);
              navigateTo('compulsory_waiver');
            }}
          />
        )}

        {/* Compulsory Pre-Payment Waiver & Hand-Drawn E-Signature Screen */}
        {currentScreen === 'compulsory_waiver' && (
          <CompulsoryWaiverScreen
            event={activeEvent}
            userName={user?.name || 'Athlete'}
            bookingTier={bookingTier}
            selectedPace={selectedPace}
            onBack={goBack}
            onPaymentSuccess={async (ticket, sig) => {
              triggerMilestone('processing', 'Transaction is processing', 'Confirming your spot', 800);
              setSignatureSvgD(sig);
              setBookedTicketId(ticket.id);
              setBookedTicket(ticket);
              if (saveTicket) await saveTicket(ticket);
              await refreshTickets();
              triggerMilestone('success', 'Your ticket is booked', 'See you there!', 1100);
              setHistory([]);
              historyRef.current = [];
              navigateTo('10_youre_in', true);
            }}
          />
        )}

        {/* 10 You're in */}
        {currentScreen === '10_youre_in' && (
          <Screen10YoureIn
            event={activeEvent}
            userName={user?.name || 'Athlete'}
            selectedPace={selectedPace}
            price={bookingTier.price}
            ticketId={bookedTicketId}
            ticket={bookedTicket}
            userPhone={bookedTicket?.userPhone || user?.phone}
            signatureSvgD={signatureSvgD}
            onBack={() => {
              setActiveTab('Discover');
              setHistory([]);
              historyRef.current = [];
              navigateTo('04_discover', true);
            }}
            onOpenEventChat={() => navigateTo('07_event_chat')}
            onOpenGroupSeats={() => {
              setGroupSeatsSource('youre_in');
              navigateTo('11_group_seats');
            }}
            onOpenPacePals={() => navigateTo('09_pacepals')}
            onPreviewSundayMorning={() => {
              setCheckInSource('youre_in');
              navigateTo('13_checkin');
            }}
            onDone={async () => {
              await refreshTickets();
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onOpenWaiver={() => navigateTo('smart_waiver')}
            onOpenProfile={() => {
              setActiveTab('Profile');
              navigateTo('70_you_tab');
            }}
          />
        )}

        {/* 11 Group seats */}
        {currentScreen === '11_group_seats' && (
          <Screen11GroupSeats
            userName={user?.name || 'Athlete'}
            ticket={bookedTicket}
            onBack={goBack}
          />
        )}

        {/* 12 My tickets */}
        {currentScreen === '12_my_tickets' && (
          <Screen12MyTickets
            ticketsListProp={tickets}
            onBack={goBack}
            onSelectSundayRun={(t) => {
              if (t?.eventId) {
                const found = events.find((e) => e.id === t.eventId);
                if (found) setSelectedEvent(found);
              } else if (events[0]) {
                setSelectedEvent(events[0]);
              }
              if (t?.id) setBookedTicketId(t.id);
              if (t) setBookedTicket(t);
              if (t?.selectedLevel || t?.pacePalName) {
                setSelectedPace(t.pacePalName || t.selectedLevel || 'CHATTY');
              }
              setCheckInSource('my_tickets');
              navigateTo('13_checkin');
            }}
            onSelectTrek={(t) => {
              if (t?.eventId) {
                const found = events.find((e) => e.id === t.eventId);
                if (found) setSelectedEvent(found);
              } else if (events[1]) {
                setSelectedEvent(events[1]);
              }
              if (t?.id) setBookedTicketId(t.id);
              if (t) setBookedTicket(t);
              setGroupSeatsSource('my_tickets');
              navigateTo('11_group_seats');
            }}
            onOpenDiscover={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
            onOpenPaymentFailed={() => navigateTo('40_payment_failed')}
            onOpenSoldOut={() => navigateTo('41_sold_out')}
            onOpenWaitlist={() => navigateTo('42_waitlist')}
            onOpenWhoIsComing={() => navigateTo('44_who_is_coming')}
            onOpenMultiTickets={() => navigateTo('45_multi_tickets')}
            onOpenEventCancelled={() => navigateTo('47_event_cancelled')}
            onOpenCancelRefund={(t) => {
              if (t) setBookedTicket(t);
              navigateTo('48_cancel_refund');
            }}
            onOpenPassItOn={(t) => {
              if (t) setBookedTicket(t);
              navigateTo('49_pass_it_on');
            }}
            onOpenTicketPass={(t) => {
              if (t) setBookedTicket(t);
              navigateTo('51_ticket_pass');
            }}
            onOpenTicketDayOf={(t) => {
              if (t) setBookedTicket(t);
              navigateTo('53_ticket_day_of');
            }}
            onOpenFlashAlbumOpen={(t) => {
              if (t) {
                setBookedTicket(t);
                if (t.eventId) {
                  const found = events.find((e) => e.id === t.eventId);
                  if (found) setSelectedEvent(found);
                }
              }
              navigateTo('54_scanned_flash_album');
            }}
            onOpenAlbumLocked={() => navigateTo('68_album_locked')}
            onOpenAlbumClosed={() => navigateTo('68_album_locked')}
            onOpenAfterSessionPrompt={() => navigateTo('73_after_session_prompt')}
            onOpenCrews={() => {
              setActiveTab('Crews');
              navigateTo('14_crews');
            }}
            onOpenProfile={() => {
              setActiveTab('Profile');
              navigateTo('70_you_tab');
            }}
          />
        )}

        {/* Screen 40: Payment didn't go through */}
        {currentScreen === '40_payment_failed' && (
          <Screen40PaymentFailed
            event={activeEvent}
            onRetry={() => navigateTo('08_booking_who')}
            onPayAnotherWay={() => navigateTo('08_booking_who')}
            onBackToEvent={() => navigateTo('06_event_details')}
            onClose={goBack}
          />
        )}

        {/* Screen 41: Sold Out / Join Waitlist */}
        {currentScreen === '41_sold_out' && (
          <Screen41SoldOut
            event={activeEvent}
            onBack={goBack}
            onJoinWaitlist={(pos) => {
              if (typeof pos === 'number' && pos > 0) setWaitlistQueuePosition(pos);
              navigateTo('42_waitlist');
            }}
          />
        )}

        {/* Screen 42: You're on the waitlist */}
        {currentScreen === '42_waitlist' && (
          <Screen42Waitlist
            event={activeEvent}
            queuePosition={waitlistQueuePosition}
            onBack={goBack}
            onBackToDiscover={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
            onLeaveWaitlist={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {/* Screen 44: Who's coming with you? */}
        {currentScreen === '44_who_is_coming' && (
          <Screen44WhoIsComing
            event={activeEvent}
            totalPrice={bookingTier.price * Math.max(1, bookingTier.seats || 2)}
            ticketQuantity={Math.max(2, bookingTier.seats || 2)}
            onBack={goBack}
            onContinue={(guestData) => {
              setMultiTicketGuest(guestData);
              navigateTo('45_multi_tickets');
            }}
          />
        )}

        {/* Screen 45: Multi-Ticket Guest Pass */}
        {currentScreen === '45_multi_tickets' && (
          <Screen45MultiTickets
            event={activeEvent}
            primaryTicket={bookedTicket}
            friendName={multiTicketGuest?.name || bookedTicket?.pacePalName || 'Guest'}
            friendPhone={multiTicketGuest?.phone || ''}
            onBack={goBack}
            onOpenMyTickets={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
          />
        )}

        {/* Screen 47: Event Cancelled */}
        {currentScreen === '47_event_cancelled' && (
          <Screen47EventCancelled
            event={activeEvent}
            refundAmount={activeEvent?.eventPrice || bookingTier.price || 0}
            paymentMethod="Original payment method"
            utrRef=""
            onBack={goBack}
            onSeeNextEvent={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
            onFindAnotherEvent={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {/* Screen 48 & 48b: Cancel and get a refund? */}
        {(currentScreen === '48_cancel_refund' || currentScreen === '48b_ticket_cancelled') && (
          <Screen48CancelRefund
            ticket={bookedTicket}
            event={activeEvent}
            initialStep={currentScreen === '48b_ticket_cancelled' ? 'confirmed' : 'form'}
            onBack={goBack}
            onCancelSuccess={async (tId) => {
              await ticketService.cancelTicket(tId);
              await refreshTickets();
              await refreshEvents();
            }}
            onKeepTicket={goBack}
            onBackToTickets={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onFindAnotherEvent={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {/* Screen 49 & 49b: Pass it on / Sent to Kabir */}
        {(currentScreen === '49_pass_it_on' || currentScreen === '49b_sent_to_friend') && (
          <Screen49PassItOn
            ticket={bookedTicket}
            event={activeEvent}
            initialStep={currentScreen === '49b_sent_to_friend' ? 'sent' : 'form'}
            onBack={goBack}
            onTransferSuccess={async (friend) => {
              if (bookedTicket?.id) {
                await ticketService.transferTicket(bookedTicket.id, friend.name, friend.phone);
                await refreshTickets();
              }
            }}
            onKeepTicket={goBack}
            onDone={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onCancelTransfer={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
          />
        )}

        {/* Screen 51 & Screen 53: Ticket Holographic Pass / Day of Event */}
        {(currentScreen === '51_ticket_pass' || currentScreen === '53_ticket_day_of') && (
          <Screen51TicketPass
            ticket={bookedTicket}
            isDayOf={currentScreen === '53_ticket_day_of'}
            onBack={goBack}
            onPassToFriend={() => navigateTo('49_pass_it_on')}
            onCancelRefund={() => navigateTo('48_cancel_refund')}
            onOpenEventPage={() => navigateTo('06_event_details')}
            onHostScanSuccess={() => navigateTo('54_scanned_flash_album')}
            onOpenFlashAlbum={() => {
              if (bookedTicket?.eventId) {
                const found = events.find((e) => e.id === bookedTicket.eventId);
                if (found) setSelectedEvent(found);
              }
              navigateTo('60_flash_album');
            }}
            onOpenAlbumClosed={() => navigateTo('68_album_locked')}
          />
        )}

        {/* Screen 54: Scanned: Ticket Checked In / Flash Album Is Open */}
        {currentScreen === '54_scanned_flash_album' && (
          <Screen54FlashAlbumOpen
            ticket={bookedTicket}
            onBack={goBack}
            onOpenFlashAlbum={() => navigateTo('60_flash_album')}
            onSeeMyTicket={() => navigateTo('51_ticket_pass')}
          />
        )}

        {/* Screen 58: After the event: private feedback */}
        {currentScreen === '58_private_feedback' && (
          <Screen58PrivateFeedback
            event={activeEvent}
            onBack={goBack}
            onSkip={goBack}
            onSubmitted={() => {
              refreshEvents().catch(() => { });
            }}
          />
        )}

        {/* Screen 60: Flash Album (Main Feed) */}
        {currentScreen === '60_flash_album' && (() => {
          const matchedTicket =
            tickets.find((t) => bookedTicket?.id && t.id === bookedTicket.id) ||
            tickets.find((t) => activeEvent?.id && t.eventId === activeEvent.id && t.status === 'checked_in') ||
            bookedTicket;
          const resolvedCheckedInAt = (matchedTicket as any)?.checkedInAt;
          return (
            <Screen60FlashAlbumFeed
              eventId={activeEvent?.id || matchedTicket?.eventId}
              eventTitle={activeEvent?.title || matchedTicket?.eventTitle || 'Flash album'}
              checkedInAt={resolvedCheckedInAt}
              participantsCount={activeEvent?.attendeeCount || 0}
              onBack={goBack}
              onOpenMyTickets={() => {
                setActiveTab('Tickets');
                navigateTo('12_my_tickets');
              }}
              onFindNextEvent={() => {
                setActiveTab('Discover');
                navigateTo('04_discover');
              }}
            />
          );
        })()}

        {/* Screen 61: Pick Photos (Today) */}
        {currentScreen === '61_pick_photos' && (
          <Screen61PickPhotos
            onBack={goBack}
            onProceedToAdd={() => navigateTo('62_upload_sheet')}
          />
        )}

        {/* Screen 62: Uploading Sheet */}
        {currentScreen === '62_upload_sheet' && (
          <Screen62UploadSheet
            eventTitle={activeEvent?.title || 'Event album'}
            onClose={goBack}
            onBackToAlbum={() => navigateTo('60_flash_album')}
          />
        )}

        {/* Screen 63 & 63m: Full-Bleed Photo Viewer (Someone's photo / Your photo) */}
        {(currentScreen === '63_photo_viewer' || currentScreen === '63m_my_photo_viewer') && (
          <Screen63PhotoViewer
            isOwnPhoto={currentScreen === '63m_my_photo_viewer'}
            uploaderName={viewerPhotoUploader || (currentScreen === '63m_my_photo_viewer' ? 'You' : 'Attendee')}
            uploadTime=""
            photoSource={viewerPhotoUri ? { uri: resolveMediaUrl(viewerPhotoUri) || viewerPhotoUri } : undefined}
            onClose={goBack}
            onOpenInstagramShare={() => navigateTo('64_share_story')}
            onAskToRemove={() => navigateTo('67_ask_to_remove')}
            onDeletePhoto={async () => {
              if (viewerPhotoId && activeEvent?.id) {
                await albumService.deletePhoto(viewerPhotoId, activeEvent.id).catch(() => { });
              }
              goBack();
            }}
          />
        )}

        {/* Screen 64: Share to Instagram Story */}
        {currentScreen === '64_share_story' && (
          <Screen64ShareStory
            eventTitle={activeEvent?.title || 'Event'}
            photoUri={resolveMediaUrl(viewerPhotoUri) || viewerPhotoUri}
            onBack={goBack}
            onShareComplete={goBack}
          />
        )}

        {/* Screen 67: Ask to Remove */}
        {currentScreen === '67_ask_to_remove' && (
          <Screen67AskToRemove
            eventId={activeEvent?.id}
            photoId={viewerPhotoId}
            uploaderName={viewerPhotoUploader || 'this guest'}
            uploadTime=""
            photoSource={viewerPhotoUri ? { uri: resolveMediaUrl(viewerPhotoUri) || viewerPhotoUri } : undefined}
            onBack={goBack}
            onRequestSubmitted={goBack}
          />
        )}

        {/* Screen 68: Album Locked (Opens at check-in or locked after 24h) */}
        {currentScreen === '68_album_locked' && (() => {
          const matchedTicket =
            tickets.find((t) => bookedTicket?.id && t.id === bookedTicket.id) ||
            tickets.find((t) => activeEvent?.id && t.eventId === activeEvent.id && t.status === 'checked_in') ||
            bookedTicket;
          const checkedInAtRaw = (matchedTicket as any)?.checkedInAt;
          const checkedInAtMs = checkedInAtRaw ? new Date(checkedInAtRaw).getTime() : NaN;
          const isExpiredAfterCheckIn =
            Boolean(checkedInAtRaw) &&
            !Number.isNaN(checkedInAtMs) &&
            Date.now() > checkedInAtMs + 24 * 60 * 60 * 1000;
          return (
            <Screen68AlbumLocked
              reason={isExpiredAfterCheckIn ? 'expired_24h' : 'not_checked_in'}
              eventTitle={activeEvent?.title || matchedTicket?.eventTitle || 'Event'}
              crewName={activeEvent?.communityName || 'the host'}
              onBack={goBack}
              onShowTicket={() => {
                setActiveTab('Tickets');
                navigateTo('12_my_tickets');
              }}
            />
          );
        })()}

        {/* Screen 69: Album Closed (That's a wrap) */}
        {currentScreen === '69_album_closed' && (
          <Screen69AlbumClosed
            eventTitle={activeEvent?.title || 'Event'}
            crewName={activeEvent?.communityName || 'Crew'}
            onBack={goBack}
            onFindNextEvent={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
            onMoreFromCrew={() => {
              setActiveTab('Crews');
              navigateTo('15_crew_detail');
            }}
          />
        )}

        {/* 13 Check in */}
        {currentScreen === '13_checkin' && (
          <Screen13CheckIn
            event={activeEvent}
            userName={user?.name || 'Athlete'}
            pace={selectedPace}
            ticketId={bookedTicketId}
            onBack={goBack}
            onOpenFlashAlbum={() => navigateTo('60_flash_album')}
            isOffline={!isOnline}
          />
        )}

        {/* Page 13: Smart Waiver (Audit viewer / Proof of agreement) */}
        {currentScreen === 'smart_waiver' && (
          <SmartWaiverScreen
            event={activeEvent}
            userName={user?.name || 'Athlete'}
            ticketId={bookedTicketId}
            onClose={goBack}
            onWaiverComplete={(sig) => {
              setSignatureSvgD(sig);
              setActiveTab('Profile');
              navigateTo('70_you_tab');
            }}
            onOpenFlashAlbum={() => {
              navigateTo('60_flash_album');
            }}
          />
        )}

        {/* 14 Flash Album */}
        {currentScreen === '14_flash_album' && (
          <Screen14FlashAlbum
            eventId={activeEvent.id}
            eventTitle={activeEvent.title}
            onBack={goBack}
            onSelectPhoto={(idx, photo) => {
              setViewerPhotoIndex(idx + 1);
              if (photo) {
                setViewerPhotoId(photo.id);
                setViewerPhotoUri(photo.uri);
                setViewerPhotoUploader(photo.uploaderName);
              }
              navigateTo('15_photo_viewer');
            }}
            onAddPhotos={async () => {
              const uri = await photoDiscoveryService.pickReferenceFromGallery();
              if (uri) {
                await albumService.uploadBatch(
                  activeEvent.id,
                  user?.id || 'usr_athlete_1',
                  user?.name || 'Athlete',
                  [uri]
                );
                alert('Photo uploaded to event album!');
              }
            }}
            onNavigateToBooking={() => navigateTo('06_event_details')}
          />
        )}

        {/* 15 Photo viewer */}
        {currentScreen === '15_photo_viewer' && (
          <Screen15PhotoViewer
            onClose={goBack}
            photoIndex={viewerPhotoIndex}
            photoUri={resolveMediaUrl(viewerPhotoUri) || viewerPhotoUri}
            uploaderName={viewerPhotoUploader}
            onRequestRemove={async () => {
              if (activeEvent?.id && viewerPhotoId) {
                await albumService.requestPhotoRemoval(activeEvent.id, viewerPhotoId, {
                  reason: 'Requested removal from album viewer',
                  addedBy: viewerPhotoUploader || user?.name || 'Athlete',
                  photoUri: viewerPhotoUri,
                });
              }
            }}
          />
        )}

        {/* 13 Saved */}
        {currentScreen === '13_saved' && (
          <Screen13Saved
            onBack={goBack}
            onSelectEvent={(evt) => {
              if (evt.id) {
                const found = events.find((e) => e.id === evt.id);
                if (found) setSelectedEvent(found);
              }
              navigateTo('06_event_details');
            }}
          />
        )}

        {/* 14 Crews Directory */}
        {currentScreen === '14_crews' && (
          <Screen14Crews
            onOpenSearch={() => navigateTo('05_search')}
            onSelectCrew={(crewId) => {
              setSelectedCommunityId(crewId);
              navigateTo('15_crew_detail');
            }}
          />
        )}

        {/* 15 Crew Detail */}
        {currentScreen === '15_crew_detail' && (() => {
          const matchedCrew = hostedCrews.find((c) => c.id === selectedCommunityId);
          const matchedEvents = events.filter(
            (e) =>
              (selectedCommunityId && e.communityId === selectedCommunityId) ||
              (selectedCommunityId &&
                e.communityName &&
                e.communityName.toLowerCase().replace(/\s+/g, '-') === selectedCommunityId.toLowerCase())
          );
          const fallbackCrewName = matchedCrew?.name || matchedEvents[0]?.communityName || 'Crew';
          return (
            <Screen15CrewDetail
              communityId={selectedCommunityId}
              crewName={fallbackCrewName}
              hostName={matchedEvents[0]?.hostName}
              crewLocation={matchedCrew?.locationCity || matchedEvents[0]?.locationCity}
              crewBio={matchedCrew?.description}
              initialMembersCount={matchedCrew?.memberCount || 0}
              onBack={goBack}
              onOpenMembership={() => navigateTo('19_membership')}
              onSelectEvent={(evt) => {
                if (evt.id) {
                  const found = events.find((e) => e.id === evt.id);
                  if (found) setSelectedEvent(found);
                }
                navigateTo('06_event_details');
              }}
            />
          );
        })()}

        {/* 18 Community */}
        {currentScreen === '18_community' && (
          <Screen18Community
            event={activeEvent}
            communityId={selectedCommunityId || activeEvent?.communityId}
            onBack={goBack}
            onOpenMembership={() => navigateTo('19_membership')}
            onOpenGroupChat={() => navigateTo('07_event_chat')}
            onSelectEvent={evt => {
              setSelectedEvent(evt);
              navigateTo('06_event_details');
            }}
          />
        )}

        {/* 19 Membership */}
        {currentScreen === '19_membership' && (() => {
          const targetId = selectedCommunityId || activeEvent?.communityId;
          const matchedCrew = hostedCrews.find((c) => c.id === targetId);
          const tier = matchedCrew?.membershipTiers?.[0];
          return (
            <Screen19Membership
              communityId={targetId || 'default'}
              crewName={matchedCrew?.name || activeEvent?.communityName || hostCrewName || 'Crew'}
              membershipName={tier?.name || createdMembershipName || 'Crew Membership'}
              monthlyPrice={tier?.priceMonthly ?? createdMembershipPrice ?? 0}
              onBack={goBack}
              onJoinSuccess={goBack}
            />
          );
        })()}

        {/* BOARD 9: YOU & SHOE LOCKER (Screens 70 - 77) */}
        {(currentScreen === '70_you_tab' || currentScreen === 'profile') && (
          <Screen70YouTab
            userName={resolveValidName(user?.name, onboardingName, hostName)}
            userPhone={
              user?.phone ||
              (onboardingPhone ? `+91 ${onboardingPhone.replace(/\D/g, '').slice(-10)}` : '') ||
              (hostPhone ? `+91 ${hostPhone.replace(/\D/g, '').slice(-10)}` : '')
            }
            avatarUrl={user?.avatarUrl || onboardingPhotoUri || hostPhotoUri || null}
            eventsDoneCount={(tickets || []).filter((t) => t.status === 'past').length}
            crewsCount={
              Array.isArray(user?.joinedCommunityIds) && user.joinedCommunityIds.length > 0
                ? user.joinedCommunityIds.length
                : hostedCrews.length
            }
            kmLogged={youKmLogged}
            onEditProfile={() => navigateTo('75_edit_profile')}
            onOpenTickets={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onOpenSaved={() => navigateTo('13_saved')}
            onOpenCrews={() => {
              setActiveTab('Crews');
              navigateTo('14_crews');
            }}
            onOpenShoeLocker={() => navigateTo('71_shoe_locker')}
            onOpenFlashAlbum={(t, isLocked) => {
              setBookedTicket(t);
              if (t.eventId) {
                const found = events.find((e) => e.id === t.eventId);
                if (found) setSelectedEvent(found);
              }
              navigateTo(isLocked ? '68_album_locked' : '60_flash_album');
            }}
            onOpenNotifications={() => navigateTo('notifications')}
            onOpenWallet={() => navigateTo('wallet')}
            onOpenLogout={() => navigateTo('76_logout')}
            onOpenDeleteAccount={() => navigateTo('77_delete_account')}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {(currentScreen === '71_shoe_locker' || currentScreen === '16_shoe_locker') && (
          <Screen71ShoeLocker
            onBack={goBack}
            onAddPair={() => navigateTo('72_add_pair')}
            onSelectShoe={() => navigateTo('74_shoe_health')}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {(currentScreen === '72_add_pair' || currentScreen === '17_add_pair') && (
          <Screen72AddPair
            onBack={goBack}
            onSavePair={() => {
              const prev = historyRef.current[historyRef.current.length - 1];
              if (prev === '71_shoe_locker' || prev === '16_shoe_locker') {
                goBack();
              } else {
                navigateTo('71_shoe_locker', true);
              }
            }}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === '73_after_session_prompt' && (
          <Screen73AfterSessionPrompt
            isStandaloneScreen={true}
            onClose={goBack}
            onAddKmToShoe={() => navigateTo('71_shoe_locker')}
            onNotToday={goBack}
            onStopAsking={goBack}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === '74_shoe_health' && (
          <Screen74ShoeHealth
            onBack={goBack}
            onSetReminder={() => navigateTo('71_shoe_locker', true)}
            onRetirePair={() => navigateTo('71_shoe_locker', true)}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === '75_edit_profile' && (
          <Screen75EditProfile
            initialName={resolveValidName(user?.name, onboardingName, hostName)}
            initialPhone={user?.phone || ''}
            initialInterests={user?.activityInterests || []}
            initialAvatarUri={user?.avatarUrl || onboardingPhotoUri || hostPhotoUri || null}
            onBack={goBack}
            onSave={async (newName, newInterests, newAvatarUri) => {
              const trimmedName = newName.trim();
              if (trimmedName) {
                setOnboardingName(trimmedName);
                setHostName(trimmedName);
              }
              if (newAvatarUri !== undefined) {
                setOnboardingPhotoUri(newAvatarUri || undefined);
                setHostPhotoUri(newAvatarUri || null);
                if (hostPhone) {
                  await hostStorage
                    .saveHostProfile(hostPhone, { photoUri: newAvatarUri || null })
                    .catch(() => { });
                }
              }
              if (user && updateProfile) {
                await updateProfile({
                  name: trimmedName || newName,
                  activityInterests: (newInterests || []) as any,
                  ...(newAvatarUri !== undefined ? { avatarUrl: newAvatarUri || '' } : {}),
                });
              }
              goBack();
            }}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === '76_logout' && (
          <Screen76LogoutSheet
            isStandaloneScreen={true}
            onClose={goBack}
            onConfirmLogout={handleAttendeeLogout}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === '77_delete_account' && (
          <Screen77DeleteAccount
            onBack={goBack}
            onGoToTickets={() => {
              setActiveTab('Tickets');
              navigateTo('12_my_tickets');
            }}
            onConfirmDelete={async () => {
              await deleteAccount();
              resetAllNavSessionState();
              setActiveTab('Discover');
              navigateTo('20_account_deleted', true);
            }}
            onNavigateBoard9Screen={(id) => {
              if (id === 'host_welcome') {
                handleSwitchToHostMode();
              } else {
                navigateTo(id as ScreenId);
              }
            }}
          />
        )}

        {currentScreen === 'wallet' && (
          <WalletScreen
            onBack={goBack}
            onOpenTicket={(t) => {
              setBookedTicket(t);
              setBookedTicketId(t.id);
              if (t.eventId) {
                const found = events.find((e) => e.id === t.eventId);
                if (found) setSelectedEvent(found);
              }
              navigateTo('51_ticket_pass');
            }}
            onBrowseEvents={() => {
              setActiveTab('Discover');
              navigateTo('04_discover');
            }}
          />
        )}

        {currentScreen === 'privacy' && (
          <PrivacyScreen
            onBack={goBack}
          />
        )}

        {/* Page 19: Notifications */}
        {currentScreen === 'notifications' && (
          <NotificationsScreen
            onBack={goBack}
            onNavigate={(screen, params) => {
              if (params?.ticketId) {
                setBookedTicketId(params.ticketId);
                const matched = tickets.find((t) => t.id === params.ticketId);
                if (matched) setActiveTicket(matched);
              }
              if (params?.eventId && events.length > 0) {
                const matched = events.find((e) => e.id === params.eventId);
                if (matched) setSelectedEvent(matched);
              }
              if (params?.communityId) {
                setSelectedCommunityId(params.communityId);
              }
              navigateTo(screen);
            }}
          />
        )}

        {/* Page 20: Account Deleted */}
        {currentScreen === '20_account_deleted' && (
          <Screen20AccountDeleted
            onBack={() => {
              setActiveTab('Discover');
              navigateTo('01_welcome');
            }}
            userName={user?.name}
          />
        )}




        {/* HEADLINER NEW HOST MODE FLOW (Screens 01 - 05) */}
        {currentScreen === 'host_welcome' && (
          <HostWelcomeScreen
            onBack={() => {
              if (!goBack()) {
                navigateTo('01_welcome', true);
              }
            }}
            onGetStarted={async () => {
              const existingPhone = user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '';
              setIsHostLoginMode(false);
              setHostPhone(existingPhone || '');
              setHostName('');
              setHostPhotoUri(null);
              setHostInstagram('');
              setHostCrewName('');
              setHostCrewSlug('');
              setHostSelectedGoal('crew');
              navigateTo('host_phone');
            }}
            onAlreadyHaveAccount={async () => {
              const existingPhone = user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '';
              setIsHostLoginMode(true);
              if (existingPhone && !hostPhone) setHostPhone(existingPhone);
              setHostName('');
              setHostPhotoUri(null);
              navigateTo('host_phone');
            }}
            onBackToGuest={() => {
              const effectiveName = resolveValidName(hostName, user?.name, onboardingName);
              if (effectiveName) setOnboardingName(effectiveName);
              setRole('attendee');
              setActiveTab('Discover');
              navigateTo(isAuthenticated && user ? '04_discover' : '01_user_welcome');
            }}
          />
        )}

        {currentScreen === 'host_phone' && (
          <HostPhoneScreen
            initialPhone={hostPhone}
            isLoginMode={isHostLoginMode}
            onBack={goBack}
            onSendCode={async (p) => {
              if (isRequestingOtpRef.current) return;
              isRequestingOtpRef.current = true;
              const clean = p.replace(/\D/g, '').slice(-10);
              if (clean !== hostPhone) {
                setHostName('');
                setOnboardingName('');
                setHostPhotoUri(null);
                setOnboardingPhotoUri(undefined);
                setHostCrewName('');
                setHostCrewSlug('');
                setHostedCrews([]);
                setActiveHostEvent(null);
                setEditingEventId(null);
                setHasCreatedHostEvent(false);
                setHostPaymentStatus('not_setup');
                setHostBankDetails(null);
                setHasSetupPayments(false);
              }
              setHostPhone(clean);
              setHostOtp('');
              try {
                const res = await authService.requestOtp(clean, 'phone');
                if (res?.devCode) {
                  setHostOtp(res.devCode);
                }
              } catch (e: any) {
                console.log('[AUTH] Host requestOtp notice:', e);
                Alert.alert('Unable to Send Code', e?.message || 'Could not send verification code. Please check your phone number and connection.');
                return;
              } finally {
                isRequestingOtpRef.current = false;
              }
              navigateTo('host_code');
            }}
          />
        )}

        {currentScreen === 'host_code' && (
          <HostCodeScreen
            phone={hostPhone}
            initialCode={hostOtp}
            onBack={goBack}
            onChangeNumber={() => navigateTo('host_phone')}
            onResend={async () => {
              const res = await authService.requestOtp(hostPhone, 'phone');
              setHostOtp(res?.devCode || '');
            }}
            onVerifySuccess={async (enteredCode) => {
              const codeToVerify = (enteredCode || hostOtp || '').trim();
              if (codeToVerify.length < 6) {
                throw new Error('Please enter the 6-digit verification code.');
              }
              const cleanPhone = hostPhone.replace(/\D/g, '').slice(-10);
              const existingPhone10 = user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '';
              const fallbackNameIfSamePhone =
                existingPhone10 && existingPhone10 === cleanPhone
                  ? resolveValidName(hostName, user?.name, onboardingName)
                  : undefined;
              const res = await authService.verifyOtp(
                cleanPhone,
                'phone',
                codeToVerify,
                fallbackNameIfSamePhone || undefined,
                'organiser'
              );
              if (!res?.user || !res?.tokens?.accessToken) {
                throw new Error('Host verification failed. Please check the OTP code and try again.');
              }
              const verifiedUser = res.user;
              const isNew = Boolean(res.isNewUser);
              const backendPortal = (res as any)?.hostPortal || null;
              const syncedName = resolveValidName(res.user.name, fallbackNameIfSamePhone);
              await setSessionUser({
                ...res.user,
                role: 'organiser',
                ...(syncedName ? { name: syncedName } : {}),
                avatarUrl: res.user.avatarUrl || hostPhotoUri || user?.avatarUrl,
              });
              setRole('organiser');

              // Cross-device authoritative host data fetch
              let portalData = backendPortal;
              try {
                const fetched = await hostStorage.fetchAndCacheHostPortal(cleanPhone);
                if (fetched.hostPortal) {
                  portalData = fetched.hostPortal;
                }
              } catch (e) {
                console.log('[AUTH] fetchAndCacheHostPortal error:', e);
              }

              // Check for saved host profile in storage and database
              const savedHost = await hostStorage.getHostProfile(cleanPhone);
              const hostedCrewsList = await communityService.getMyHostedCommunities();
              const hasHostCrews = Boolean(hostedCrewsList && hostedCrewsList.length > 0);

              const hostCrewObj = portalData?.crew || (hasHostCrews ? hostedCrewsList[0] : null);
              const hostEventsList = (portalData?.events && portalData.events.length > 0)
                ? portalData.events
                : events.filter(e =>
                  (cleanPhone && e.hostName && e.hostName.includes(cleanPhone)) ||
                  (verifiedUser?.name && e.hostName?.toLowerCase() === verifiedUser.name.toLowerCase()) ||
                  (savedHost?.name && e.hostName?.toLowerCase() === savedHost.name.toLowerCase()) ||
                  (savedHost?.crewName && e.communityName?.toLowerCase() === savedHost.crewName.toLowerCase()) ||
                  (hasHostCrews && hostedCrewsList.some(c => c.id === e.communityId))
                );

              const hasExistingHostSetup = Boolean(
                portalData?.isHost ||
                hostCrewObj ||
                hostEventsList.length > 0 ||
                (savedHost && (savedHost.isHostOnboarded || savedHost.hasCreatedHostEvent || (savedHost.name && savedHost.name.trim() !== 'Host Captain' && savedHost.name.trim() !== 'Athlete' && savedHost.name.trim() !== 'AltCrew Athlete'))) ||
                hasHostCrews ||
                (!isNew && verifiedUser?.name && verifiedUser.name !== 'Athlete' && verifiedUser.name !== 'Host Captain' && verifiedUser.name !== 'AltCrew Athlete')
              );

              if (isHostLoginMode && hasExistingHostSetup) {
                const resolvedRealName = resolveValidName(
                  portalData?.user?.name,
                  savedHost?.name,
                  verifiedUser?.name,
                  hostName,
                  fallbackNameIfSamePhone
                );
                const resolvedName = resolvedRealName || resolveValidName(hostCrewObj?.name) || 'Host';
                const resolvedCrew = portalData?.crew?.name || savedHost?.crewName || (hostCrewObj ? hostCrewObj.name : (hostEventsList[0]?.communityName || ''));
                const resolvedSlug = portalData?.crew?.handle || savedHost?.crewSlug || (hostCrewObj ? hostCrewObj.handle : (hostEventsList[0]?.communityId || ''));
                const resolvedActivities = portalData?.crew?.activities && portalData.crew.activities.length > 0
                  ? portalData.crew.activities
                  : (savedHost?.activities && savedHost.activities.length > 0
                    ? savedHost.activities
                    : (verifiedUser?.activityInterests || ['Running']));

                setHostName(resolvedName);
                if (resolvedRealName) {
                  setOnboardingName(resolvedRealName);
                }
                const resolvedAvatar = savedHost?.photoUri || portalData?.user?.avatar || null;
                if (resolvedAvatar) {
                  setHostPhotoUri(resolvedAvatar);
                }
                if (updateProfile && (resolvedRealName || resolvedAvatar)) {
                  await updateProfile({
                    role: 'organiser',
                    ...(resolvedRealName ? { name: resolvedRealName } : {}),
                    ...(resolvedAvatar ? { avatarUrl: resolvedAvatar } : {}),
                  });
                }
                setHostCrewName(resolvedCrew);
                setHostCrewSlug(resolvedSlug);
                setHostActivities(resolvedActivities);

                // Membership restore
                if (portalData?.membership) {
                  setCreatedMembershipName(portalData.membership.name);
                  setCreatedMembershipPrice(portalData.membership.price);
                  setCreatedMembershipPerks(portalData.membership.perks);
                  setHasPublishedMembership(portalData.membership.hasPublished !== false);
                } else if (savedHost?.membership) {
                  setCreatedMembershipName(savedHost.membership.name);
                  setCreatedMembershipPrice(savedHost.membership.price);
                  setCreatedMembershipPerks(savedHost.membership.perks);
                  setHasPublishedMembership(savedHost.membership.hasPublished);
                } else if (hostCrewObj?.membershipTiers && hostCrewObj.membershipTiers.length > 0) {
                  const tier = hostCrewObj.membershipTiers[0];
                  setCreatedMembershipName(tier.name);
                  setCreatedMembershipPrice(tier.priceMonthly || tier.priceAnnual || 0);
                  setCreatedMembershipPerks(tier.perks || []);
                  setHasPublishedMembership(true);
                }

                // Active event restore
                const chosenActive = portalData?.activeEvent || (hostEventsList.length > 0 ? hostEventsList[0] : null);
                if (chosenActive) {
                  setActiveHostEvent(chosenActive);
                  setHasCreatedHostEvent(true);
                  try {
                    await refreshEvents();
                  } catch { }
                } else if (savedHost?.activeEventId) {
                  const foundEv = events.find(e => e.id === savedHost.activeEventId);
                  if (foundEv) {
                    setActiveHostEvent(foundEv);
                    setHasCreatedHostEvent(true);
                  }
                }

                // Payments and banking state restore
                const paymentSt: HostPaymentStatus = portalData?.paymentStatus || savedHost?.paymentStatus || 'not_setup';
                const bankDet: HostBankDetails | null = portalData?.bankDetails || savedHost?.bankDetails || null;
                setHostPaymentStatus(paymentSt);
                setHostBankDetails(bankDet);
                setHasSetupPayments(paymentSt === 'verified');

                // Persist full host profile locally
                await hostStorage.saveHostProfile(cleanPhone, {
                  phone: cleanPhone,
                  name: resolvedName,
                  crewName: resolvedCrew,
                  crewSlug: resolvedSlug,
                  activities: resolvedActivities,
                  hasCreatedHostEvent: Boolean(chosenActive || hostEventsList.length > 0),
                  activeEventId: chosenActive?.id || savedHost?.activeEventId || null,
                  hasSetupPayments: paymentSt === 'verified',
                  paymentStatus: paymentSt,
                  bankDetails: bankDet || undefined,
                  membership: portalData?.membership || savedHost?.membership,
                  isHostOnboarded: true,
                });

                navigateTo('host_home');
              } else {
                const carryOverName = resolveValidName(
                  portalData?.user?.name,
                  savedHost?.name,
                  verifiedUser?.name,
                  fallbackNameIfSamePhone
                );
                if (carryOverName) {
                  setHostName(carryOverName);
                  setOnboardingName(carryOverName);
                }
                navigateTo('host_name');
              }
            }}
            onWhatsAppPress={() => { }}
          />
        )}

        {currentScreen === 'host_name' && (
          <HostNameScreen
            initialName={resolveValidName(hostName, user?.name, onboardingName)}
            initialPhotoUri={hostPhotoUri || user?.avatarUrl || null}
            onBack={goBack}
            onNext={async (name, photo, extra) => {
              const trimmedName = name.trim();
              setHostName(trimmedName);
              if (trimmedName) {
                setOnboardingName(trimmedName);
              }
              if (photo) {
                setHostPhotoUri(photo);
                setOnboardingPhotoUri(photo);
              }
              if (updateProfile) {
                await updateProfile({
                  ...(trimmedName ? { name: trimmedName } : {}),
                  ...(photo ? { avatarUrl: photo } : {}),
                  ...(extra?.dateOfBirth ? { dateOfBirth: extra.dateOfBirth } : {}),
                  ...(extra?.email ? { email: extra.email } : {}),
                });
              }
              await hostStorage.saveHostProfile(hostPhone, {
                name: trimmedName,
                photoUri: photo || hostPhotoUri || null,
              });
              navigateTo('host_choice');
            }}
          />
        )}

        {currentScreen === 'host_choice' && (
          <HostChoiceScreen
            userName={hostName}
            initialChoice={hostSelectedGoal}
            onBack={goBack}
            onNext={async (choice) => {
              setHostSelectedGoal(choice);
              setRole('organiser');
              if (updateProfile && user?.role !== 'organiser') {
                try {
                  await updateProfile({ role: 'organiser' });
                } catch { }
              }
              navigateTo('host_photo_sheet');
            }}
          />
        )}

        {/* GROUP 2: CREW SETUP SCREENS (06 - 10) */}
        {currentScreen === 'host_crew_intro' && (
          <HostCrewIntroScreen
            onBack={goBack}
            onStart={() => navigateTo('host_crew_instagram')}
          />
        )}

        {currentScreen === 'host_crew_instagram' && (
          <HostCrewInstagramScreen
            initialUsername={hostInstagram}
            onBack={goBack}
            onContinue={(user) => {
              setHostInstagram(user);
              navigateTo('host_crew_importing');
            }}
            onSkip={() => navigateTo('host_crew_name')}
          />
        )}

        {currentScreen === 'host_crew_importing' && (
          <HostCrewImportingScreen
            username={hostInstagram}
            onComplete={() => navigateTo('host_crew_name')}
            onSkip={() => navigateTo('host_crew_name')}
          />
        )}

        {currentScreen === 'host_crew_name' && (
          <HostCrewNameScreen
            initialCrewName={isAddingAnotherCrew ? newCrewName : hostCrewName}
            initialSlug={isAddingAnotherCrew ? newCrewSlug : hostCrewSlug}
            initialLogoUri={isAddingAnotherCrew ? newCrewLogoUri : hostCrewLogoUri}
            isFromInstagram={!isAddingAnotherCrew && Boolean(hostInstagram)}
            onBack={goBack}
            onNext={(name, slug, logoUri) => {
              if (isAddingAnotherCrew) {
                setNewCrewName(name);
                setNewCrewSlug(slug);
                setNewCrewLogoUri(logoUri ?? null);
              } else {
                setHostCrewName(name);
                setHostCrewSlug(slug);
                setHostCrewLogoUri(logoUri ?? null);
              }
              navigateTo('host_crew_activities');
            }}
          />
        )}

        {currentScreen === 'host_crew_activities' && (
          <HostCrewActivitiesScreen
            initialActivities={isAddingAnotherCrew ? newCrewActivities : hostActivities}
            onBack={goBack}
            onNext={(activities) => {
              if (isAddingAnotherCrew) {
                setNewCrewActivities(activities);
              } else {
                setHostActivities(activities);
              }
              navigateTo('host_crew_check');
            }}
          />
        )}

        {currentScreen === 'host_crew_check' && (() => {
          const effectiveCrewName = isAddingAnotherCrew ? newCrewName : hostCrewName;
          const effectiveCrewSlug = isAddingAnotherCrew ? newCrewSlug : hostCrewSlug;
          const effectiveActivities = isAddingAnotherCrew ? newCrewActivities : hostActivities;
          const effectiveCoverUri = isAddingAnotherCrew ? newCrewCoverUri : hostCrewCoverUri;
          const effectiveLogoUri = isAddingAnotherCrew ? newCrewLogoUri : hostCrewLogoUri;
          return (
            <HostCrewCheckScreen
              crewName={effectiveCrewName}
              crewSlug={effectiveCrewSlug}
              bio={effectiveActivities.length > 0 ? `${effectiveActivities.join(', ')} sessions.` : ''}
              activities={effectiveActivities}
              logoUri={effectiveLogoUri}
              coverUri={effectiveCoverUri}
              onCoverChange={(nextCover) => {
                if (isAddingAnotherCrew) {
                  setNewCrewCoverUri(nextCover);
                } else {
                  setHostCrewCoverUri(nextCover);
                }
              }}
              onBack={goBack}
              onEdit={() => navigateTo('host_crew_name')}
              onCreateMyCrew={async () => {
                setRole('organiser');
                if (updateProfile) {
                  const effectiveHostName = resolveValidName(hostName, user?.name, onboardingName);
                  const cleanHostPhone = (hostPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
                  await updateProfile({
                    role: 'organiser',
                    ...(effectiveHostName ? { name: effectiveHostName } : {}),
                    ...(cleanHostPhone.length === 10 ? { phone: `+91${cleanHostPhone}` } : {}),
                  });
                }
                let createdName = effectiveCrewName;
                let createdSlug = effectiveCrewSlug || effectiveCrewName.toLowerCase().replace(/\s+/g, '-');
                const newCrew = await communityService.createCommunity({
                  name: effectiveCrewName,
                  handle: createdSlug,
                  description: effectiveActivities.length > 0 ? `${effectiveActivities.join(', ')} sessions.` : '',
                  logoUrl: effectiveLogoUri || '',
                  coverUrl: effectiveCoverUri || '',
                  locationCity: user?.location?.city || 'Bengaluru',
                  primaryActivity: (effectiveActivities[0] || 'Running') as any,
                  hostOwnerId: user?.id || `usr_${Date.now()}`,
                  hostPhone: hostPhone || user?.phone,
                });
                if (!newCrew) {
                  throw new Error('Could not create crew. Please try again.');
                }
                setHostedCrews((prev) => [newCrew, ...prev.filter((c) => c.id !== newCrew.id)]);
                createdName = newCrew.name;
                createdSlug = newCrew.handle;
                setHostCrewName(newCrew.name);
                setHostCrewSlug(newCrew.handle);
                if (!isAddingAnotherCrew) {
                  setHostCrewCoverUri(newCrew.coverUrl || null);
                }
                if (newCrew.primaryActivity) setHostActivities([newCrew.primaryActivity]);
                await communityService.setActiveHostCommunity(newCrew.id);

                const wasAddingAdditional = isAddingAnotherCrew;
                setIsAddingAnotherCrew(false);
                if (wasAddingAdditional) {
                  setNewCrewCoverUri(null);
                  setNewCrewLogoUri(null);
                }
                await hostStorage.saveHostProfile(hostPhone, {
                  crewName: createdName,
                  crewSlug: createdSlug,
                  activities: effectiveActivities,
                  isHostOnboarded: true,
                });
                return true;
              }}
              onViewCrew={() => {
                navigateTo('host_crew_tab');
              }}
            />
          );
        })()}

        {currentScreen === 'host_home' && (
          <HostHomeScreen
            userName={resolveValidName(hostName, user?.name, onboardingName)}
            phone={hostPhone || user?.phone || ''}
            crewName={hostCrewName || (hostedCrews[0]?.name) || ''}
            crewSlug={hostCrewSlug || (hostedCrews[0]?.handle) || ''}
            crewMemberCount={hostedCrews[0]?.memberCount ?? tickets.length ?? 0}
            broadcasts={getHostBroadcastsList()}
            activities={hostActivities}
            events={(() => {
              const activeCrewId = hostedCrews[0]?.id;
              if (!activeCrewId) return activeHostEvent ? [activeHostEvent] : [];
              return events.filter((e) => e.communityId === activeCrewId);
            })()}
            onCreateEvent={startNewEventFlow}
            onSetupPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            onOpenPayouts={() => navigateTo('host_payouts')}
            onShareCrew={() => navigateTo('host_share_sheet')}
            onCreateMembership={() => navigateTo('host_membership_name')}
            hasMembership={hasPublishedMembership}
            hasSetupPayments={hasSetupPayments}
            paymentStatus={hostPaymentStatus}
            showSavedToast={showMembershipSavedToast}
            membershipName={createdMembershipName}
            membershipPrice={createdMembershipPrice}
            membershipPerks={createdMembershipPerks}
            onEditMembership={() => navigateTo('host_membership_name')}
            onViewMembershipMembers={() => navigateTo('host_membership_members')}
            onEditCrewPage={() => navigateTo('host_edit_crew')}
            onOpenRecap={(eventId) => {
              if (eventId) {
                const found = events.find((e) => e.id === eventId);
                if (found) setActiveHostEvent(found);
              }
              navigateTo('host_event_recap');
            }}
            onBroadcasts={() => navigateTo('host_new_broadcast')}
            onCreateAnotherCrew={startNewCrewFlow}
            onManageEvent={(e) => {
              if (e) setActiveHostEvent(e);
              navigateTo('host_event_manage');
            }}
            onBackToAttendee={() => handleSwitchToAttendeeView({ syncEventLocation: true })}
            onSwitchCrew={() => {
              navigateTo('host_my_crews');
            }}
            onLogout={() => handleHostLogout('host_welcome')}
            onDeleteAccount={handleHostDeleteAccount}
            onTabPress={(tab) => {
              if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
          />
        )}

        {currentScreen === 'host_crew_tab' && (
          <HostCrewTabScreen
            crewName={hostCrewName || (hostedCrews[0]?.name) || ''}
            crewSlug={hostCrewSlug || (hostedCrews[0]?.handle) || ''}
            hasMembership={hasPublishedMembership}
            showSavedToast={showMembershipSavedToast}
            onDismissSavedToast={() => setShowMembershipSavedToast(false)}
            membershipName={createdMembershipName}
            membershipPrice={createdMembershipPrice}
            membershipPerks={createdMembershipPerks}
            membersCount={hostedCrews[0]?.memberCount ?? tickets.length ?? 0}
            eventsLiveCount={
              hostedCrews[0]?.id
                ? events.filter((e) => e.communityId === hostedCrews[0].id).length
                : 0
            }
            membershipsCount={hasPublishedMembership ? 1 : 0}
            broadcasts={getHostBroadcastsList()}
            onBackToAttendee={() => handleSwitchToAttendeeView({ syncEventLocation: true })}
            onBroadcasts={() => navigateTo('host_new_broadcast')}
            onNewBroadcast={() => navigateTo('host_new_broadcast')}
            onCreateEvent={startNewEventFlow}
            onEditCrewPage={() => navigateTo('host_edit_crew')}
            onShareCrew={() => navigateTo('host_share_sheet')}
            onCreateAnotherCrew={() => navigateTo('host_add_crew')}
            onOpenTeam={() => navigateTo('host_crew_team')}
            onViewAllCrews={() => navigateTo('host_all_crews')}
            onSwitchCrew={() => navigateTo('host_my_crews')}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onEditMembership={() => navigateTo('host_membership_name')}
            onViewMembershipMembers={() => navigateTo('host_membership_members')}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
            onPlusPress={startNewEventFlow}
            currentTab="CREW"
          />
        )}

        {currentScreen === 'host_membership_name' && (
          <HostMembershipNameScreen
            initialName={createdMembershipName}
            onClose={goBack}
            onNext={(membershipName) => {
              setCreatedMembershipName(membershipName);
              navigateTo('host_membership_price');
            }}
          />
        )}

        {currentScreen === 'host_membership_price' && (
          <HostMembershipPriceScreen
            initialPrice={createdMembershipPrice}
            onBack={goBack}
            onNext={(priceData) => {
              setCreatedMembershipPrice(priceData.price);
              navigateTo('host_membership_perks');
            }}
          />
        )}

        {currentScreen === 'host_membership_perks' && (
          <HostMembershipPerksScreen
            crewName={hostCrewName}
            membershipName={createdMembershipName}
            price={createdMembershipPrice}
            onBack={goBack}
            onPublish={async (data) => {
              const mName = data.membershipName || createdMembershipName || 'Crew Membership';
              const mPrice = data.price !== undefined ? data.price : createdMembershipPrice;
              const mPerks = data.perks && data.perks.length > 0 ? data.perks : createdMembershipPerks;
              setCreatedMembershipName(mName);
              setCreatedMembershipPrice(mPrice);
              setCreatedMembershipPerks(mPerks);
              setHasPublishedMembership(true);
              setShowMembershipSavedToast(true);
              if (hostedCrews[0]?.id) {
                try {
                  await communityService.saveMembershipTier(hostedCrews[0].id, {
                    id: `tier_${hostedCrews[0].id}`,
                    communityId: hostedCrews[0].id,
                    name: mName,
                    priceMonthly: mPrice,
                    priceAnnual: mPrice * 10,
                    perks: mPerks,
                    activeMembersCount: 0,
                    isFeatured: true,
                  });
                } catch (err) {
                  console.log('[HOST] Membership tier sync notice:', err);
                }
              }
              await hostStorage.saveHostProfile(hostPhone, {
                membership: {
                  name: mName,
                  price: mPrice,
                  perks: mPerks,
                  hasPublished: true,
                },
                isHostOnboarded: true,
              });
              if (!hasSetupPayments) {
                setHistory(['host_home']);
                historyRef.current = ['host_home'];
                navigateTo('host_setup_payments', true);
              } else {
                setHistory([]);
                historyRef.current = [];
                navigateTo('host_home', true);
              }
            }}
          />
        )}

        {currentScreen === 'host_new_broadcast' && (() => {
          const nextEventGoingCount =
            activeHostEvent?.attendeeCount ||
            tickets.filter((t) => activeHostEvent && t.eventId === activeHostEvent.id).length ||
            0;
          const crewMembersCount = hostedCrews[0]?.memberCount ?? 0;
          const everyoneCount = Math.max(crewMembersCount, nextEventGoingCount);
          return (
            <HostNewBroadcastScreen
              crewName={hostCrewName || hostedCrews[0]?.name || ''}
              recipientCounts={{
                everyone: everyoneCount,
                members: membershipDashboardData.members.length,
                going: nextEventGoingCount,
              }}
              onClose={goBack}
              onSend={async (data) => {
                const mappedGroup =
                  data.targetId === 'members'
                    ? 'members_only'
                    : data.targetId === 'going'
                      ? 'attendees'
                      : 'all';
                try {
                  if (hostedCrews[0]?.id) {
                    const createdAnn = await communityService.createAnnouncement(hostedCrews[0].id, {
                      title: data.title,
                      content: data.message,
                      targetGroup: mappedGroup,
                      authorName: hostName || user?.name || 'Host',
                    });
                    if (createdAnn) {
                      setHostedCrews((prev) =>
                        prev.map((c, idx) =>
                          idx === 0 || c.id === hostedCrews[0]?.id
                            ? {
                              ...c,
                              announcements: [
                                createdAnn,
                                ...(c.announcements || []).filter((a: any) => a.id !== createdAnn.id),
                              ],
                            }
                            : c
                        )
                      );
                    }
                  }
                  await notificationService.addNotification({
                    title: data.title,
                    subtitle: `${hostCrewName || 'Crew'} Broadcast`,
                    message: data.message,
                    category: 'community',
                    actionScreen: hostedCrews[0]?.id ? '18_community' : undefined,
                    metadata: hostedCrews[0]?.id ? { communityId: hostedCrews[0].id } : undefined,
                  });
                  await refreshNotifications();
                } catch (e) {
                  console.log('[BROADCAST] Notification notice:', e);
                }
                navigateTo('host_crew_tab', true);
              }}
            />
          );
        })()}

        {currentScreen === 'host_edit_crew' && (
          <HostEditCrewScreen
            initialCrewName={hostCrewName || hostedCrews[0]?.name || ''}
            initialSlug={hostCrewSlug || hostedCrews[0]?.handle || ''}
            initialBio={hostedCrews[0]?.description || ''}
            initialCoverUrl={hostedCrews[0]?.coverUrl || null}
            onBack={goBack}
            onOpenTeam={() => navigateTo('host_crew_team')}
            onSave={async (data) => {
              setHostCrewName(data.crewName);
              setHostCrewSlug(data.slug);
              setShowMembershipSavedToast(true);
              if (hostedCrews[0]?.id) {
                const updatedCrew = await communityService.updateCommunity(hostedCrews[0].id, {
                  name: data.crewName,
                  handle: data.slug,
                  description: data.bio,
                  ...(data.coverUri !== undefined ? { coverUrl: data.coverUri || '' } : {}),
                  ...(data.instagram !== undefined ? { instagramHandle: data.instagram } : {}),
                } as any);
                if (updatedCrew) {
                  setHostedCrews((prev) =>
                    prev.map((c) => (c.id === updatedCrew.id ? { ...c, ...updatedCrew } : c))
                  );
                }
              }
              await hostStorage.saveHostProfile(hostPhone, {
                crewName: data.crewName,
                crewSlug: data.slug,
                isHostOnboarded: true,
              });
              navigateTo('host_crew_tab');
            }}
            onDeleteCrew={async () => {
              if (hostedCrews[0]?.id) {
                const delId = hostedCrews[0].id;
                await communityService.deleteCommunity(delId);
                const next = hostedCrews.filter((c) => c.id !== delId);
                setHostedCrews(next);
                setHostCrewName(next[0]?.name || '');
                setHostCrewSlug(next[0]?.handle || '');
                if (hostPhone) {
                  await hostStorage
                    .saveHostProfile(hostPhone, {
                      crewName: next[0]?.name || '',
                      crewSlug: next[0]?.handle || '',
                      ...(next.length === 0 ? { activeEventId: null } : {}),
                    })
                    .catch(() => { });
                }
              }
              navigateTo('host_home');
            }}
          />
        )}

        {currentScreen === 'host_add_crew' && (
          <HostAddCrewFlowScreen
            existingCrewName={hostCrewName || hostedCrews[0]?.name || 'Your Crew'}
            onClose={goBack}
            onFinish={async (res) => {
              const created = await communityService.createCommunity({
                name: res.name,
                handle: res.slug,
                description: res.bio,
                city: res.cities[0] || 'Bengaluru',
                activities: res.activities,
                instagramHandle: res.instagram,
                sharedSettings: {
                  shareBank: res.shareBank,
                  shareRules: res.shareRules,
                  shareTeam: res.shareTeam,
                },
                hostId: user?.id || 'usr_host',
                hostName: hostName || user?.name || 'Host',
              } as any);
              if (!created) {
                throw new Error('Could not save your new crew to the server.');
              }
              setHostedCrews((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
              setHostCrewName(created.name);
              setHostCrewSlug(created.handle || res.slug);
              await communityService.setActiveHostCommunity(created.id).catch(() => { });
              if (hostPhone) {
                await hostStorage
                  .saveHostProfile(hostPhone, {
                    crewName: created.name,
                    crewSlug: created.handle || res.slug,
                    activities: res.activities,
                    isHostOnboarded: true,
                  })
                  .catch(() => { });
              }
            }}
            onOpenNewCrew={(res) => {
              setHostCrewName(res.name);
              setHostCrewSlug(res.slug);
              navigateTo('host_crew_tab', true);
            }}
            onCrossPromote={async (res) => {
              const targetCommId = hostedCrews[0]?.id;
              if (targetCommId) {
                await communityService.createAnnouncement(targetCommId, {
                  title: `We just launched ${res.name}`,
                  content: `Join our newest crew page at altcrew.in/${res.slug}. First events are live now.`,
                  targetGroup: 'all',
                  authorName: hostName || user?.name || 'Host',
                });
              }
            }}
          />
        )}

        {currentScreen === 'host_all_crews' && (
          <HostAllCrewsScreen
            crews={hostedCrews}
            events={events.filter((e) =>
              hostedCrews.some((c) => c.id === e.communityId)
            )}
            onBack={goBack}
            onSelectEvent={(evt) => {
              setActiveHostEvent(evt);
              navigateTo('host_event_manage');
            }}
            onSelectCrew={(crewId) => {
              handleSwitchActiveCrew(crewId);
              navigateTo('host_crew_tab');
            }}
          />
        )}

        {currentScreen === 'host_crew_team' && (
          <HostCrewTeamScreen
            crewName={hostCrewName || hostedCrews[0]?.name || 'Your Crew'}
            crews={hostedCrews.map((c) => ({ id: c.id, name: c.name }))}
            ownerName={resolveValidName(hostName, user?.name, onboardingName) || 'You'}
            ownerPhone={hostPhone || user?.phone || ''}
            onBack={goBack}
          />
        )}

        {currentScreen === 'host_membership_members' && (
          <HostMembershipMembersScreen
            membershipName={createdMembershipName || membershipDashboardData.membershipName || 'Membership'}
            monthlyNet={membershipDashboardData.monthlyNet}
            leftThisMonth={membershipDashboardData.leftThisMonth}
            members={membershipDashboardData.members}
            onBack={goBack}
            onMessageMembers={() => navigateTo('host_new_broadcast')}
          />
        )}

        {currentScreen === 'host_events_tab' && (
          <HostEventsTabScreen
            currentTab="EVENTS"
            events={(() => {
              const activeCrewId = hostedCrews[0]?.id;
              const myPhoneDigits = (hostPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
              const matching = activeCrewId
                ? events.filter((e) => e.communityId === activeCrewId)
                : events.filter((e) => {
                    if (activeHostEvent && e.id === activeHostEvent.id) return true;
                    if (user?.id && (e as any).hostOwnerId === user.id) return true;
                    const ePhone = String((e as any).hostPhone || '').replace(/\D/g, '').slice(-10);
                    if (myPhoneDigits && ePhone && ePhone === myPhoneDigits) return true;
                    return false;
                  });
              const nowMs = Date.now();
              const mapped = matching.map((e) => {
                const isPastByDate = getLateRegistrationStatus(e, nowMs).isRegistrationClosed;
                return {
                  id: e.id,
                  title: e.title.toUpperCase(),
                  dateStr: `${e.dateDisplay || e.date} · ${e.time}`,
                  bookedStr: `${e.attendeeCount || 0} of ${e.capacity || 50} booked`,
                  priceStr: e.eventPrice && e.eventPrice > 0 ? `₹${e.eventPrice}` : 'Free',
                  status:
                    e.status === 'cancelled'
                      ? ('CANCELLED' as const)
                      : e.status === 'completed' || (isPastByDate && (e.status as string) !== 'draft')
                        ? ('PAST' as const)
                        : (e.status as string) === 'draft'
                          ? ('DRAFT' as const)
                          : ('LIVE' as const),
                  theme: (e.activity?.toLowerCase().includes('trek')
                    ? 'orange'
                    : e.activity?.toLowerCase().includes('yoga')
                      ? 'pink'
                      : 'cobalt') as 'orange' | 'pink' | 'cobalt',
                  coverImage: e.coverImage,
                };
              });

              const hasDraftInProgress =
                !editingEventId && createdEventName.replace(/\n/g, ' ').trim().length > 0;
              if (hasDraftInProgress) {
                const draftMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const dp = extractDateParts(createdEventWhen.date || '18');
                mapped.unshift({
                  id: '__local_draft__',
                  title: createdEventName.replace(/\n/g, ' ').trim().toUpperCase(),
                  dateStr: `${draftMonthNames[dp.month] || ''} ${dp.day} · ${createdEventWhen.time} ${createdEventWhen.ampm}`,
                  bookedStr: 'Saved draft · Tap to finish',
                  priceStr: createdEventPrice.priceType === 'FREE' ? 'Free' : `₹${createdEventPrice.price || 0}`,
                  status: 'DRAFT' as const,
                  theme: 'cobalt',
                  coverImage: createdEventCoverUri || '',
                });
              }

              return mapped;
            })()}
            onCreateEvent={startNewEventFlow}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onBroadcast={() => navigateTo('host_new_broadcast')}
            onCreateAnotherCrew={startNewCrewFlow}
            onManageEvent={(eventId) => {
              if (eventId === '__local_draft__') {
                navigateTo('host_event_name');
                return;
              }
              const found = events.find((e) => e.id === eventId);
              if (found) setActiveHostEvent(found);
              navigateTo('host_event_manage');
            }}
            onOpenRecap={(eventId) => {
              if (eventId) {
                const found = events.find((e) => e.id === eventId);
                if (found) setActiveHostEvent(found);
              }
              navigateTo('host_event_recap');
            }}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
          />
        )}

        {currentScreen === 'host_you_tab' && (
          <HostYouTabScreen
            userName={resolveValidName(hostName, user?.name, onboardingName) || 'HOST'}
            phone={hostPhone || user?.phone || ''}
            avatarUrl={hostPhotoUri || user?.avatarUrl || null}
            currentTab="YOU"
            crews={hostedCrews.map((c, i) => ({
              id: c.id,
              name: c.name.toUpperCase(),
              subtitle: `You're the owner · ${events.filter(e => e.communityId === c.id).length} events live`,
              role: 'owner' as const,
              eventsCount: events.filter(e => e.communityId === c.id).length,
              type: i % 2 === 0 ? ('checker' as const) : ('green_t' as const),
            }))}
            activeCrewId={hostedCrews[0]?.id}
            activeEventName={activeHostEvent?.title.toUpperCase()}
            activeTicketsSold={activeHostEvent?.attendeeCount || 0}
            activePendingPayout={`₹${((activeHostEvent?.eventPrice || 0) * (activeHostEvent?.attendeeCount || 0)).toLocaleString('en-IN')}`}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
            }}
            onEditProfile={() => navigateTo('host_name')}
            paymentStatus={hostPaymentStatus}
            bankLabel={
              hostBankDetails?.bankName && hostBankDetails?.accountNumber
                ? `${hostBankDetails.bankName}, ending ${hostBankDetails.accountNumber.replace(/\D/g, '').slice(-4)}`
                : undefined
            }
            onPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            onMyCrews={() => navigateTo('host_my_crews')}
            onSelectCrew={handleSwitchActiveCrew}
            onEditCrew={(crewId) => {
              handleSwitchActiveCrew(crewId);
              navigateTo('host_edit_crew');
            }}
            onCreateAnotherCrew={startNewCrewFlow}
            onCoHosts={() => navigateTo('host_event_co_host')}
            onNotifications={() => navigateTo('notifications')}
            onSwitchToGuestView={() => handleSwitchToAttendeeView()}
            onLogout={() => handleHostLogout('host_welcome')}
            onDeleteAccount={handleHostDeleteAccount}
            onCreateEvent={startNewEventFlow}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onBroadcast={() => navigateTo('host_new_broadcast')}
          />
        )}

        {currentScreen === 'host_my_crews' && (
          <HostYouTabScreen
            userName={resolveValidName(hostName, user?.name, onboardingName)}
            phone={hostPhone || user?.phone || ''}
            avatarUrl={hostPhotoUri || user?.avatarUrl || null}
            currentTab="YOU"
            initialCrewsSheetOpen={true}
            crews={hostedCrews.map((c, i) => ({
              id: c.id,
              name: c.name.toUpperCase(),
              subtitle: `You're the owner · ${events.filter(e => e.communityId === c.id).length} events live`,
              role: 'owner' as const,
              eventsCount: events.filter(e => e.communityId === c.id).length,
              type: i % 2 === 0 ? ('checker' as const) : ('green_t' as const),
            }))}
            activeCrewId={hostedCrews[0]?.id}
            activeEventName={activeHostEvent?.title.toUpperCase()}
            activeTicketsSold={activeHostEvent?.attendeeCount || 0}
            activePendingPayout={`₹${((activeHostEvent?.eventPrice || 0) * (activeHostEvent?.attendeeCount || 0)).toLocaleString('en-IN')}`}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
            onEditProfile={() => navigateTo('host_name')}
            paymentStatus={hostPaymentStatus}
            bankLabel={
              hostBankDetails?.bankName && hostBankDetails?.accountNumber
                ? `${hostBankDetails.bankName}, ending ${hostBankDetails.accountNumber.replace(/\D/g, '').slice(-4)}`
                : undefined
            }
            onPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            onMyCrews={() => navigateTo('host_my_crews')}
            onSelectCrew={handleSwitchActiveCrew}
            onEditCrew={(crewId) => {
              handleSwitchActiveCrew(crewId);
              navigateTo('host_edit_crew');
            }}
            onCreateAnotherCrew={startNewCrewFlow}
            onCoHosts={() => navigateTo('host_event_co_host')}
            onNotifications={() => navigateTo('notifications')}
            onSwitchToGuestView={() => handleSwitchToAttendeeView()}
            onLogout={() => handleHostLogout('host_welcome')}
            onDeleteAccount={handleHostDeleteAccount}
            onCreateEvent={startNewEventFlow}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onBroadcast={() => navigateTo('host_new_broadcast')}
          />
        )}

        {currentScreen === 'host_logout' && (
          <HostYouTabScreen
            userName={resolveValidName(hostName, user?.name, onboardingName)}
            phone={hostPhone || user?.phone || ''}
            avatarUrl={hostPhotoUri || user?.avatarUrl || null}
            currentTab="YOU"
            initialLogoutSheetOpen={true}
            crews={hostedCrews.map((c, i) => ({
              id: c.id,
              name: c.name.toUpperCase(),
              subtitle: `You're the owner · ${events.filter(e => e.communityId === c.id).length} events live`,
              role: 'owner' as const,
              eventsCount: events.filter(e => e.communityId === c.id).length,
              type: i % 2 === 0 ? ('checker' as const) : ('green_t' as const),
            }))}
            activeCrewId={hostedCrews[0]?.id}
            activeEventName={activeHostEvent?.title.toUpperCase()}
            activeTicketsSold={activeHostEvent?.attendeeCount || 0}
            activePendingPayout={`₹${((activeHostEvent?.eventPrice || 0) * (activeHostEvent?.attendeeCount || 0)).toLocaleString('en-IN')}`}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
            onEditProfile={() => navigateTo('host_name')}
            paymentStatus={hostPaymentStatus}
            bankLabel={
              hostBankDetails?.bankName && hostBankDetails?.accountNumber
                ? `${hostBankDetails.bankName}, ending ${hostBankDetails.accountNumber.replace(/\D/g, '').slice(-4)}`
                : undefined
            }
            onPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            onMyCrews={() => navigateTo('host_my_crews')}
            onSelectCrew={handleSwitchActiveCrew}
            onEditCrew={(crewId) => {
              handleSwitchActiveCrew(crewId);
              navigateTo('host_edit_crew');
            }}
            onCreateAnotherCrew={startNewCrewFlow}
            onCoHosts={() => navigateTo('host_event_co_host')}
            onNotifications={() => navigateTo('notifications')}
            onSwitchToGuestView={() => handleSwitchToAttendeeView()}
            onLogout={() => handleHostLogout('host_welcome')}
            onGoToMyEvent={() => navigateTo('host_event_manage')}
            onDeleteAccount={handleHostDeleteAccount}
            onCreateEvent={startNewEventFlow}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onBroadcast={() => navigateTo('host_new_broadcast')}
          />
        )}

        {currentScreen === 'host_delete_account' && (
          <HostYouTabScreen
            userName={resolveValidName(hostName, user?.name, onboardingName)}
            phone={hostPhone || user?.phone || ''}
            avatarUrl={hostPhotoUri || user?.avatarUrl || null}
            currentTab="YOU"
            initialDeleteSheetOpen={true}
            crews={hostedCrews.map((c, i) => ({
              id: c.id,
              name: c.name.toUpperCase(),
              subtitle: `You're the owner · ${events.filter(e => e.communityId === c.id).length} events live`,
              role: 'owner' as const,
              eventsCount: events.filter(e => e.communityId === c.id).length,
              type: i % 2 === 0 ? ('checker' as const) : ('green_t' as const),
            }))}
            activeCrewId={hostedCrews[0]?.id}
            activeEventName={activeHostEvent?.title.toUpperCase()}
            activeTicketsSold={activeHostEvent?.attendeeCount || 0}
            activePendingPayout={`₹${((activeHostEvent?.eventPrice || 0) * (activeHostEvent?.attendeeCount || 0)).toLocaleString('en-IN')}`}
            onTabPress={(tab) => {
              if (tab === 'HOME') navigateTo('host_home');
              else if (tab === 'EVENTS') navigateTo('host_events_tab');
              else if (tab === 'CREW') navigateTo('host_crew_tab');
              else if (tab === 'YOU') navigateTo('host_you_tab');
            }}
            onEditProfile={() => navigateTo('host_name')}
            paymentStatus={hostPaymentStatus}
            bankLabel={
              hostBankDetails?.bankName && hostBankDetails?.accountNumber
                ? `${hostBankDetails.bankName}, ending ${hostBankDetails.accountNumber.replace(/\D/g, '').slice(-4)}`
                : undefined
            }
            onPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            onMyCrews={() => navigateTo('host_my_crews')}
            onSelectCrew={handleSwitchActiveCrew}
            onEditCrew={(crewId) => {
              handleSwitchActiveCrew(crewId);
              navigateTo('host_edit_crew');
            }}
            onCreateAnotherCrew={startNewCrewFlow}
            onCoHosts={() => navigateTo('host_event_co_host')}
            onNotifications={() => navigateTo('notifications')}
            onSwitchToGuestView={() => handleSwitchToAttendeeView()}
            onLogout={() => handleHostLogout('host_welcome')}
            onGoToMyEvent={() => navigateTo('host_event_manage')}
            onDeleteAccount={handleHostDeleteAccount}
            onCreateEvent={startNewEventFlow}
            onCreateMembership={() => navigateTo('host_membership_name')}
            onBroadcast={() => navigateTo('host_new_broadcast')}
          />
        )}

        {currentScreen === 'host_event_kind' && (
          <HostEventKindScreen
            key={`kind_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            initialKind={(createdEventKind as any) || 'RUN'}
            onClose={goBack}
            onNext={(kind) => {
              setCreatedEventKind(kind);
              navigateTo('host_event_name');
            }}
          />
        )}

        {currentScreen === 'host_event_name' && (
          <HostEventNameScreen
            key={`name_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            initialName={createdEventName}
            initialHost={hostCrewName}
            initialHostSelection={createdEventHostedBy || undefined}
            userName={hostName || user?.name || ''}
            crewMemberCount={hostedCrews[0]?.memberCount ?? 0}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={(name, host) => {
              setCreatedEventName(name);
              setCreatedEventHostedBy(host);
              navigateTo('host_event_desc');
            }}
          />
        )}

        {currentScreen === 'host_event_desc' && (
          <HostEventDescScreen
            key={`desc_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            eventName={createdEventName}
            initialDescription={createdEventDesc}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={(desc) => {
              setCreatedEventDesc(desc);
              navigateTo('host_event_when');
            }}
          />
        )}

        {currentScreen === 'host_event_draft' && (
          <HostDraftSheet
            eventName={createdEventName}
            isStandaloneScreen={true}
            onClose={goBack}
            onUseDraft={(draft) => {
              setCreatedEventDesc(draft);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_when' && (
          <HostEventWhenScreen
            key={`when_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            initialData={createdEventWhen}
            eventName={createdEventName}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={(whenData) => {
              setCreatedEventWhen(whenData);
              navigateTo('host_event_where');
            }}
          />
        )}

        {currentScreen === 'host_event_calendar' && (
          <HostDatePickerSheet
            isStandaloneScreen={true}
            initialIsoDate={createdEventWhen.date}
            initialDate={extractDateParts(createdEventWhen.date || '').day}
            initialHour={createdEventWhen.time ? createdEventWhen.time.split(':')[0] : '06'}
            initialMinute={createdEventWhen.time && createdEventWhen.time.includes(':') ? createdEventWhen.time.split(':')[1] : '00'}
            initialAmpm={createdEventWhen.ampm || 'AM'}
            onClose={goBack}
            onDone={(date, time, ampm, monthYearStr, isoDate) => {
              setCreatedEventWhen((prev) => ({
                ...prev,
                date: isoDate || (monthYearStr ? `${monthYearStr} ${date}` : prev.date),
                time,
                ampm,
              }));
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_where' && (
          <HostEventWhereScreen
            key={`where_${editingEventId || `new_${eventBuilderSessionKey}`}_${createdEventWhere.locationName || 'empty'}`}
            initialLocation={createdEventWhere.locationName}
            initialTips={createdEventWhere.tips}
            eventName={createdEventName}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onConfirm={(whereData) => {
              setCreatedEventWhere(whereData);
              navigateTo('host_event_cover');
            }}
            onOpenSearch={() => navigateTo('host_location_search')}
          />
        )}

        {currentScreen === 'host_location_search' && (
          <HostLocationSearchScreen
            initialQuery={createdEventWhere.locationName}
            cityHint={user?.location?.city || ''}
            biasCoordinates={user?.location?.coordinates}
            onBack={goBack}
            onSelectLocation={(selectedLoc, coords, resolvedCity) => {
              setCreatedEventWhere((prev) => ({
                ...prev,
                locationName: selectedLoc,
              }));
              if (resolvedCity) {
                const lower = resolvedCity.toLowerCase();
                setCreatedEventCity(
                  lower.includes('visakhapatnam') || lower.includes('vizag') ? 'Vizag' : resolvedCity
                );
              } else {
                setCreatedEventCity('');
              }
              if (coords) {
                setCreatedEventCoordinates(coords);
              }
              goBack();
            }}
            onDropPin={() => {
              setCreatedEventWhere((prev) => ({
                ...prev,
                locationName: prev.locationName ? `${prev.locationName} (Exact Pin)` : 'Custom Map Pin Location',
              }));
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_cover' && (
          <HostEventCoverScreen
            key={`cover_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            eventName={createdEventName}
            dateTime={(() => {
              const { day, month } = extractDateParts(createdEventWhen.date || '18');
              const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
              return `${monthNames[month]} ${day} · ${createdEventWhen.time} ${createdEventWhen.ampm}`;
            })()}
            initialTheme={createdEventCover}
            initialCoverUri={createdEventCoverUri}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onOpenPastPhotos={(theme, customUri) => {
              setCreatedEventCover(theme);
              if (customUri !== undefined) setCreatedEventCoverUri(customUri);
              navigateTo('host_event_past_photos');
            }}
            onNext={(theme, customUri) => {
              setCreatedEventCover(theme);
              if (customUri !== undefined) setCreatedEventCoverUri(customUri);
              navigateTo('host_event_price');
            }}
            onQuickPublish={(theme, customUri) => {
              setCreatedEventCover(theme);
              if (customUri !== undefined) setCreatedEventCoverUri(customUri);
              handlePublishCurrentEvent({ theme, coverUri: customUri, priceType: 'FREE', price: 0 });
            }}
          />
        )}

        {currentScreen === 'host_photo_sheet' && (
          <HostPhotoSheet
            userName={hostName}
            isStandaloneScreen={true}
            fadedHeaderTitle={hostSelectedGoal === 'crew' ? 'A CREW' : 'ONE EVENT'}
            onBack={goBack}
            onClose={() => {
              if (hostSelectedGoal === 'crew') {
                navigateTo('host_crew_intro');
              } else {
                startNewEventFlow();
              }
            }}
            onPhotoSelected={async (uri) => {
              setHostPhotoUri(uri);
              if (updateProfile) {
                await updateProfile({ avatarUrl: uri });
              }
              await hostStorage.saveHostProfile(hostPhone, { photoUri: uri });
              if (hostSelectedGoal === 'crew') {
                navigateTo('host_crew_intro');
              } else {
                startNewEventFlow();
              }
            }}
          />
        )}

        {currentScreen === 'host_event_past_photos' && (
          <HostEventPastPhotosScreen
            key={`photos_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            initialPhotos={createdEventPastPhotos}
            eventName={createdEventName}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={(photos) => {
              setCreatedEventPastPhotos(photos);
              navigateTo('host_event_price');
            }}
            onSkip={() => {
              setCreatedEventPastPhotos([]);
              navigateTo('host_event_price');
            }}
          />
        )}

        {currentScreen === 'host_event_price' && (
          <HostEventPriceScreen
            key={`price_${editingEventId || `new_${eventBuilderSessionKey}`}`}
            initialPriceType={createdEventPrice.priceType}
            initialPrice={createdEventPrice.price}
            initialOriginalPrice={createdEventPrice.originalPrice}
            initialDiscountEnabled={createdEventPrice.discountEnabled}
            initialDiscountType={createdEventPrice.discountType}
            initialDiscountValue={createdEventPrice.discountValue}
            initialBulkDiscounts={createdEventPrice.bulkDiscounts}
            initialCapacity={createdEventPrice.capacity}
            initialGateway={createdEventPrice.gateway}
            initialFeePayer={createdEventPrice.feePayer}
            eventName={createdEventName}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={(priceData) => {
              setCreatedEventPrice(priceData);
              navigateTo('host_event_details');
            }}
            onQuickPublish={(priceData) => {
              setCreatedEventPrice(priceData);
              handlePublishCurrentEvent(priceData);
            }}
            onSetupPayments={() => {
              if (hostPaymentStatus === 'checking') navigateTo('host_payments_checking');
              else if (hostPaymentStatus === 'mismatch') navigateTo('host_payments_mismatch');
              else if (hostPaymentStatus === 'verified') navigateTo('host_payments_checking');
              else navigateTo('host_setup_payments');
            }}
            paymentStatus={hostPaymentStatus}
          />
        )}

        {currentScreen === 'host_setup_payments' && (
          <HostSetupPaymentsScreen
            initialHolderName={hostBankDetails?.accountHolderName || hostName || user?.name || ''}
            initialPan={hostBankDetails?.pan || ''}
            initialAccountNumber={hostBankDetails?.accountNumber || ''}
            initialIfsc={hostBankDetails?.ifsc || ''}
            initialBankName={hostBankDetails?.bankName || ''}
            onClose={() => exitEventBuilderToHome(false)}
            onDoLater={() => exitEventBuilderToHome(false)}
            onContinueRazorpay={async (formData) => {
              const details: HostBankDetails = {
                pan: formData?.pan || '',
                accountNumber: formData?.accountNumber || '',
                ifsc: formData?.ifsc || '',
                accountHolderName: formData?.accountHolderName || hostName || '',
                bankName: formData?.bankName || '',
              };
              setHostBankDetails(details);

              if (formData?.simulateMismatch) {
                setHostPaymentStatus('mismatch');
                setHasSetupPayments(false);
                await hostStorage.saveHostProfile(hostPhone, {
                  hasSetupPayments: false,
                  paymentStatus: 'mismatch',
                  bankDetails: details,
                  isHostOnboarded: true,
                });
                navigateTo('host_payments_mismatch');
                return;
              }

              try {
                await ApiClient.request('/api/v1/payments/host-onboarding', {
                  method: 'POST',
                  body: JSON.stringify({
                    hostPhone,
                    ...details,
                    ...(formData?.address ? { address: formData.address } : {}),
                  }),
                });
              } catch (e: any) {
                console.log('[PAYMENT_ONBOARDING] Notice:', e);
                Alert.alert(
                  'Could not save payout details',
                  e?.message || 'Please check your connection and try again.'
                );
                return;
              }

              setHostPaymentStatus('checking');
              await hostStorage.saveHostProfile(hostPhone, {
                hasSetupPayments: true,
                paymentStatus: 'checking',
                bankDetails: details,
                isHostOnboarded: true,
              });
              navigateTo('host_payments_checking');
            }}
          />
        )}

        {currentScreen === 'host_payments_checking' && (
          <HostPaymentsCheckingScreen
            isVerified={hostPaymentStatus === 'verified'}
            bankDetails={hostBankDetails || undefined}
            onClose={() => exitEventBuilderToHome(false)}
            onGoHome={() => exitEventBuilderToHome(false)}
            onVerifyNow={async () => {
              setHostPaymentStatus('verified');
              setHasSetupPayments(true);
              try {
                await ApiClient.request('/api/v1/payments/host-status-toggle', {
                  method: 'POST',
                  body: JSON.stringify({ hostPhone, status: 'verified' }),
                });
              } catch (e) {
                console.log('[PAYMENT_TOGGLE] Notice:', e);
              }
              await hostStorage.saveHostProfile(hostPhone, {
                hasSetupPayments: true,
                paymentStatus: 'verified',
                isHostOnboarded: true,
              });
            }}
            onSimulateMismatch={async () => {
              setHostPaymentStatus('mismatch');
              setHasSetupPayments(false);
              await hostStorage.saveHostProfile(hostPhone, {
                hasSetupPayments: false,
                paymentStatus: 'mismatch',
                isHostOnboarded: true,
              });
              navigateTo('host_payments_mismatch');
            }}
            onGetHelp={() => navigateTo('host_payments_mismatch')}
          />
        )}

        {currentScreen === 'host_payments_mismatch' && (
          <HostPaymentsMismatchScreen
            panName={hostName || user?.name || ''}
            bankName={hostBankDetails?.accountHolderName || ''}
            onClose={() => exitEventBuilderToHome(false)}
            onFix={() => {
              navigateTo('host_setup_payments');
            }}
          />
        )}

        {currentScreen === 'host_payouts' && (() => {
          const hostEvts = events.filter(
            (e) =>
              (activeHostEvent && e.id === activeHostEvent.id) ||
              (hostCrewName && e.communityName?.toLowerCase() === hostCrewName.toLowerCase()) ||
              (hostName && e.hostName?.toLowerCase() === hostName.toLowerCase()) ||
              hostedCrews.some((c) => c.id === e.communityId || c.name?.toLowerCase() === e.communityName?.toLowerCase())
          );
          const gross = hostEvts.reduce((acc, e) => acc + (e.attendeeCount || 0) * (e.eventPrice || 0), 0);
          const fee = Math.round(gross * 0.08);
          const net = Math.max(0, gross - fee);
          return (
            <HostPayoutsScreen
              onBack={() => goBack()}
              nextPayoutAmount={net}
              ticketsSoldGross={gross}
              platformFee={fee}
              netEarnings={net}
              bankName={hostBankDetails?.bankName || ''}
              accountLast4={
                hostBankDetails?.accountNumber && hostBankDetails.accountNumber.length >= 4
                  ? hostBankDetails.accountNumber.slice(-4)
                  : ''
              }
            />
          );
        })()}

        {currentScreen === 'host_event_details' && (
          <HostEventDetailsScreen
            eventName={createdEventName}
            onBack={goBack}
            onExitBuilder={() => exitEventBuilderToHome(false)}
            onDeleteDraft={() => exitEventBuilderToHome(true)}
            onNext={() => navigateTo('host_event_preview')}
            onDirectPublish={() => handlePublishCurrentEvent()}
            hasWaiver={Boolean(createdEventWaiver)}
            hasPaceGroups={createdEventPaceGroups.length > 0}
            paceGroupCount={createdEventPaceGroups.length}
            paceSubtitle={
              createdEventPaceGroups.length > 0
                ? createdEventPaceGroups.map((g) => String(g.name || '').trim()).filter(Boolean).join(', ')
                : undefined
            }
            hasSchedule={createdEventSchedule.length > 0}
            scheduleCount={createdEventSchedule.length}
            scheduleSubtitle={
              createdEventSchedule.length > 0
                ? `${createdEventSchedule[0]?.time || ''} ${createdEventSchedule[0]?.title || ''}`.trim()
                : undefined
            }
            hasRefunds={createdEventRefundsCustomized}
            refundSummary={
              createdEventRefundsCustomized
                ? createdEventRefundRule === 'full_3_days'
                  ? 'Full refund till 3 days before'
                  : createdEventRefundRule === 'no_refunds'
                    ? 'No refunds'
                    : createdEventRefundRule === 'full_1_day'
                      ? 'Full refund till the day before'
                      : createdEventRefundRule.trim() || 'Custom policy'
                : 'Choose refund policy'
            }
            hasQuestions={createdEventQuestions.length > 0}
            questionsCount={createdEventQuestions.length}
            questionsSubtitle={
              createdEventQuestions.length > 0
                ? createdEventQuestions.map((q) => (q.title || q.question || '').trim()).filter(Boolean).join(', ')
                : undefined
            }
            hasCoHost={Boolean(createdEventCoHost)}
            coHostSummary={createdEventCoHost?.phone || undefined}
            hasSponsors={createdEventSponsors.length > 0}
            sponsorsCount={createdEventSponsors.length}
            sponsorsSubtitle={
              createdEventSponsors.length > 0
                ? createdEventSponsors.map((s) => (s.name || '').trim()).filter(Boolean).join(', ')
                : undefined
            }
            onOpenWaiver={() => navigateTo('host_event_waiver')}
            onOpenPaceGroups={() => navigateTo('host_event_pace_groups')}
            onOpenSchedule={() => navigateTo('host_event_schedule')}
            onOpenRefunds={() => navigateTo('host_event_refunds')}
            onOpenQuestions={() => navigateTo('host_event_questions')}
            onOpenCoHost={() => navigateTo('host_event_co_host')}
            onOpenSponsors={() => navigateTo('host_event_sponsors')}
          />
        )}

        {currentScreen === 'host_event_waiver' && (
          <HostEventWaiverScreen
            initialMode={createdEventWaiver?.isCustom ? 'upload_own' : 'use_ours'}
            initialEmergencyContact={createdEventWaiver?.requiresEmergencyContact ?? true}
            initialUnder18Parent={createdEventWaiver?.under18Parent ?? true}
            initialCustomText={createdEventWaiver?.isCustom ? createdEventWaiver.content : undefined}
            onBack={goBack}
            onSave={(settings) => {
              setCreatedEventWaiver({
                id: createdEventWaiver?.id || `wv_${Date.now()}`,
                title: `${createdEventName.replace(/\n/g, ' ')} Safety Waiver`,
                content: settings.mode === 'upload_own' && settings.customText
                  ? settings.customText
                  : "I'm joining at my own risk. I'm fit enough for this activity and I'll tell the host about any health issue before we start. I'll follow the host's safety instructions.",
                version: '1.0',
                required: true,
                isCustom: settings.mode === 'upload_own',
                requiresEmergencyContact: settings.emergencyContact,
                under18Parent: settings.under18Parent,
              });
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_pace_groups' && (
          <HostEventPaceGroupsScreen
            initialGroups={createdEventPaceGroups.length > 0
              ? createdEventPaceGroups.map((g, i) => {
                const rawName = String(g.name || '');
                const openParen = rawName.lastIndexOf('(');
                const closeParen = rawName.endsWith(')');
                const parsedName = openParen > 0 && closeParen ? rawName.slice(0, openParen).trim() : rawName;
                const parsedPace = openParen > 0 && closeParen ? rawName.slice(openParen + 1, -1).trim() : 'Open pace';
                return {
                  id: g.id || `lvl_${i}`,
                  name: parsedName,
                  paceRange: parsedPace,
                  leader: String(g.description || '').replace(/^Leader:\s*/i, '').trim(),
                  color: i === 0 ? '#5AE082' : i === 1 ? '#F2B84B' : '#FF725E',
                };
              })
              : undefined}
            onBack={goBack}
            onSave={(groups) => {
              setCreatedEventPaceGroups(
                groups.map((g, i) => ({
                  id: g.id || `lvl_${i}`,
                  name: `${g.name} (${g.paceRange})`,
                  description: g.leader.trim() ? `Leader: ${g.leader.trim()}` : '',
                }))
              );
              goBack();
            }}
            onRemove={() => {
              setCreatedEventPaceGroups([]);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_schedule' && (
          <HostEventScheduleScreen
            initialSchedule={createdEventSchedule}
            eventStartTime={`${createdEventWhen.time} ${createdEventWhen.ampm}`}
            eventDuration={createdEventWhen.duration}
            onBack={goBack}
            onSave={(schedule) => {
              setCreatedEventSchedule(schedule);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_refunds' && (
          <HostEventRefundsScreen
            initialRule={createdEventRefundRule}
            eventDate={createdEventWhen.date}
            eventTime={`${createdEventWhen.time} ${createdEventWhen.ampm}`}
            onBack={goBack}
            onSave={(rule) => {
              setCreatedEventRefundRule(rule);
              setCreatedEventRefundsCustomized(true);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_questions' && (
          <HostEventQuestionsScreen
            initialQuestions={createdEventQuestions.map((q, i) => ({
              id: q.id || `q_${i}`,
              title: q.title || q.question || '',
              type:
                q.type === 'choice' || q.type === 'pick_one'
                  ? 'pick_one'
                  : q.type === 'boolean' || q.type === 'yes_no'
                    ? 'yes_no'
                    : q.type === 'phone' || q.type === 'phone_number'
                      ? 'phone_number'
                      : 'short_answer',
              required: Boolean(q.required),
              options: q.options,
            }))}
            onBack={goBack}
            onSave={(questions) => {
              setCreatedEventQuestions(questions);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_co_host' && (() => {
          const prevScreen = history[history.length - 1];
          const isFromManage = prevScreen === 'host_event_manage' && Boolean(activeHostEvent?.id);
          const existingManageCoHost = isFromManage ? activeHostEvent?.coHosts?.[0] : null;
          const activeCoHostPhone = isFromManage
            ? existingManageCoHost?.phone || ''
            : createdEventCoHost?.phone || '';
          const activeCoHostPerms = isFromManage
            ? {
              checkIn: existingManageCoHost?.canCheckIn ?? true,
              sendBroadcasts:
                existingManageCoHost?.canSendBroadcasts ??
                Boolean(existingManageCoHost?.canManageAttendees),
              editEvent:
                existingManageCoHost?.canEditEvent ??
                Boolean(existingManageCoHost?.canManageAttendees),
            }
            : createdEventCoHost?.permissions;

          return (
            <HostEventCoHostScreen
              initialPhone={activeCoHostPhone}
              initialPermissions={activeCoHostPerms}
              hostPhone={hostPhone || user?.phone || ''}
              onBack={goBack}
              onSendInvite={async (phone, permissions) => {
                if (isFromManage && activeHostEvent) {
                  try {
                    const updatedCoHosts = [
                      {
                        id: `cohost_${phone.replace(/\D/g, '').slice(-10) || Date.now()}`,
                        name: 'Co-Host',
                        role: 'Co-Host',
                        phone,
                        canCheckIn: Boolean(permissions.checkIn),
                        canSendBroadcasts: Boolean(permissions.sendBroadcasts),
                        canEditEvent: Boolean(permissions.editEvent),
                        canManageAttendees: Boolean(permissions.editEvent || permissions.sendBroadcasts),
                      },
                    ];
                    const updatedEvt = await eventService.updateEvent(activeHostEvent.id, {
                      coHosts: updatedCoHosts,
                    });
                    setActiveHostEvent(updatedEvt);
                    await refreshEvents();
                    Alert.alert('Co-host saved', `${phone} now has co-host access for this event.`);
                    goBack();
                  } catch (err: any) {
                    Alert.alert('Update failed', err?.message || 'Could not add co-host.');
                  }
                } else {
                  setCreatedEventCoHost({ phone, permissions });
                  goBack();
                }
              }}
              onRemove={async () => {
                if (isFromManage && activeHostEvent) {
                  try {
                    const updatedEvt = await eventService.updateEvent(activeHostEvent.id, {
                      coHosts: [],
                    });
                    setActiveHostEvent(updatedEvt);
                    await refreshEvents();
                    goBack();
                  } catch (err: any) {
                    Alert.alert('Update failed', err?.message || 'Could not remove co-host.');
                  }
                } else {
                  setCreatedEventCoHost(null);
                  goBack();
                }
              }}
            />
          );
        })()}

        {currentScreen === 'host_event_manage' && (() => {
          const matchingTickets = hostEventTickets.filter(
            (t) => activeHostEvent && t.eventId === activeHostEvent.id && (t.status as string) !== 'cancelled'
          );
          const paceCounts = {
            easy: matchingTickets.filter((t) => (t.selectedLevel || '').toLowerCase().includes('easy')).length,
            medium: matchingTickets.filter((t) => (t.selectedLevel || '').toLowerCase().includes('med')).length,
            fast: matchingTickets.filter((t) => (t.selectedLevel || '').toLowerCase().includes('fast')).length,
          };
          return (
            <HostEventManageScreen
              eventName={activeHostEvent?.title.toUpperCase() || createdEventName.replace(/\n/g, ' ') || ''}
              dateTimeStr={activeHostEvent ? `${activeHostEvent.dateDisplay || activeHostEvent.date} · ${activeHostEvent.time}` : `${createdEventWhen.time} ${createdEventWhen.ampm}`}
              eventDate={activeHostEvent?.date}
              eventTime={activeHostEvent?.time}
              bookedCount={activeHostEvent?.attendeeCount || matchingTickets.length || 0}
              capacity={activeHostEvent?.capacity || createdEventPrice.capacity || 0}
              eventPrice={activeHostEvent?.eventPrice ?? createdEventPrice.price ?? 0}
              earnedAmount={activeHostEvent ? ((activeHostEvent.eventPrice || 0) * (activeHostEvent.attendeeCount || matchingTickets.length || 0)) : 0}
              waiversCount={matchingTickets.filter(t => t.waiverSigned).length}
              paceCounts={paceCounts}
              coverImage={activeHostEvent?.coverImage}
              status={activeHostEvent?.status}
              onBack={() => {
                const prev = historyRef.current[historyRef.current.length - 1];
                const builderScreens: ScreenId[] = [
                  'host_event_live',
                  'host_event_preview',
                  'host_event_details',
                  'host_event_price',
                  'host_event_cover',
                  'host_event_where',
                  'host_event_when',
                  'host_event_desc',
                  'host_event_name',
                  'host_event_kind',
                ];
                if (!prev || builderScreens.includes(prev)) {
                  setHistory([]);
                  historyRef.current = [];
                  navigateTo('host_home', true);
                } else {
                  goBack();
                }
              }}
              onCheckIn={() => navigateTo('host_event_scan_ticket')}
              onGuestList={() => navigateTo('host_event_guest_list')}
              onShare={() => navigateTo('host_share_sheet')}
              onEditEvent={() => {
                if (activeHostEvent) {
                  startEditingEvent(activeHostEvent);
                } else {
                  navigateTo('host_event_name');
                }
              }}
              onBroadcast={() => navigateTo('host_new_broadcast')}
              onCoHost={() => navigateTo('host_event_co_host')}
              onWhatsAppGroup={async () => {
                const msg = activeHostEvent
                  ? `Join "${activeHostEvent.title}" on ${activeHostEvent.dateDisplay || activeHostEvent.date} at ${activeHostEvent.time} — let's coordinate in our WhatsApp group!`
                  : 'Join our Alt Crew Athletics event WhatsApp group!';
                const opened = await whatsappService.openCommunityGroup(
                  ALTCREW_OFFICIAL_WHATSAPP.COMMUNITY_INVITE,
                  msg
                );
                if (!opened) {
                  Alert.alert('WhatsApp Not Available', 'Could not open WhatsApp on this device.');
                }
              }}
              onFlashAlbum={() => navigateTo('host_flash_album')}
              onViewRecap={() => navigateTo('host_event_recap')}
              flashAlbumPendingRequests={flashAlbumRemovalRequests.length}
              onViewAsAttendee={async () => {
                setRole('attendee');
                setActiveTab('Discover');
                if (activeHostEvent?.locationCity) {
                  await setUserLocation({
                    city: activeHostEvent.locationCity,
                    address: activeHostEvent.meetingPoint || `${activeHostEvent.locationCity}, India`,
                    coordinates: {
                      latitude: activeHostEvent.coordinates?.latitude || 12.9716,
                      longitude: activeHostEvent.coordinates?.longitude || 77.5946,
                    },
                    isCurrentLocation: true,
                  });
                }
                setSelectedEvent(activeHostEvent || undefined);
                await refreshEvents();
                navigateTo('04_discover');
              }}
              onCancelEvent={async (reason) => {
                if (activeHostEvent) {
                  const targetId = activeHostEvent.id;
                  const updatedServer = await eventService.updateEventStatus(
                    targetId,
                    { status: 'cancelled' },
                    reason
                  );
                  await refreshEvents();
                  setActiveHostEvent((prev) =>
                    prev && prev.id === targetId
                      ? { ...prev, ...(updatedServer || {}), status: 'cancelled' }
                      : prev
                  );
                }
                setHistory([]);
                historyRef.current = [];
                navigateTo('host_home', true);
              }}
              onDeleteEvent={async () => {
                if (activeHostEvent) {
                  const targetId = activeHostEvent.id;
                  await eventService.deleteEvent(targetId);
                  setActiveHostEvent(null);
                  await refreshEvents();
                  if (hostPhone) {
                    await hostStorage.saveHostProfile(hostPhone, { activeEventId: null }).catch(() => { });
                  }
                }
                setHistory([]);
                historyRef.current = [];
                navigateTo('host_home', true);
              }}
            />
          );
        })()}

        {currentScreen === 'host_event_recap' && (() => {
          const matchingTickets = hostEventTickets.filter(
            (t) => activeHostEvent && t.eventId === activeHostEvent.id && (t.status as string) !== 'cancelled'
          );
          const checkedIn = matchingTickets.filter(t => t.status === 'checked_in').length;
          const cap = activeHostEvent?.capacity || 0;
          const earned = activeHostEvent ? (activeHostEvent.eventPrice || 0) * (activeHostEvent.attendeeCount || matchingTickets.length) : 0;
          return (
            <HostEventRecapScreen
              eventHeaderLabel={
                activeHostEvent
                  ? [activeHostEvent.title, activeHostEvent.dateDisplay || activeHostEvent.date].filter(Boolean).join(', ')
                  : 'Event recap'
              }
              checkedInCount={checkedIn}
              bookedCount={activeHostEvent?.attendeeCount || matchingTickets.length || 0}
              capacity={cap}
              earnedAmount={earned}
              onBack={goBack}
              onFlashAlbum={() => navigateTo('host_flash_album')}
              onRunAgain={() => navigateTo('host_event_when')}
            />
          );
        })()}

        {currentScreen === 'host_flash_album' && (
          <HostFlashAlbumScreen
            eventId={activeHostEvent?.id}
            eventName={activeHostEvent?.title.toUpperCase() || createdEventName.replace(/\n/g, ' ') || ''}
            checkedInCount={
              hostEventTickets
                .filter((t) => activeHostEvent && t.eventId === activeHostEvent.id && t.status === 'checked_in')
                .length
            }
            removalRequests={flashAlbumRemovalRequests}
            onRemovalRequestsChange={setFlashAlbumRemovalRequests}
            onBack={goBack}
            onOpenRemovalRequests={() => navigateTo('host_flash_album_removals')}
          />
        )}

        {currentScreen === 'host_flash_album_removals' && (
          <HostFlashAlbumRemovalRequestsScreen
            requests={flashAlbumRemovalRequests}
            onBack={goBack}
            onRemovePhoto={async (request) => {
              if (activeHostEvent?.id) {
                await albumService.resolveRemovalRequest(activeHostEvent.id, request.id, 'remove').catch(async () => {
                  await albumService.deletePhoto(request.photoId, activeHostEvent.id).catch(() => { });
                });
              }
              setFlashAlbumRemovalRequests(prev => prev.filter(r => r.id !== request.id));
            }}
            onKeepPhoto={async (request) => {
              if (activeHostEvent?.id) {
                await albumService.resolveRemovalRequest(activeHostEvent.id, request.id, 'keep').catch(() => { });
              }
              setFlashAlbumRemovalRequests(prev => prev.filter(r => r.id !== request.id));
            }}
          />
        )}

        {currentScreen === 'host_event_scan_ticket' && (() => {
          const matchingTickets = hostEventTickets.filter(
            (t) => activeHostEvent && t.eventId === activeHostEvent.id && (t.status as string) !== 'cancelled'
          );
          return (
            <HostEventScanTicketScreen
              totalAttendees={activeHostEvent?.attendeeCount || matchingTickets.length}
              checkedInAttendees={matchingTickets.filter(t => t.status === 'checked_in').length}
              eventId={activeHostEvent?.id || 'evt_live'}
              eventName={activeHostEvent?.title.toUpperCase() || createdEventName.replace(/\n/g, ' ') || 'COMMUNITY ATHLETIC RUN'}
              tickets={matchingTickets}
              lastCheckedInName=""
              lastCheckedInMeta=""
              onBack={goBack}
              onDone={goBack}
              onTicketScanned={async () => {
                if (activeHostEvent?.id) {
                  const fresh = await ticketService.getEventTickets(activeHostEvent.id);
                  setHostEventTickets(fresh);
                }
                await refreshTickets();
              }}
              onManualCode={async (code) => {
                try {
                  const res = await checkinService.performCheckIn(
                    code,
                    activeHostEvent?.id || 'evt_live',
                    user?.id || 'usr_host',
                    hostName,
                    isOnline,
                    'organiser'
                  );
                  if (activeHostEvent?.id) {
                    const fresh = await ticketService.getEventTickets(activeHostEvent.id);
                    setHostEventTickets(fresh);
                  }
                  await refreshTickets();
                  return res;
                } catch (e: any) {
                  console.log('[CHECKIN] Manual code checkin notice:', e);
                  return {
                    success: false,
                    message: e?.message || 'Unable to verify ticket at gate.',
                    ticketId: code,
                    isOffline: !isOnline,
                    timestamp: new Date().toISOString(),
                  };
                }
              }}
            />
          );
        })()}

        {currentScreen === 'host_event_guest_list' && (() => {
          const matchingTickets = hostEventTickets.filter(
            (t) => activeHostEvent && t.eventId === activeHostEvent.id && (t.status as string) !== 'cancelled'
          );
          return (
            <HostEventGuestListScreen
              eventName={activeHostEvent?.title.toUpperCase() || createdEventName.replace(/\n/g, ' ') || 'EVENT GUEST LIST'}
              totalCapacity={activeHostEvent?.capacity || createdEventPrice.capacity || 50}
              initialAttendees={matchingTickets.map(t => ({
                id: t.id,
                name: t.userName || 'Athlete',
                initial: t.userName ? t.userName[0].toUpperCase() : 'A',
                avatarColor: '#FF9BB2',
                paidAmount: t.price || 0,
                waiverSigned: Boolean(t.waiverSigned),
                paceGroup: t.selectedLevel || 'Open pace',
                checkedIn: t.status === 'checked_in',
                phone: t.userPhone,
                ticketTypeName: t.ticketTypeName,
                seats: t.seats,
                purchaseDate: t.purchaseDate,
                checkedInAt: t.checkedInAt,
                waiverSignedAt: t.waiverSignedAt,
                questionnaireAnswers: t.questionnaireAnswers,
                guestSeats: t.guestSeats,
              }))}
              onBack={goBack}
              onShareEvent={() => navigateTo('host_share_sheet')}
              onOpenCheckInScanner={() => navigateTo('host_event_scan_ticket')}
              onToggleCheckIn={async (attendeeId, willBeCheckedIn) => {
                if (!willBeCheckedIn) {
                  return false;
                }
                try {
                  const res = await checkinService.performCheckIn(
                    attendeeId,
                    activeHostEvent?.id || 'evt_live',
                    user?.id || 'usr_host',
                    hostName,
                    isOnline,
                    'organiser'
                  );
                  if (!res?.success) {
                    Alert.alert('Check-in Blocked', res?.message || 'Could not check in attendee.');
                    return false;
                  }
                  if (activeHostEvent?.id) {
                    const fresh = await ticketService.getEventTickets(activeHostEvent.id);
                    setHostEventTickets(fresh);
                  }
                  await refreshTickets();
                  return true;
                } catch (e: any) {
                  console.log('[CHECKIN] Guest list toggle notice:', e);
                  Alert.alert('Check-in Error', e?.message || 'Unable to check in attendee.');
                  return false;
                }
              }}
            />
          );
        })()}

        {currentScreen === 'host_event_sponsors' && (
          <HostEventSponsorsScreen
            initialSponsors={createdEventSponsors}
            onBack={goBack}
            onSave={(sponsors) => {
              setCreatedEventSponsors(sponsors);
              goBack();
            }}
          />
        )}

        {currentScreen === 'host_event_preview' && (
          <HostEventPreviewScreen
            eventName={createdEventName}
            crewName={hostCrewName}
            activityKind={createdEventKind}
            duration={createdEventWhen.duration}
            dateStr={(() => {
              const { day, month } = extractDateParts(createdEventWhen.date || '18');
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
              return `${monthNames[month]} ${day}, ${createdEventWhen.time} ${createdEventWhen.ampm}`;
            })()}
            locationStr={createdEventWhere.locationName}
            price={createdEventPrice.priceType === 'FREE' ? 0 : createdEventPrice.price}
            capacity={createdEventPrice.capacity}
            coverTheme={createdEventCover}
            coverUri={createdEventCoverUri}
            hasPaceGroups={createdEventPaceGroups.length > 0}
            hasWaiver={Boolean(createdEventWaiver)}
            refundLabel={
              createdEventRefundRule === 'full_3_days'
                ? '3-day refund'
                : createdEventRefundRule === 'no_refunds'
                  ? 'No refunds'
                  : '24h refund'
            }
            onBack={goBack}
            onEdit={() => navigateTo('host_event_name')}
            onFixCover={() => navigateTo('host_event_cover')}
            onFixLocation={() => navigateTo('host_event_where')}
            onPublish={() => handlePublishCurrentEvent()}
          />
        )}

        {currentScreen === 'host_event_live' && (
          <HostEventLiveScreen
            eventName={activeHostEvent?.title || createdEventName}
            coverTheme={
              (activeHostEvent?.coverImage?.startsWith('theme:')
                ? activeHostEvent.coverImage.slice(6)
                : activeHostEvent?.coverPageSettings?.coverTheme || createdEventCover) as any
            }
            coverUri={resolveMediaUrl(activeHostEvent?.coverImage) || createdEventCoverUri}
            dateTime={activeHostEvent ? `${activeHostEvent.dateDisplay || activeHostEvent.date} · ${activeHostEvent.time}` : (() => {
              const { day, month } = extractDateParts(createdEventWhen.date || '18');
              const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
              return `${monthNames[month]} ${day} · ${createdEventWhen.time} ${createdEventWhen.ampm}`;
            })()}
            nextStepLabel={!hasPublishedMembership ? "NEXT: SET UP MEMBERSHIP →" : (!hasSetupPayments ? "NEXT: SET UP PAYMENTS →" : "GO TO HOST DASHBOARD →")}
            onNextStep={() => {
              setHistory([]);
              historyRef.current = [];
              if (!hasPublishedMembership) {
                navigateTo('host_membership_name', true);
              } else if (!hasSetupPayments) {
                navigateTo('host_setup_payments', true);
              } else {
                exitEventBuilderToHome(false);
              }
            }}
            onClose={() => {
              setHistory([]);
              historyRef.current = [];
              if (!hasPublishedMembership) {
                navigateTo('host_membership_name', true);
              } else if (!hasSetupPayments) {
                navigateTo('host_setup_payments', true);
              } else {
                exitEventBuilderToHome(false);
              }
            }}
            onManageEvent={() => {
              setHistory(['host_home']);
              historyRef.current = ['host_home'];
              navigateTo('host_event_manage', true);
            }}
            onShare={() => navigateTo('host_share_sheet')}
            onViewAsAttendee={async () => {
              setRole('attendee');
              setActiveTab('Discover');
              if (activeHostEvent?.locationCity) {
                await setUserLocation({
                  city: activeHostEvent.locationCity,
                  address: activeHostEvent.meetingPoint || `${activeHostEvent.locationCity}, India`,
                  coordinates: {
                    latitude: activeHostEvent.coordinates?.latitude || 12.9716,
                    longitude: activeHostEvent.coordinates?.longitude || 77.5946,
                  },
                  isCurrentLocation: true,
                });
              }
              setSelectedEvent(activeHostEvent || undefined);
              await refreshEvents();
              navigateTo('04_discover');
            }}
          />
        )}

        {currentScreen === 'host_share_sheet' && (
          <HostShareScreen
            title={hostCrewName ? hostCrewName.toUpperCase() : (hostedCrews[0]?.name ? hostedCrews[0].name.toUpperCase() : 'YOUR CREW')}
            subtitle="People can scan this at your events to join the crew."
            url={`altcrew.in/${hostCrewSlug || hostedCrews[0]?.handle || ''}`}
            onClose={goBack}
          />
        )}


        {__DEV__ && currentScreen === 'dev_gallery' && (
          <DevGalleryScreen
            onClose={goBack}
          />
        )}
      </Animated.View>

      {/* FLOATING BOTTOM TAB BAR: Discover, Tickets, Crews, You */}
      {showTabBar && (
        <View
          style={[
            styles.floatingTabBarContainer,
            {
              bottom: Math.max(insets.bottom, 10) + 6,
              maxWidth: isTablet ? Math.min(contentMaxWidth, 560) : '100%',
              alignSelf: 'center',
            },
          ]}
        >
          <View style={styles.tabBarPill}>
            {/* 1. Discover */}
            {(() => {
              const isActive = activeTab === 'Discover' && !['13_saved', '14_crews', '18_community', 'profile', '70_you_tab'].includes(currentScreen);
              return (
                <TouchableOpacity
                  onPress={() => handleTabPress('Discover')}
                  style={[styles.tabCapsule, isActive && styles.tabCapsuleActive]}
                  activeOpacity={0.82}
                >
                  <Ionicons
                    name={isActive ? 'compass' : 'compass-outline'}
                    size={18}
                    color={isActive ? '#090A0D' : '#8E929B'}
                  />
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    Discover
                  </Text>
                </TouchableOpacity>
              );
            })()}

            {/* 2. Tickets */}
            {(() => {
              const isActive = activeTab === 'Tickets';
              return (
                <TouchableOpacity
                  onPress={() => handleTabPress('Tickets')}
                  style={[styles.tabCapsule, isActive && styles.tabCapsuleActive]}
                  activeOpacity={0.82}
                >
                  <Ionicons
                    name="ticket-outline"
                    size={18}
                    color={isActive ? '#090A0D' : '#8E929B'}
                  />
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    Tickets
                  </Text>
                </TouchableOpacity>
              );
            })()}

            {/* 3. Crews */}
            {(() => {
              const isActive =
                activeTab === 'Crews' ||
                ['14_crews', '15_crew_detail', '18_community'].includes(currentScreen);
              return (
                <TouchableOpacity
                  onPress={() => handleTabPress('Crews')}
                  style={[styles.tabCapsule, isActive && styles.tabCapsuleActive]}
                  activeOpacity={0.82}
                >
                  <Ionicons
                    name="people-outline"
                    size={18}
                    color={isActive ? '#090A0D' : '#8E929B'}
                  />
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    Crews
                  </Text>
                </TouchableOpacity>
              );
            })()}

            {/* 4. You */}
            {(() => {
              const isActive =
                activeTab === 'Profile' ||
                ['profile', '70_you_tab', '13_saved'].includes(currentScreen);
              return (
                <TouchableOpacity
                  onPress={() => handleTabPress('Profile')}
                  style={[styles.tabCapsule, isActive && styles.tabCapsuleActive]}
                  activeOpacity={0.82}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={isActive ? '#090A0D' : '#8E929B'}
                  />
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    You
                  </Text>
                </TouchableOpacity>
              );
            })()}
          </View>
        </View>
      )}

      {/* Modals */}

      {/* How AltCrew Works Modal */}
      <HowAltCrewWorksModal
        visible={showHowItWorks}
        onClose={() => setShowHowItWorks(false)}
        onNavigateToScreen={(screenId) => {
          if (screenId === '04_discover') setActiveTab('Discover');
          if (screenId === 'host_welcome') {
            handleSwitchToHostMode();
          } else {
            navigateTo(screenId as ScreenId);
          }
        }}
      />

      <AltCrewLoadingOverlay
        visible={milestoneOverlay.visible}
        mode={milestoneOverlay.mode}
        title={milestoneOverlay.title}
        subtitle={milestoneOverlay.subtitle}
      />

      <InAppNotificationBanner
        onOpen={(notif) => {
          const evtId = notif.metadata?.eventId;
          if (evtId) {
            const found = events.find((e) => e.id === evtId);
            if (found) {
              if (notif.actionScreen?.startsWith('host_')) {
                setActiveHostEvent(found);
              } else {
                setSelectedEvent(found);
              }
            }
          }
          if (notif.actionScreen) {
            navigateTo(notif.actionScreen as ScreenId);
          } else {
            navigateTo('notifications');
          }
        }}
      />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#08090C',
  },

  screenContainer: {
    flex: 1,
  },

  floatingTabBarContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 10,
    left: 16,
    right: 16,
    alignItems: 'center',
  },

  tabBarPill: {
    flexDirection: 'row',
    backgroundColor: '#111216',
    borderWidth: 1,
    borderColor: '#262830',
    borderRadius: borderRadius.full,
    padding: 5,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },

  tabCapsule: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: borderRadius.full,
    backgroundColor: 'transparent',
    gap: 2,
  },

  tabCapsuleActive: {
    backgroundColor: '#F2F2F2',
  },

  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E929B',
  },

  tabTextActive: {
    color: '#090A0D',
    fontWeight: '700',
  },

  jumperOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  jumperCard: {
    backgroundColor: '#FFF2DC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    maxHeight: '85%',
  },
  jumperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: '#D4C9B7',
  },
  jumperTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  jumperSubtitle: {
    fontSize: 11,
    color: '#71717A',
    fontWeight: '600',
    marginTop: 2,
  },
  jumperCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 4,
    gap: 12,
  },
  jumperRowActive: {
    backgroundColor: '#E9DFC9',
  },
  jumperPageBadge: {
    backgroundColor: '#08090C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 54,
    alignItems: 'center',
  },
  jumperPageText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },
  jumperLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08090C',
  },
  jumperLabelActive: {
    color: '#FF5500',
  },
  jumperGroup: {
    fontSize: 10,
    color: '#71717A',
    fontWeight: '600',
    marginTop: 1,
  },
});

const NAVIGATION_PAGES: {
  id: ScreenId;
  label: string;
  page: string;
  group: string;
  tab?: 'Discover' | 'Tickets' | 'Profile';
  role?: 'attendee' | 'organiser';
}[] = [
    { id: '01_welcome', label: 'Role Landing (User / Host)', page: 'Page 00', group: 'Auth & Onboarding', role: 'attendee' },
    { id: '01_user_welcome', label: 'Screen 01: Find Your Crew (User Welcome)', page: 'Page 01', group: 'Auth & Onboarding', role: 'attendee' },
    { id: '02_signin', label: 'OTP Sign-In Screen', page: 'Page 02', group: 'Auth & Onboarding', role: 'attendee' },
    { id: '03_pick_activities', label: 'Activity Interests Matrix', page: 'Page 03', group: 'Auth & Onboarding', role: 'attendee' },
    { id: '04_discover', label: 'Discover Feed & Cards', page: 'Page 04', group: 'Discovery & Events', tab: 'Discover', role: 'attendee' },
    { id: '05_search', label: 'Search & Distance Filter Chips', page: 'Page 05', group: 'Discovery & Events', role: 'attendee' },
    { id: '06_event_details', label: 'Event Details (Sunday Long Run)', page: 'Page 06', group: 'Discovery & Events', role: 'attendee' },
    { id: '07_event_chat', label: 'Event Community Chat', page: 'Page 07', group: 'Discovery & Events', role: 'attendee' },
    { id: '08_booking_who', label: 'Booking & Ticket Tier Stepper', page: 'Page 08', group: 'Booking & Tickets', role: 'attendee' },
    { id: '09_pacepals', label: 'PacePals Pace Selector', page: 'Page 09', group: 'Booking & Tickets', role: 'attendee' },
    { id: 'compulsory_waiver', label: 'Compulsory E-Signature Waiver', page: 'Page 09b', group: 'Booking & Tickets', role: 'attendee' },
    { id: '10_youre_in', label: "You're In! Confirmed Pass", page: 'Page 10', group: 'Booking & Tickets', role: 'attendee' },
    { id: '12_my_tickets', label: 'My Tickets (Upcoming & Past)', page: 'Page 11', group: 'Booking & Tickets', tab: 'Tickets', role: 'attendee' },
    { id: '13_checkin', label: 'Gate Check-in Pass (Host Scan Only)', page: 'Page 12', group: 'Check-in & Waivers', role: 'attendee' },
    { id: 'smart_waiver', label: 'Smart Waiver v3 Seal', page: 'Page 13', group: 'Check-in & Waivers', role: 'attendee' },
    { id: '14_flash_album', label: 'Flash Album (24-Hour Vault)', page: 'Page 14', group: 'Photos & Media', role: 'attendee' },
    { id: '15_photo_viewer', label: 'Full-bleed Photo Viewer', page: 'Page 15', group: 'Photos & Media', role: 'attendee' },
    { id: '16_shoe_locker', label: 'Shoe Locker & Odometers (via Profile)', page: 'Page 16', group: 'Athlete Profile', role: 'attendee' },
    { id: '17_add_pair', label: 'Add Shoe Pair to Locker', page: 'Page 17', group: 'Athlete Profile', role: 'attendee' },
    { id: 'profile', label: 'Athlete Profile / YOU Tab', page: 'Page 18', group: 'Athlete Profile', tab: 'Profile', role: 'attendee' },
    { id: '13_saved', label: 'Screen 13: Saved Events', page: 'Page 13', group: 'Discovery & Events', role: 'attendee' },
    { id: '14_crews', label: 'Screen 14: Crews Directory', page: 'Page 14', group: 'Discovery & Events', role: 'attendee' },
    { id: '15_crew_detail', label: 'Screen 15: Crew Detail', page: 'Page 15', group: 'Discovery & Events', role: 'attendee' },
    { id: '18_community', label: 'Community Hub', page: 'Page 18b', group: 'Athlete Profile', role: 'attendee' },
    { id: 'notifications', label: 'Notifications & Permissions', page: 'Page 19', group: 'Athlete Profile', role: 'attendee' },
    { id: '19_membership', label: 'Community Membership Pass', page: 'Page 19b', group: 'Athlete Profile', role: 'attendee' },
    { id: '20_account_deleted', label: 'Account Deleted Screen', page: 'Page 20', group: 'Athlete Profile', role: 'attendee' },
    { id: 'host_welcome', label: 'Host Mode 01: Welcome (Headliner)', page: 'Host 01', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_phone', label: 'Host Mode 02: Enter Phone Number', page: 'Host 02', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_code', label: 'Host Mode 03: Enter 6-Digit Code', page: 'Host 03', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_name', label: "Host Mode 04: What's Your Name?", page: 'Host 04', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_choice', label: 'Host Mode 05: What Do You Want to Host?', page: 'Host 05', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_crew_intro', label: 'Host Mode 06: Now, Set Up Your Crew', page: 'Host 06', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_crew_instagram', label: 'Host Mode 07: Is Your Crew On Instagram?', page: 'Host 07', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_crew_importing', label: 'Host Mode 08: Getting Your Details', page: 'Host 08', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_crew_name', label: "Host Mode 09: What's Your Crew Called?", page: 'Host 09', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_crew_activities', label: 'Host Mode 10: What Does The Crew Do?', page: 'Host 10', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_crew_check', label: 'Host Mode 11: Check Your Crew Page (Step 4/4)', page: 'Host 11', group: 'Headliner Crew Setup', role: 'organiser' },
    { id: 'host_home', label: 'Host Mode 12: Host Home Dashboard', page: 'Host 12', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_crew_tab', label: 'Host Mode 13: Crew Tab & Profile', page: 'Host 13', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_edit_crew', label: 'Host Mode 13b: Edit Crew Details', page: 'Host 13b', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_events_tab', label: 'Host Mode 14: Events Tab (Upcoming, Past, Drafts)', page: 'Host 14', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_you_tab', label: 'Host Mode 15: You Tab (Profile & Settings)', page: 'Host 15', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_my_crews', label: 'Host Mode 16: Your Crews Sheet (Switch / Create)', page: 'Host 16', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_logout', label: 'Host Mode 17: Log Out Sheet (Confirmation)', page: 'Host 17', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_delete_account', label: 'Host Mode 18: Delete Account Sheet (Blocker Warning)', page: 'Host 18', group: 'Headliner Host Mode', role: 'organiser' },
    { id: 'host_event_kind', label: 'Host Event 01: What Kind of Event? (1/8)', page: 'Event 01', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_name', label: 'Host Event 02: Name Your Event (2/8)', page: 'Event 02', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_desc', label: 'Host Event 03: What Will Happen? (3/8)', page: 'Event 03', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_draft', label: "Host Event Draft Sheet: Here's a Draft", page: 'Event Draft', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_when', label: 'Host Event 04: When Is It? (4/8)', page: 'Event 04', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_calendar', label: 'Host Event Calendar: Pick Date & Start Time', page: 'Event Calendar', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_where', label: 'Host Event 05: Where Do We Meet? (5/8)', page: 'Event 05', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_location_search', label: 'Host Location Search: Meeting Point Query', page: 'Event Location', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_cover', label: 'Host Event 06: Pick a Cover (6/9)', page: 'Event 06', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_past_photos', label: 'Host Event 07: Past Event Photos (7/9)', page: 'Event 20p', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_photo_sheet', label: 'Host Photo Sheet: Add a Photo (Camera / Gallery)', page: 'Event Photo', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_price', label: 'Host Event 08: Free or Paid? (8/9)', page: 'Event 07', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_details', label: 'Host Event 09: Add More Details (9/9)', page: 'Event 08', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_waiver', label: 'Host Event Waiver: Standard Digital Waiver & Settings', page: 'Event Waiver', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_pace_groups', label: 'Host Event Pace Groups: Easy, Medium, Fast Paces', page: 'Event Pace', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_schedule', label: 'Host Event Schedule: Milestone Timeline', page: 'Event Schedule', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_refunds', label: 'Host Event Refund Rules: Cancellation Policy', page: 'Event Refunds', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_questions', label: 'Host Event Questions: Ask Your Guests', page: 'Event Questions', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_co_host', label: 'Host Event Co-Host: Add a Co-Host & Permissions', page: 'Event Co-Host', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_manage', label: 'Host Event Manage: Live Event Dashboard', page: 'Event Manage', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_recap', label: 'Host Event Recap: After The Event Summary', page: 'Event Recap', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_flash_album', label: 'Host Flash Album: 24h Vault & Moderation (59)', page: 'Event 59', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_flash_album_removals', label: 'Host Flash Album: Removal Requests (59b)', page: 'Event 59b', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_scan_ticket', label: 'Host Event Scan Ticket: QR Scanner & Check-in', page: 'Event Scan', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_guest_list', label: 'Host Event Guest List: Attendee Management & Check-in', page: 'Event Guests', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_sponsors', label: 'Host Event Sponsors: Partner Logos & Links', page: 'Event Sponsors', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_membership_name', label: 'Host Membership 01: Name Your Membership (1/3)', page: 'Membership 01', group: 'Headliner Membership Setup', role: 'organiser' },
    { id: 'host_membership_price', label: 'Host Membership 02: Set The Price (2/3)', page: 'Membership 02', group: 'Headliner Membership Setup', role: 'organiser' },
    { id: 'host_membership_perks', label: 'Host Membership 03: What Do Members Get? (3/3)', page: 'Membership 03', group: 'Headliner Membership Setup', role: 'organiser' },
    { id: 'host_membership_members', label: 'Host Membership 04: Membership Members List', page: 'Membership 04', group: 'Headliner Membership Setup', role: 'organiser' },
    { id: 'host_event_preview', label: 'Host Event 09: What People Will See (Preview)', page: 'Event 09', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_event_live', label: 'Host Event 10: Your Event Is Live!', page: 'Event 10', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_setup_payments', label: 'Host Setup Payments: Get Paid for Tickets', page: 'Host Pay', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_payments_checking', label: "Host Payments Status: We're Checking Your Details", page: 'Host Checking', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_payments_mismatch', label: "Host Payments Help: One Detail Didn't Match", page: 'Host Mismatch', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_payouts', label: 'Host Payouts: Earnings & Bank Schedule', page: 'Host Payouts', group: 'Headliner Event Setup', role: 'organiser' },
    { id: 'host_share_sheet', label: 'Host Share Modal: Share Crew & Event', page: 'Host Share', group: 'Headliner Event Setup', role: 'organiser' },
    { id: '40_payment_failed', label: "Screen 40: Payment Didn't Go Through (Hold Timer)", page: 'Screen 40', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '41_sold_out', label: 'Screen 41: Event Sold Out (Join Waitlist)', page: 'Screen 41', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '42_waitlist', label: "Screen 42: You're on the Waitlist", page: 'Screen 42', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '44_who_is_coming', label: "Screen 44: Who's Coming With You? (Guest Registration)", page: 'Screen 44', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '45_multi_tickets', label: 'Screen 45: Multi Tickets Pass & Waiting for Sign', page: 'Screen 45', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '47_event_cancelled', label: 'Screen 47: Event Cancelled (Host Cancelled)', page: 'Screen 47', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '48_cancel_refund', label: 'Screen 48: Cancel and Get a Refund?', page: 'Screen 48', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '48b_ticket_cancelled', label: 'Screen 48b: Ticket Cancelled (Auto-Refund Notice)', page: 'Screen 48b', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '49_pass_it_on', label: 'Screen 49: Pass It On (Transfer Ticket)', page: 'Screen 49', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '49b_sent_to_friend', label: 'Screen 49b: Ticket Sent (Transfer Status)', page: 'Screen 49b', group: 'Board 6 · Booking Problems', role: 'attendee' },
    { id: '51_ticket_pass', label: 'Screen 51: The Ticket Pass (Holographic)', page: 'Screen 51', group: 'Board 7 · Tickets & The Ticket', role: 'attendee' },
    { id: '53_ticket_day_of', label: 'Screen 53: Ticket on the Day (Check-in Live)', page: 'Screen 53', group: 'Board 7 · Tickets & The Ticket', role: 'attendee' },
    { id: '54_scanned_flash_album', label: 'Screen 54: Scanned: Flash Album is Open', page: 'Screen 54', group: 'Board 7 · Tickets & The Ticket', role: 'attendee' },
    { id: '60_flash_album', label: 'Screen 60: Flash Album Main Feed', page: 'Screen 60', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '61_pick_photos', label: 'Screen 61: Pick Photos (Today)', page: 'Screen 61', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '62_upload_sheet', label: 'Screen 62: Uploading Sheet (Adding 4)', page: 'Screen 62', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '63_photo_viewer', label: "Screen 63: Someone's Photo Viewer", page: 'Screen 63', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '63m_my_photo_viewer', label: 'Screen 63m: Your Photo Viewer', page: 'Screen 63m', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '64_share_story', label: 'Screen 64: Share to Instagram Story', page: 'Screen 64', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '67_ask_to_remove', label: 'Screen 67: Ask to Remove Photo', page: 'Screen 67', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '68_album_locked', label: 'Screen 68: Album Locked (Opens at Check-in)', page: 'Screen 68', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '69_album_closed', label: "Screen 69: Album Closed (That's a Wrap)", page: 'Screen 69', group: 'Board 8 · Flash Album', role: 'attendee' },
    { id: '70_you_tab', label: 'Screen 70: You Tab (Main Profile)', page: 'Screen 70', group: 'Board 9 · You and Shoe Locker', tab: 'Profile', role: 'attendee' },
    { id: '71_shoe_locker', label: 'Screen 71: Shoe Locker', page: 'Screen 71', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '72_add_pair', label: 'Screen 72: Add A Pair', page: 'Screen 72', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '73_after_session_prompt', label: 'Screen 73: After Session Shoe Prompt', page: 'Screen 73', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '74_shoe_health', label: 'Screen 74: Shoe Health & Donut Meter', page: 'Screen 74', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '75_edit_profile', label: 'Screen 75: Edit Profile', page: 'Screen 75', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '76_logout', label: 'Screen 76: Log Out Confirmation Sheet', page: 'Screen 76', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    { id: '77_delete_account', label: 'Screen 77: Delete Account & Tickets Check', page: 'Screen 77', group: 'Board 9 · You and Shoe Locker', role: 'attendee' },
    ...(__DEV__
      ? [{ id: 'dev_gallery' as ScreenId, label: 'Headliner Dev Component Gallery', page: 'Dev 00', group: 'Headliner Host Mode', role: 'organiser' as const }]
      : []),
  ];
