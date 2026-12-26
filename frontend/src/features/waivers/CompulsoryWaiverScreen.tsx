import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Ticket } from '../../types';
import { HandDrawnSignatureCard } from '../../components/waiver/HandDrawnSignatureCard';
import { borderRadius, touchTarget } from '../../theme';
import { waiverService, computeSha256Fingerprint } from '../../services/waiverService';
import { ticketService } from '../../services/ticketService';
import { whatsappService } from '../../services/whatsappService';
import { notificationService } from '../../services/notificationService';
import { RazorpayService, RazorpayOrder } from '../../services/razorpayService';
import { eventService } from '../../services/eventService';
import { RazorpayCheckoutModal } from '../../components/payment/RazorpayCheckoutModal';
import { useApp } from '../../store/AppContext';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { useResponsive } from '../../utils/responsive';

export interface CompulsoryWaiverScreenProps {
  event: AltEvent;
  userName?: string;
  bookingTier: { name: string; price: number; seats: number };
  selectedPace: string;
  showName?: boolean;
  onBack: () => void;
  onPaymentSuccess: (ticket: Ticket, signatureSvg: string) => void;
}

export const CompulsoryWaiverScreen: React.FC<CompulsoryWaiverScreenProps> = ({
  event,
  userName = 'Athlete',
  bookingTier,
  selectedPace,
  showName = true,
  onBack,
  onPaymentSuccess,
}) => {
  const { user, saveTicket } = useApp();
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [activeRazorpayOrder, setActiveRazorpayOrder] = useState<RazorpayOrder | null>(null);
  const [activeBookingContext, setActiveBookingContext] = useState<any>(null);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});

  const isRunning = (event?.activity || '').toLowerCase().includes('run');

  // Exact legal agreement wording synthesized for this specific event
  const exactWordingText = useMemo(() => {
    return [
      `ALT CREW ATHLETIC PARTICIPATION & SAFETY LIABILITY WAIVER`,
      `EVENT: ${event.title.toUpperCase()}`,
      `HOST: ${(event.communityName || 'Alt Crew').toUpperCase()}`,
      `DATE & LOCATION: ${event.dateDisplay || event.date} AT ${event.meetingPoint}, ${event.locationCity}`,
      `WAIVER VERSION: ${event.waiver?.version || '3.0'}`,
      `1. VOLUNTARY PARTICIPATION & ASSUMPTION OF RISK:`,
      `I acknowledge that participation in outdoor athletic workouts, including running, cycling, trail exploration, and fitness flows, involves physical exertion and inherent natural hazards. I voluntarily assume all risks associated with my participation.`,
      `2. MEDICAL FITNESS WARRANTY:`,
      isRunning
        ? `I certify that I am medically and physically fit to complete the session in my selected pace group (${selectedPace}). I will notify the crew leaders immediately if I feel unwell, injured, or fatigued.`
        : `I certify that I am medically and physically fit to participate in ${event.activity || 'this athletic session'}. I will notify the crew leaders immediately if I feel unwell, injured, or fatigued.`,
      `3. EMERGENCY TREATMENT AUTHORIZATION:`,
      `I authorize organizers and certified volunteers to administer basic first aid and coordinate emergency medical assistance if deemed necessary.`,
      `4. DIGITAL AGREEMENT & LEGAL NON-REPUDIATION:`,
      `${event.waiver?.content || 'This electronic agreement constitutes an irrevocable, legally binding liability release. Each signature securely records the signer identity, event metadata, and server timestamp.'}`,
    ].join('\n\n');
  }, [event, selectedPace, isRunning]);

  // Cryptographic SHA-256 fingerprint computed directly from the exact wording
  const wordingFingerprint = useMemo(() => {
    return computeSha256Fingerprint(exactWordingText);
  }, [exactWordingText]);

  const handleSignatureChange = (valid: boolean, svgD: string) => {
    setHasSignature(valid);
    setSignatureSvg(svgD);
  };

  const handlePaymentSuccessAction = async (paymentPayload: {
    orderId: string;
    paymentId: string;
    signature: string;
    verifiedTicket?: any;
  }) => {
    try {
      setIsProcessing(true);
      const ctx = activeBookingContext;
      let verifiedTicket: any = paymentPayload.verifiedTicket;

      if (!verifiedTicket) {
        verifiedTicket = await RazorpayService.verifyPaymentAndBook({
          payment: paymentPayload,
          bookingData: ctx || {
            eventId: event.id,
            ticketTypeId: bookingTier.name,
            selectedLevel: selectedPace,
            signatureSvg: signatureSvg.trim(),
            waiverFingerprint: wordingFingerprint,
            price: bookingTier.price,
            seats: bookingTier.seats,
          },
        });
      }

      await saveTicket(verifiedTicket);

      const activeContact = user?.phone || user?.email || '';
      const activeUserName = user?.name || userName || '';

      whatsappService
        .sendTicketConfirmationWhatsApp(
          verifiedTicket,
          ctx?.signedRecord,
          activeContact,
          false
        )
        .catch(() => {});
      notificationService.notifyTicketBooked(verifiedTicket).catch(() => {});
      notificationService.notifyWhatsAppDispatched(verifiedTicket.id, activeContact).catch(() => {});
      notificationService.notifyWaiverSigned(activeUserName, event.title).catch(() => {});

      setRazorpayModalVisible(false);
      onPaymentSuccess(verifiedTicket, signatureSvg.trim());
    } catch (vErr: any) {
      console.error('Payment verification error:', vErr);
      Alert.alert('Payment Error', vErr?.message || 'Could not verify payment signature.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAndPay = async () => {
    if (Array.isArray(event?.questionnaire) && event.questionnaire.length > 0) {
      const missingReq = event.questionnaire.find((q, idx) => {
        const key = q.id || `q_${idx}`;
        return q.required && !(questionAnswers[key] || '').trim();
      });
      if (missingReq) {
        Alert.alert('Answer Required', `Please answer: ${missingReq.question}`);
        return;
      }
    }
    if (!termsAccepted) {
      Alert.alert('Terms Required', 'Please confirm that you have read and accepted the waiver terms & conditions.');
      return;
    }
    if (!hasSignature || !signatureSvg.trim()) {
      Alert.alert('Mandatory Signature Required', 'The signature is mandatory. Payment cannot be created without a valid electronic signature for this event.');
      return;
    }

    setIsProcessing(true);
    try {
      const availableEvent = await eventService.getEventById(event.id);
      if (!availableEvent || availableEvent.id !== event.id) {
        throw new Error('This event is no longer available. Refresh Discover and choose an active event.');
      }

      const activeUserId = user?.id || `usr_${Date.now()}`;
      const activeUserName = user?.name || userName || 'Athlete';
      const activePhone = user?.phone || '';
      const activeContact = activePhone;
      const waiverVersion = event.waiver?.version || '3.0';

      // 1. Seal immutable pre-booking signed waiver record with SHA-256 fingerprint
      const signedRecord = await waiverService.signPreBookingWaiver({
        waiverId: event.waiver?.id || 'wv_std',
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.dateDisplay || event.date,
        eventLocation: event.meetingPoint,
        userId: activeUserId,
        userName: activeUserName,
        userContact: activeContact,
        version: waiverVersion,
        exactWording: exactWordingText,
        signatureSvg: signatureSvg.trim(),
      });

      // 2. Execute ticket issuance & payment linkage (enforcing valid signature)
      const ticketTypeOption = event.ticketTypes.find(t => t.name === bookingTier.name) ||
        event.ticketTypes[0] || {
          id: 'tt_std',
          name: bookingTier.name,
          price: bookingTier.price,
          quantity: 1,
          availableQuantity: 1,
        };

      const seatsCount = Math.max(1, Number(bookingTier.seats || 1));
      const unitPrice = Number(ticketTypeOption.price ?? 0);
      // Total price dynamically multiplied by the number of selected people
      const eventPrice = Number(bookingTier.price > 0 ? bookingTier.price : (unitPrice * seatsCount));
      const passTitle = seatsCount > 1
        ? `${event.title} · ${ticketTypeOption.name} (${seatsCount} People)`
        : `${event.title} · ${ticketTypeOption.name}`;

      // --- PAID EVENT: RAZORPAY GATEWAY INTEGRATION ---
      if (eventPrice > 0) {
        // A. Create secure server-side Razorpay order & official hosted payment link for the EXACT total amount
        const order = await RazorpayService.createOrder({
          eventId: event.id,
          ticketTypeId: ticketTypeOption.id,
          amount: eventPrice,
          eventTitle: passTitle,
          userId: activeUserId,
          userName: activeUserName,
          userPhone: activePhone,
          userEmail: user?.email,
          selectedLevel: selectedPace,
          signatureRecordId: signedRecord.id,
          signatureSvg: signatureSvg.trim(),
          waiverFingerprint: wordingFingerprint,
          waiverVersion,
          nameVisibility: showName,
          seats: seatsCount,
          questionnaireAnswers: (event?.questionnaire || []).map((q, idx) => ({
            id: q.id || `q_${idx}`,
            question: q.question,
            answer: (questionAnswers[q.id || `q_${idx}`] || '').trim(),
          })),
        });

        const bookingCtx = {
          eventId: event.id,
          ticketTypeId: ticketTypeOption.id,
          selectedLevel: selectedPace,
          userId: activeUserId,
          userPhone: activePhone,
          userName: activeUserName,
          nameVisibility: showName,
          signatureRecordId: signedRecord.id,
          signatureSvg: signatureSvg.trim(),
          waiverFingerprint: wordingFingerprint,
          waiverVersion,
          price: eventPrice,
          seats: seatsCount,
          signedRecord,
        };

        setActiveRazorpayOrder(order);
        setActiveBookingContext(bookingCtx);

        const isMobileDevice =
          Platform.OS !== 'web' ||
          (typeof window !== 'undefined' && window.innerWidth < 768);

        // On Web Desktop (Large screen): Open official window.Razorpay standard checkout modal
        if (!isMobileDevice && Platform.OS === 'web' && typeof window !== 'undefined') {
          try {
            await RazorpayService.openCheckout({
              order,
              event,
              tier: {
                ...ticketTypeOption,
                price: eventPrice,
                name: seatsCount > 1 ? `${ticketTypeOption.name} (${seatsCount} People)` : ticketTypeOption.name,
              },
              userName: activeUserName,
              userPhone: activePhone,
              userEmail: user?.email,
              bookingData: bookingCtx,
              onSuccess: handlePaymentSuccessAction,
              onError: (payErr) => {
                console.warn('[RAZORPAY] Falling back to in-app modal on web:', payErr);
                setRazorpayModalVisible(true);
                setIsProcessing(false);
              },
              onDismiss: () => {
                setIsProcessing(false);
              },
            });
          } catch (webErr) {
            console.warn('[RAZORPAY] Web checkout error, opening in-app modal:', webErr);
            setRazorpayModalVisible(true);
            setIsProcessing(false);
          }
        } else {
          // MOBILE DEVICE (Expo Go / Android / iOS / Mobile Web):
          // Immediately pop up the in-app Razorpay modal (Cards, UPI, Netbanking, Test Mode)!
          setIsProcessing(false);
          setRazorpayModalVisible(true);
        }
        return;
      }

      // --- FREE EVENT (₹0): DIRECT CONFIRMATION ---
      const createdTicket = await ticketService.purchaseTicket({
        event,
        ticketType: ticketTypeOption,
        selectedLevel: selectedPace,
        userId: activeUserId,
        userPhone: activePhone,
        nameVisibility: showName,
        signatureRecordId: signedRecord.id,
        signatureSvg: signatureSvg.trim(),
        waiverFingerprint: wordingFingerprint,
        waiverVersion,
        questionnaireAnswers: (event?.questionnaire || []).map((q, idx) => ({
          id: q.id || `q_${idx}`,
          question: q.question,
          answer: (questionAnswers[q.id || `q_${idx}`] || '').trim(),
        })),
      });

      // Dispatch WhatsApp confirmation notification in background (non-blocking) from Alt Crew Official
      whatsappService
        .sendTicketConfirmationWhatsApp(
          createdTicket,
          signedRecord,
          activePhone || activeContact,
          false
        )
        .catch((wsErr) => {
          console.log('[WHATSAPP] Automatic dispatch notice:', wsErr);
        });

      // Dispatch real-time in-app notifications
      notificationService.notifyTicketBooked(createdTicket).catch(() => {});
      notificationService.notifyWhatsAppDispatched(createdTicket.id, activePhone || activeContact).catch(() => {});
      notificationService.notifyWaiverSigned(activeUserName, event.title).catch(() => {});

      // Immediately redirect to Confirmed Ticket Pass
      onPaymentSuccess(createdTicket, signatureSvg.trim());
    } catch (err: any) {
      console.error('Pre-booking waiver & payment error:', err);
      Alert.alert('Waiver Verification Error', err?.message || 'Could not verify electronic signature. Please retry.');
    } finally {
      if (Number(bookingTier.price || 0) <= 0) {
        setIsProcessing(false);
      }
    }
  };

  const isFormValid = hasSignature && termsAccepted;

  return (
    <View style={styles.container}>
      {/* Top Center Drag Handle */}
      <View style={styles.dragHandle} />

      {/* Top Header: Circular Back Button + Dynamic Step Indicator */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.closeBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.stepLabel}>{isRunning ? 'STEP 3 OF 3' : 'STEP 2 OF 2'}</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Title & Subtitle matching Screen 08 & 09 */}
        <Text style={styles.title}>
          <Text style={styles.titleBlack}>EVENT WAIVER & </Text>
          <Text style={styles.titleOrange}>SAFETY TERMS</Text>
        </Text>
        <Text style={styles.subtitle}>
          Read the terms below and sign electronically · Mandatory before pass creation
        </Text>

        {/* Event & Pass Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.summaryTitle} numberOfLines={1}>{event.title}</Text>
              <Text style={styles.summaryMeta} numberOfLines={1}>
                {event.dateDisplay || event.date} · {event.time} · {event.meetingPoint}
              </Text>
            </View>
            <View style={styles.pricePill}>
              <Text style={styles.pricePillText}>
                {bookingTier.price === 0 ? 'FREE' : `₹${bookingTier.price}`}
              </Text>
            </View>
          </View>

          <View style={styles.dashedDivider} />

          <View style={styles.summaryBottomRow}>
            <Text style={styles.summaryTierLabel}>
              TIER: {bookingTier.name.toUpperCase()}
              {bookingTier.seats && bookingTier.seats > 1 ? ` (${bookingTier.seats} SEATS)` : ''}
            </Text>
            <Text style={styles.summaryPaceLabel}>PACE: {selectedPace.toUpperCase()}</Text>
          </View>
        </View>

        {/* SECTION 01: TERMS & CONDITIONS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionNumber}>01</Text>
          <Text style={styles.sectionTitle}>TERMS & CONDITIONS</Text>
        </View>

        <View style={styles.waiverCard}>
          <ScrollView
            style={styles.termsScroll}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>1. Voluntary Participation: </Text>
              I voluntarily participate in {event.title} hosted by {event.communityName || 'Alt Crew'}.
              I acknowledge that outdoor athletic sessions involve physical exertion and natural conditions.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>2. Physical Health & Pace: </Text>
              I certify that I am physically fit to participate in my selected pace group ({selectedPace.toUpperCase()}). I will listen to my body and inform session
              leads immediately if I experience discomfort, dizziness, or fatigue.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>3. Medical & Safety Etiquette: </Text>
              I authorize volunteers and organizers to administer basic first aid and coordinate emergency medical care if needed.
              I will obey traffic rules and respect fellow athletes and the public.
            </Text>

            <Text style={styles.waiverParagraph}>
              <Text style={styles.termsBold}>4. Digital Agreement Release: </Text>
              {event.waiver?.content ||
                'This agreement acts as a legally binding digital liability release under applicable digital records standards.'}
            </Text>
          </ScrollView>
        </View>

        {/* Terms Agreement Checkbox Card (Slate Blue Accent) */}
        <TouchableOpacity
          onPress={() => setTermsAccepted(!termsAccepted)}
          style={[styles.checkboxCard, termsAccepted && styles.checkboxCardActive]}
          activeOpacity={0.85}
        >
          <View style={[styles.checkboxBox, termsAccepted && styles.checkboxBoxChecked]}>
            {termsAccepted && <Ionicons name="checkmark" size={16} color="#08090C" />}
          </View>
          <Text style={styles.checkboxLabel}>
            I have read, understood, and accept the terms & conditions and safety waiver above.
          </Text>
        </TouchableOpacity>

        {Array.isArray(event?.questionnaire) && event.questionnaire.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionNumber}>01B</Text>
              <Text style={styles.sectionTitle}>HOST QUESTIONS</Text>
            </View>
            {event.questionnaire.map((q, idx) => {
              const qKey = q.id || `q_${idx}`;
              return (
                <View key={qKey} style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#E2E4EC', marginBottom: 6 }}>
                    {q.question}
                    {q.required ? ' *' : ''}
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: '#15171F',
                      borderWidth: 1,
                      borderColor: '#2A2D39',
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 11,
                      color: '#FFFFFF',
                      fontSize: 14,
                    }}
                    value={questionAnswers[qKey] || ''}
                    onChangeText={(txt) => setQuestionAnswers((prev) => ({ ...prev, [qKey]: txt }))}
                    placeholder="Type your answer"
                    placeholderTextColor="#6E7280"
                  />
                </View>
              );
            })}
          </View>
        )}

        {/* SECTION 02: MANDATORY E-SIGNATURE */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionNumber}>02</Text>
          <Text style={styles.sectionTitle}>MANDATORY E-SIGNATURE</Text>
        </View>

        <Text style={styles.signatureInstruction}>
          Draw your signature inside the card below using your finger directly on the screen:
        </Text>

        {/* Hand-Drawn Signature Card */}
        <HandDrawnSignatureCard
          signerName={userName}
          onSignatureChange={handleSignatureChange}
          height={150}
        />
      </ScrollView>

      {/* Pinned Bottom CTA Footer - Always visible and perfectly fitted */}
      <View style={styles.footerContainer}>
        <TouchableOpacity
          onPress={handleConfirmAndPay}
          disabled={!isFormValid || isProcessing}
          activeOpacity={0.9}
          style={[
            styles.bottomCtaButton,
            !isFormValid && styles.bottomCtaButtonDisabled,
          ]}
        >
          {isProcessing ? (
            <ActivityIndicator color="#08090C" style={{ alignSelf: 'center', flex: 1 }} />
          ) : (
            <>
              <Text style={[styles.ctaLabel, !isFormValid && styles.ctaLabelDisabled]}>
                {!hasSignature
                  ? 'DRAW SIGNATURE TO UNLOCK'
                  : !termsAccepted
                  ? 'ACCEPT TERMS & CONDITIONS'
                  : bookingTier.price === 0
                  ? 'CONFIRM & GET FREE TICKET'
                  : `CONFIRM & GET TICKET · ₹${bookingTier.price}`}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={isFormValid ? '#08090C' : '#8A8175'}
              />
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.refundText}>
          Instant ticket confirmation & WhatsApp pass delivery
        </Text>
      </View>

      {/* Razorpay In-App Checkout Modal (Exact match to reference UI on mobile) */}
      <RazorpayCheckoutModal
        visible={razorpayModalVisible}
        amount={activeBookingContext?.price || bookingTier.price}
        eventTitle={event.title}
        isProcessing={isProcessing}
        onContinue={async () => {
          if (!activeRazorpayOrder || !activeBookingContext) {
            Alert.alert('Checkout unavailable', 'Please retry booking to create a secure payment order.');
            return;
          }

          const checkoutUrl = RazorpayService.createCheckoutPageUrl(activeRazorpayOrder);

          setIsProcessing(true);
          const cancelPaymentPolling = RazorpayService.pollForPaymentStatus(
            activeRazorpayOrder.orderId,
            (ticket) => {
              void handlePaymentSuccessAction({
                orderId: activeRazorpayOrder.orderId,
                paymentId: ticket.paymentId || '',
                signature: '',
                verifiedTicket: ticket,
              });
            }
          );

          try {
            await Linking.openURL(checkoutUrl);
          } catch (checkoutError: any) {
            cancelPaymentPolling();
            Alert.alert('Could not open Razorpay', checkoutError?.message || 'Please check your connection and try again.');
          } finally {
            setIsProcessing(false);
          }
        }}
        onDismiss={() => {
          setRazorpayModalVisible(false);
          setIsProcessing(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF2DC',
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
  },
  dragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#08090C',
    alignSelf: 'center',
    marginBottom: 6,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.8,
    fontFamily: 'sans-serif-condensed',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  title: {
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -1,
    fontFamily: 'sans-serif-condensed',
  },
  titleBlack: {
    color: '#08090C',
  },
  titleOrange: {
    color: '#FF5500',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08090C',
    marginTop: 2,
    marginBottom: 12,
  },

  // Event Summary Card
  summaryCard: {
    backgroundColor: '#FFF2DC',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#08090C',
    padding: 13,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  summaryMeta: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 2,
    fontWeight: '700',
  },
  pricePill: {
    backgroundColor: '#FF4400',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#08090C',
  },
  pricePillText: {
    color: '#08090C',
    fontSize: 13,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
  },
  dashedDivider: {
    borderBottomWidth: 1.5,
    borderColor: '#08090C',
    borderStyle: 'dashed',
    marginVertical: 8,
  },
  summaryBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTierLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },
  summaryPaceLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },

  // Section Headers
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    marginTop: 4,
  },
  sectionNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.4,
    fontFamily: 'sans-serif-condensed',
  },

  // Waiver Terms Card
  waiverCard: {
    backgroundColor: '#FFF2DC',
    borderWidth: 2,
    borderColor: '#08090C',
    borderRadius: 18,
    padding: 13,
    marginBottom: 10,
  },
  termsScroll: {
    maxHeight: 155,
  },
  waiverParagraph: {
    fontSize: 11.5,
    color: '#334155',
    lineHeight: 16.5,
    marginBottom: 8,
    fontWeight: '600',
  },
  termsBold: {
    fontWeight: '900',
    color: '#08090C',
  },

  // Checkbox Card (Slate Blue)
  checkboxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#BDCFDE',
    borderWidth: 2,
    borderColor: '#08090C',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
  },
  checkboxCardActive: {
    backgroundColor: '#BDCFDE',
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF2DC',
  },
  checkboxBoxChecked: {
    backgroundColor: '#FF4400',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: '#08090C',
    fontWeight: '800',
    lineHeight: 16,
    marginLeft: 10,
  },

  // Signature Section
  signatureInstruction: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '700',
    marginBottom: 4,
  },

  // Fixed Bottom CTA Footer
  footerContainer: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    backgroundColor: '#FFF2DC',
  },
  bottomCtaButton: {
    backgroundColor: '#FF4400',
    borderWidth: 2,
    borderColor: '#08090C',
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#08090C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  bottomCtaButtonDisabled: {
    backgroundColor: '#E5D8C3',
    borderColor: '#C2B49F',
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.6,
    fontFamily: 'sans-serif-condensed',
  },
  ctaLabelDisabled: {
    color: '#8A8175',
  },
  refundText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
});
