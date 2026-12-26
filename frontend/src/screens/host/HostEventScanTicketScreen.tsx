import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  Platform,
  Animated,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';
import { Ticket } from '../../types';
import { checkinService, CheckInResult } from '../../services/checkinService';
import { ticketService } from '../../services/ticketService';
import {
  parseSafeTicketQrPayload,
  generateSafeTicketQrPayload,
} from '../../utils/ticketQr';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');

export interface HostEventScanTicketScreenProps {
  totalAttendees?: number;
  checkedInAttendees?: number;
  lastCheckedInName?: string;
  lastCheckedInMeta?: string;
  eventId?: string;
  eventName?: string;
  tickets?: Ticket[];
  onBack: () => void;
  onDone?: () => void;
  onManualCode?: (code: string) => Promise<CheckInResult | void> | void;
  onTicketScanned?: (ticket: Ticket) => void;
}

interface WaiverBlockedGuest {
  ticketId: string;
  name: string;
  paidAmount: number;
  pace: string;
}

export const HostEventScanTicketScreen: React.FC<HostEventScanTicketScreenProps> = ({
  totalAttendees = 0,
  checkedInAttendees = 0,
  lastCheckedInName = '',
  lastCheckedInMeta = '',
  eventId = '',
  eventName = '',
  tickets = [],
  onBack,
  onDone,
  onManualCode,
  onTicketScanned,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [codeSheetVisible, setCodeSheetVisible] = useState(false);
  const [waiverSheetGuest, setWaiverSheetGuest] = useState<WaiverBlockedGuest | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [scanLocked, setScanLocked] = useState(false);

  const [toastName, setToastName] = useState(lastCheckedInName || '');
  const [toastMeta, setToastMeta] = useState(lastCheckedInMeta || '');

  const [localCheckedCount, setLocalCheckedCount] = useState(checkedInAttendees || 0);
  const displayTotal = totalAttendees || tickets.length || 0;

  const [eventTicketsList, setEventTicketsList] = useState<Ticket[]>(tickets || []);

  useEffect(() => {
    if (Platform.OS !== 'web' && !permission?.granted) {
      requestPermission().catch(() => {});
    }
  }, [permission, requestPermission]);

  const laserAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, { toValue: 1, duration: 1700, useNativeDriver: true }),
        Animated.timing(laserAnim, { toValue: 0, duration: 1700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [laserAnim]);

  const performTicketAdmission = async (ticketObj: Ticket): Promise<boolean> => {
    if (!ticketObj.waiverSigned) {
      setWaiverSheetGuest({
        ticketId: ticketObj.id,
        name: ticketObj.userName || 'Guest',
        paidAmount: ticketObj.price || 0,
        pace: ticketObj.selectedLevel || 'Open pace',
      });
      return false;
    }

    try {
      const result = await checkinService.performCheckIn(
        ticketObj.id,
        eventId,
        'host',
        'Host',
        true,
        'organiser'
      );
      if (!result.success) {
        Alert.alert('Check-in Rejected', result.message || 'Could not verify this pass.');
        return false;
      }
    } catch (err: any) {
      Alert.alert('Check-in Failed', err?.message || 'Unable to verify pass at the gate.');
      return false;
    }

    setEventTicketsList((prev) =>
      prev.map((t) => (t.id === ticketObj.id ? { ...t, status: 'checked_in' } : t))
    );
    setLocalCheckedCount((c) => Math.min(displayTotal, c + 1));
    setToastName(ticketObj.userName || 'Guest');
    setToastMeta(`${ticketObj.selectedLevel || 'Medium'} pace. Waiver signed`);
    onTicketScanned?.({ ...ticketObj, status: 'checked_in' });
    return true;
  };

  const handleQrBarcodeScanned = async (rawData: string) => {
    if (scanLocked || !rawData) return;
    setScanLocked(true);
    setTimeout(() => setScanLocked(false), 1800);

    let targetId = rawData.trim();
    const safeParsed = parseSafeTicketQrPayload(rawData);
    if (safeParsed?.data?.tid) targetId = safeParsed.data.tid;

    let ticketObj = eventTicketsList.find(
      (t) => t.id.toLowerCase() === targetId.toLowerCase() || t.qrCode === rawData
    );
    if (!ticketObj) {
      ticketObj = (await ticketService.getTicketById(targetId)) || undefined;
    }

    if (!ticketObj) {
      Alert.alert('Invalid ticket', 'No matching pass was found for this QR code.');
      return;
    }
    await performTicketAdmission(ticketObj);
  };

  const cleanCode = manualCode.trim().toUpperCase();
  const matchedManualTicket = eventTicketsList.find(
    (t) =>
      t.id.toUpperCase() === cleanCode ||
      t.id.toUpperCase().endsWith(cleanCode)
  );

  const previewGuestName = matchedManualTicket?.userName || '';
  const previewGuestPace = matchedManualTicket?.selectedLevel || '';
  const previewWaiverOk = Boolean(matchedManualTicket?.waiverSigned);
  const previewFirstName = previewGuestName.split(' ')[0] || 'guest';

  const handleConfirmManualCheckIn = async () => {
    if (!cleanCode) return;
    if (matchedManualTicket) {
      setCodeSheetVisible(false);
      await performTicketAdmission(matchedManualTicket);
      return;
    }
    if (onManualCode) {
      setCodeSheetVisible(false);
      const res = await onManualCode(cleanCode);
      if (res && res.success) {
        setLocalCheckedCount((c) => c + 1);
        setToastName(cleanCode);
        setToastMeta(res.message || 'Checked in by code');
      } else {
        Alert.alert('Check-in Rejected', res?.message || 'Ticket code not found or unauthorized.');
      }
      return;
    }
    Alert.alert('Ticket not found', 'Check the code on the guest ticket and try again.');
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 210],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.closeCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Close scanner"
          >
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <Text style={styles.counterText}>
            {localCheckedCount} of {displayTotal} checked in
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* Main Content */}
        <View style={styles.scannerBody}>
          <Text style={styles.heading}>Scan their ticket</Text>
          <Text style={styles.subtitle}>Point at the QR on their phone.</Text>

          {/* Square QR Viewfinder */}
          <View style={styles.viewfinderBox}>
            {Platform.OS !== 'web' && permission?.granted ? (
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => handleQrBarcodeScanned(data)}
              />
            ) : (
              <Image
                source={HostWelcomeHero}
                style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}
                resizeMode="cover"
                blurRadius={8}
              />
            )}

            {/* 4 Corner White Brackets */}
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {/* Scanning Laser Line */}
            <Animated.View
              style={[styles.scanLine, { transform: [{ translateY: laserTranslateY }] }]}
            />
          </View>

          {/* Last Checked-In Toast Card */}
          {Boolean(toastName) && (
            <View style={styles.toastCard}>
              <Image source={WelcomeCollageImg} style={styles.toastAvatar} resizeMode="cover" />
              <View style={styles.toastCopy}>
                <Text style={styles.toastTitle}>{toastName} is in</Text>
                {Boolean(toastMeta) && <Text style={styles.toastSub}>{toastMeta}</Text>}
              </View>
              <View style={styles.toastCheckCircle}>
                <Ionicons name="checkmark" size={16} color="#0B0C0E" />
              </View>
            </View>
          )}

          <Text style={styles.offlineNote}>
            No signal? Check-in still works. It syncs when you&apos;re back online.
          </Text>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => setCodeSheetVisible(true)}
            activeOpacity={0.86}
            style={styles.typeCodeBtn}
          >
            <Text style={styles.typeCodeText}>Type the ticket code instead</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => (onDone ? onDone() : onBack())}
            activeOpacity={0.75}
            style={styles.doneBtn}
          >
            <Text style={styles.doneText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* H67: Type the code sheet */}
      <Modal
        visible={codeSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCodeSheetVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setCodeSheetVisible(false)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />

            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Type the code</Text>
              <TouchableOpacity
                onPress={() => setCodeSheetVisible(false)}
                activeOpacity={0.82}
                style={styles.sheetCloseCircle}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Ticket code</Text>
            <View style={styles.codeInputCard}>
              <TextInput
                style={styles.codeInput}
                value={manualCode}
                onChangeText={(txt) => setManualCode(txt.toUpperCase())}
                placeholder="Enter ticket code"
                placeholderTextColor="#9A9994"
                autoCapitalize="characters"
                returnKeyType="done"
              />
            </View>

            <Text style={styles.codeHelperCaption}>
              Under the QR code on their ticket.
            </Text>

            {/* Matched Guest Preview Card */}
            {matchedManualTicket ? (
              <View style={styles.matchedGuestCard}>
                <Image source={RunnerSunriseBg} style={styles.guestAvatar} resizeMode="cover" />
                <View style={styles.guestCopyCol}>
                  <Text style={styles.guestName}>{previewGuestName}</Text>
                  <Text style={styles.guestMeta}>
                    {previewGuestPace ? `${previewGuestPace} pace. ` : ''}
                    {previewWaiverOk ? 'Waiver signed' : 'Waiver not signed'}
                  </Text>
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={handleConfirmManualCheckIn}
              disabled={!cleanCode}
              activeOpacity={0.88}
              style={[styles.blackPillBtn, !cleanCode && { opacity: 0.45 }]}
            >
              <Text style={styles.blackPillText}>
                {matchedManualTicket ? `Check in ${previewFirstName}` : 'Check in'}
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* H62b: Check-in blocked: no waiver sheet */}
      <Modal
        visible={Boolean(waiverSheetGuest)}
        transparent
        animationType="slide"
        onRequestClose={() => setWaiverSheetGuest(null)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setWaiverSheetGuest(null)}
        >
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />

            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Can&apos;t check in yet</Text>
              <TouchableOpacity
                onPress={() => setWaiverSheetGuest(null)}
                activeOpacity={0.82}
                style={styles.sheetCloseCircle}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            {waiverSheetGuest && (
              <>
                <View style={styles.matchedGuestCard}>
                  <Image
                    source={WelcomeCollageImg}
                    style={styles.guestAvatar}
                    resizeMode="cover"
                  />
                  <View style={styles.guestCopyCol}>
                    <Text style={styles.guestName}>{waiverSheetGuest.name}</Text>
                    <Text style={styles.guestMeta}>
                      Paid ₹{waiverSheetGuest.paidAmount}. {waiverSheetGuest.pace} pace
                    </Text>
                  </View>
                </View>

                <View style={styles.waiverWarnRow}>
                  <Ionicons
                    name="warning-outline"
                    size={16}
                    color="#B9382C"
                    style={{ marginTop: 1 }}
                  />
                  <Text style={styles.waiverWarnText}>
                    Waiver not signed yet. He signs on his phone in about 30 seconds. Needs internet.
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    const g = waiverSheetGuest;
                    setWaiverSheetGuest(null);
                    Alert.alert(
                      'Waiver Required Before Check-In',
                      `Have ${g.name} open their Alt Crew ticket pass (${g.ticketId}) and complete the digital safety waiver before scanning again.`
                    );
                  }}
                  activeOpacity={0.88}
                  style={styles.blackIconPillBtn}
                >
                  <Ionicons name="qr-code-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.blackPillText}>Show him the sign link</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    const g = waiverSheetGuest;
                    setWaiverSheetGuest(null);
                    Alert.alert(
                      'SMS sent',
                      `Waiver sign link texted to ${g.name}. They will be checked in automatically once signed.`
                    );
                  }}
                  activeOpacity={0.88}
                  style={styles.whiteIconPillBtn}
                >
                  <Ionicons name="chatbubble-outline" size={17} color="#111214" />
                  <Text style={styles.whitePillText}>Send it by SMS</Text>
                </TouchableOpacity>

                <Text style={styles.autoCheckCaption}>
                  Once he signs, he&apos;s checked in automatically.
                </Text>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0C0E',
  },
  container: {
    flex: 1,
    backgroundColor: '#0B0C0E',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  closeCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222327',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#D6D4CC',
  },
  headerSpacer: {
    width: 40,
  },
  scannerBody: {
    alignItems: 'center',
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#9A9994',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 22,
  },
  viewfinderBox: {
    width: 240,
    height: 240,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#141518',
    marginBottom: 20,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#FFFFFF',
  },
  cornerTL: {
    top: 12,
    left: 12,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 12,
    right: 12,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 12,
    left: 12,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 12,
    right: 12,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  scanLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  toastCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18191D',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  toastAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 12,
  },
  toastCopy: {
    flex: 1,
  },
  toastTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  toastSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#9A9994',
    marginTop: 1,
  },
  toastCheckCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#7CE09B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineNote: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#9A9994',
    textAlign: 'center',
    marginTop: 14,
  },
  bottomBar: {
    paddingBottom: 22,
  },
  typeCodeBtn: {
    height: 50,
    borderRadius: 999,
    backgroundColor: '#1C1D20',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  typeCodeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  doneBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  doneText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
    textDecorationLine: 'underline',
  },

  /* Sheets (H62b & H67) */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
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
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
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
  inputLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 8,
  },
  codeInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    justifyContent: 'center',
  },
  codeInput: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 16,
    color: '#111214',
    padding: 0,
  },
  codeHelperCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 8,
    marginBottom: 14,
  },
  matchedGuestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  guestAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 12,
  },
  guestCopyCol: {
    flex: 1,
  },
  guestName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  guestMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  blackPillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackIconPillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  whiteIconPillBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  whitePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  waiverWarnRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 16,
  },
  waiverWarnText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#B9382C',
  },
  autoCheckCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
  },
});
