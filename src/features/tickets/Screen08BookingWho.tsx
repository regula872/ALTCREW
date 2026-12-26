import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Image,
  StatusBar,
  Pressable,
  SafeAreaView,
  PanResponder,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect, Path } from 'react-native-svg';
import { AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { ticketService } from '../../services/ticketService';
import { RazorpayService } from '../../services/razorpayService';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveBookingPoster, formatSignerName } from './BookingConfirmationViews';
import { getLateRegistrationStatus } from '../../utils/ticketQr';

interface Screen08BookingWhoProps {
  event: AltEvent;
  onBack: () => void;
  onContinue?: (tier: { name: string; price: number; seats: number }) => void;
  onPaymentSuccess?: (ticket: Ticket, signatureSvg: string) => void;
  onDone?: () => void;
  onOpenMyTickets?: () => void;
  onBackToDiscover?: () => void;
}

type BookingStage =
  | 'tickets'
  | 'holding'
  | 'held'
  | 'almost_in'
  | 'paying'
  | 'checking'
  | 'paid';

interface CheckoutTier {
  id: string;
  name: string;
  description: string;
  price: number;
  spotsPerTicket: number;
  left: number;
}

const PACE_OPTIONS = [
  { key: 'Chill', label: 'Chill', leader: 'Easy conversational pace' },
  { key: 'Steady', label: 'Steady', leader: 'Comfortably brisk groove' },
  { key: 'Push', label: 'Push', leader: 'Fast tempo effort' },
] as const;

const formatTimer = (sec: number): string => {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
};

export const Screen08BookingWho: React.FC<Screen08BookingWhoProps> = ({
  event,
  onBack,
  onPaymentSuccess,
}) => {
  const { user, saveTicket, refreshEvents } = useApp();

  const [stage, setStage] = useState<BookingStage>('tickets');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(600);

  // Almost in form state
  const [selectedPace, setSelectedPace] = useState<'Chill' | 'Steady' | 'Push'>('Steady');
  const [firstSession, setFirstSession] = useState<'yes' | 'no' | null>(null);
  const [emergencyContact, setEmergencyContact] = useState(user?.phone || '');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [friendDetails, setFriendDetails] = useState<Array<{ name: string; phone: string }>>([]);

  const hostQuestions = useMemo(() => {
    const raw = Array.isArray(event?.questionnaire) ? event.questionnaire : [];
    return raw
      .map((q: any, idx: number) => ({
        key: String(q?.id || `hq_${idx}`),
        question: String(q?.question || q?.title || '').trim(),
        type: String(q?.type || 'text').toLowerCase(),
        required: Boolean(q?.required),
        options: Array.isArray(q?.options)
          ? q.options.map((o: any) => String(o || '').trim()).filter(Boolean)
          : [],
      }))
      .filter((q) => q.question.length > 0);
  }, [event?.questionnaire]);
  const [showWaiverModal, setShowWaiverModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pollCancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (pollCancelRef.current) {
        pollCancelRef.current();
        pollCancelRef.current = null;
      }
    };
  }, []);

  // Interactive SVG Signature Pad
  const [signaturePaths, setSignaturePaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const currentPathRef = useRef('');

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const d = `M${locationX.toFixed(1)},${locationY.toFixed(1)}`;
          currentPathRef.current = d;
          setCurrentPath(d);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const d = `${currentPathRef.current} L${locationX.toFixed(1)},${locationY.toFixed(1)}`;
          currentPathRef.current = d;
          setCurrentPath(d);
        },
        onPanResponderRelease: () => {
          if (currentPathRef.current) {
            const finalized = currentPathRef.current;
            setSignaturePaths((prev) => [...prev, finalized]);
            currentPathRef.current = '';
            setCurrentPath('');
          }
        },
      }),
    []
  );

  const hasSignature = signaturePaths.length > 0;
  const signatureSvg = useMemo(() => signaturePaths.join(' '), [signaturePaths]);

  const basePrice = useMemo(() => {
    const raw =
      event?.isPaidEvent === false
        ? 0
        : event?.eventPrice !== undefined && event?.eventPrice !== null
        ? Number(event.eventPrice)
        : Number(event?.ticketTypes?.[0]?.price) || 0;
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }, [event]);

  const capacityLeft = useMemo(() => {
    if (!event?.capacity || event.capacity <= 0) return 30;
    return Math.max(0, event.capacity - (event.attendeeCount || 0));
  }, [event]);

  const tiers = useMemo<CheckoutTier[]>(() => {
    if (Array.isArray(event?.ticketTypes) && event.ticketTypes.length > 0) {
      return event.ticketTypes.map((t, idx) => ({
        id: t.id || `tier_${idx}`,
        name: t.name || 'General pass',
        description: t.description || 'Admit one for the session.',
        price: Math.max(0, Number(t.price) || 0),
        spotsPerTicket: Math.max(1, Number((t as any).spotsPerTicket || (t as any).seats || 1)),
        left: Math.max(
          0,
          t.availableQuantity !== undefined
            ? Number(t.availableQuantity)
            : Number(t.quantity || event.capacity || 30)
        ),
      }));
    }
    return [
      {
        id: 'general',
        name: 'General pass',
        description: 'Entry, pace group & flash album.',
        price: basePrice,
        spotsPerTicket: 1,
        left: capacityLeft,
      },
    ];
  }, [event, basePrice, capacityLeft]);

  // Auto-select first tier with qty 1 on mount
  useEffect(() => {
    if (tiers.length > 0 && Object.keys(quantities).length === 0) {
      setQuantities({ [tiers[0].id]: 1 });
    }
  }, [tiers]);

  // Hold countdown during almost_in
  useEffect(() => {
    if (stage !== 'almost_in') return;
    const timer = setInterval(() => {
      setHoldSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // Auto-transition holding -> held -> almost_in
  useEffect(() => {
    if (stage === 'holding') {
      const t = setTimeout(() => setStage('held'), 1000);
      return () => clearTimeout(t);
    }
    if (stage === 'held') {
      const t = setTimeout(() => setStage('almost_in'), 1100);
      return () => clearTimeout(t);
    }
  }, [stage]);

  const selectedItems = useMemo(
    () =>
      tiers
        .map((tier) => ({ tier, qty: quantities[tier.id] || 0 }))
        .filter((x) => x.qty > 0),
    [tiers, quantities]
  );

  const totalTickets = useMemo(
    () => selectedItems.reduce((sum, x) => sum + x.qty, 0),
    [selectedItems]
  );
  const totalPeople = useMemo(
    () => selectedItems.reduce((sum, x) => sum + x.qty * x.tier.spotsPerTicket, 0),
    [selectedItems]
  );
  const totalPrice = useMemo(
    () => selectedItems.reduce((sum, x) => sum + x.qty * x.tier.price, 0),
    [selectedItems]
  );

  const paceStats = useMemo(() => {
    const total = Math.max(3, event?.attendeeCount || 0);
    const chill = Math.round(total * 0.45);
    const steady = Math.round(total * 0.35);
    const push = Math.max(0, total - chill - steady);
    return { chill, steady, push };
  }, [event?.attendeeCount]);

  const posterSource = useMemo(
    () => resolveBookingPoster({ title: event?.title, coverImage: event?.coverImage }),
    [event?.title, event?.coverImage]
  );
  const signerName = formatSignerName(user?.name || 'Guest');
  const communityName = event?.communityName || 'Crew';
  const dateLine = `${event?.dateDisplay || event?.date || 'Date TBA'}${
    event?.time ? `, ${event.time}` : ''
  }`;

  const MAX_PEOPLE_PER_USER = 10;

  useEffect(() => {
    const needed = Math.max(0, totalPeople - 1);
    setFriendDetails((prev) => {
      if (prev.length === needed) return prev;
      if (prev.length > needed) return prev.slice(0, needed);
      return [
        ...prev,
        ...Array.from({ length: needed - prev.length }, () => ({ name: '', phone: '' })),
      ];
    });
  }, [totalPeople]);

  const adjustQty = (tierId: string, delta: number, maxLeft: number) => {
    const targetTier = tiers.find((t) => t.id === tierId);
    const spotsPer = targetTier?.spotsPerTicket || 1;
    setQuantities((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, Math.min(maxLeft > 0 ? maxLeft : MAX_PEOPLE_PER_USER, current + delta));
      const nextTotalPeople = tiers.reduce((sum, t) => {
        const q = t.id === tierId ? next : prev[t.id] || 0;
        return sum + q * t.spotsPerTicket;
      }, 0);
      if (delta > 0 && nextTotalPeople > MAX_PEOPLE_PER_USER) {
        Alert.alert(
          'Maximum 10 people',
          `One user can book for a maximum of ${MAX_PEOPLE_PER_USER} people per event.`
        );
        return prev;
      }
      return { ...prev, [tierId]: next };
    });
  };

  const handleContinueFromTickets = () => {
    if (totalTickets === 0) return;
    if (totalPeople > MAX_PEOPLE_PER_USER) {
      Alert.alert(
        'Maximum 10 people',
        `One user can book for a maximum of ${MAX_PEOPLE_PER_USER} people per event.`
      );
      return;
    }
    setHoldSecondsLeft(600);
    setStage('holding');
  };

  const friendsComplete = friendDetails.every(
    (f) => f.name.trim().length > 0 && f.phone.replace(/\D/g, '').length === 10
  );
  const missingRequiredHostQuestion = hostQuestions.find((q) => {
    if (!q.required) return false;
    const val = (customAnswers[q.key] || '').trim();
    if (q.type === 'phone') return val.replace(/\D/g, '').length < 10;
    return val.length === 0;
  });
  const questionsAnswered = firstSession !== null && !missingRequiredHostQuestion;
  const ctaLabel = !friendsComplete
    ? 'Add friend details'
    : !questionsAnswered
    ? missingRequiredHostQuestion && firstSession !== null
      ? 'Answer host questions'
      : 'Answer 1 question'
    : !hasSignature
    ? 'Sign the waiver'
    : totalPrice > 0
    ? `Pay ₹${totalPrice}`
    : 'Reserve spot';

  const handleCompleteBooking = async () => {
    if (isSubmitting) return;
    if (totalPeople > MAX_PEOPLE_PER_USER) {
      Alert.alert(
        'Maximum 10 people',
        `One user can book for a maximum of ${MAX_PEOPLE_PER_USER} people per event.`
      );
      return;
    }
    if (!friendsComplete) {
      Alert.alert(
        'Friend details required',
        'Please enter the name and 10-digit phone number for every friend you are booking for.'
      );
      return;
    }
    if (!questionsAnswered) {
      if (firstSession === null) {
        Alert.alert('Quick question', `Please answer whether this is your first session with ${communityName}.`);
      } else if (missingRequiredHostQuestion) {
        Alert.alert('Required question', `Please answer: "${missingRequiredHostQuestion.question}"`);
      }
      return;
    }
    if (!hasSignature) {
      Alert.alert('Waiver signature', 'Please sign the waiver box before continuing.');
      return;
    }

    const primaryItem = selectedItems[0] || { tier: tiers[0], qty: 1 };
    const ticketTypeObj = {
      id: primaryItem.tier.id,
      name: primaryItem.tier.name,
      description: primaryItem.tier.description,
      price: totalPrice,
      quantity: primaryItem.tier.left + totalTickets,
      availableQuantity: primaryItem.tier.left,
    };
    const questionnaireAnswers = [
      {
        question: 'Is this your first session?',
        answer: firstSession === 'yes' ? 'Yes' : 'No',
      },
      ...(emergencyContact.trim()
        ? [{ question: 'Emergency contact', answer: emergencyContact.trim() }]
        : []),
      ...hostQuestions
        .map((q) => ({
          question: q.question,
          answer: (customAnswers[q.key] || '').trim(),
        }))
        .filter((a) => a.answer.length > 0),
    ];
    const guestSeats = friendDetails.map((f, idx) => ({
      seatNumber: idx + 2,
      guestName: f.name.trim(),
      guestPhone: f.phone.trim(),
      status: 'invited' as const,
    }));
    const bookingData = {
      eventId: event.id,
      ticketTypeId: ticketTypeObj.id,
      selectedLevel: selectedPace,
      nameVisibility: true,
      userId: user?.id || 'usr_guest',
      userName: user?.name || 'Guest',
      userPhone: emergencyContact.trim() || user?.phone || '',
      signatureSvg,
      waiverVersion: event?.waiver?.version || '1.0',
      quantity: totalTickets,
      seats: totalPeople,
      guestSeats,
      questionnaireAnswers,
    };

    const finalizeTicket = async (issuedTicket: Ticket) => {
      setStage('paid');
      if (saveTicket) await saveTicket(issuedTicket);
      await refreshEvents?.();
      await new Promise((r) => setTimeout(r, 650));
      if (onPaymentSuccess) {
        onPaymentSuccess(issuedTicket, signatureSvg);
      }
    };

    const lateStatus = getLateRegistrationStatus(event);
    if (lateStatus.isRegistrationClosed) {
      Alert.alert(
        'Registration closed',
        event.status === 'cancelled'
          ? 'This event has been cancelled.'
          : 'Registration closed 20 minutes after the event started.'
      );
      return;
    }

    setIsSubmitting(true);

    // Free events bypass Razorpay and book directly
    if (totalPrice <= 0) {
      setStage('checking');
      try {
        const ticket = await ticketService.purchaseTicket({
          event,
          ticketType: ticketTypeObj,
          selectedLevel: selectedPace,
          nameVisibility: true,
          userId: bookingData.userId,
          userName: bookingData.userName,
          userPhone: bookingData.userPhone,
          signatureSvg,
          waiverVersion: bookingData.waiverVersion,
          quantity: totalTickets,
          seats: totalPeople,
          guestSeats,
          questionnaireAnswers,
        } as any);
        await finalizeTicket(ticket);
      } catch (err: any) {
        setStage('almost_in');
        Alert.alert('Booking failed', err?.message || 'Could not complete your booking. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Paid events use the existing RazorpayService checkout & backend verification
    setStage('paying');
    try {
      const order = await RazorpayService.createOrder({
        eventId: event.id,
        ticketTypeId: ticketTypeObj.id,
        amount: totalPrice,
        eventTitle: event.title,
        userId: bookingData.userId,
        userName: bookingData.userName,
        userPhone: bookingData.userPhone,
        userEmail: user?.email,
        selectedLevel: selectedPace,
        signatureSvg,
        waiverVersion: bookingData.waiverVersion,
        nameVisibility: true,
        seats: totalPeople,
        questionnaireAnswers,
      });

      try {
        await RazorpayService.openCheckout({
          order,
          event,
          tier: ticketTypeObj,
          userName: bookingData.userName,
          userPhone: bookingData.userPhone,
          userEmail: user?.email,
          bookingData,
          onSuccess: async (payment) => {
            try {
              setStage('checking');
              const verifiedTicket = await RazorpayService.verifyPaymentAndBook({
                payment,
                bookingData,
              });
              await finalizeTicket(verifiedTicket);
            } catch (verifyErr: any) {
              setStage('almost_in');
              Alert.alert(
                'Verification failed',
                verifyErr?.message || 'Payment could not be verified. Please contact support if charged.'
              );
            } finally {
              setIsSubmitting(false);
            }
          },
          onError: (payErr) => {
            setStage('almost_in');
            setIsSubmitting(false);
            Alert.alert('Payment failed', payErr?.message || 'Razorpay payment was cancelled or failed.');
          },
          onDismiss: () => {
            setStage('almost_in');
            setIsSubmitting(false);
          },
        });
      } catch (openErr: any) {
        if (openErr?.code === 'USE_NATIVE_MODAL') {
          const checkoutUrl = RazorpayService.createCheckoutPageUrl(order);
          if (pollCancelRef.current) pollCancelRef.current();
          pollCancelRef.current = RazorpayService.pollForPaymentStatus(
            order.orderId,
            async (verifiedTicket) => {
              pollCancelRef.current = null;
              await finalizeTicket(verifiedTicket);
              setIsSubmitting(false);
            }
          );
          await Linking.openURL(checkoutUrl);
          return;
        }
        throw openErr;
      }
    } catch (err: any) {
      setStage('almost_in');
      setIsSubmitting(false);
      Alert.alert('Payment failed', err?.message || 'Could not start Razorpay checkout. Please try again.');
    }
  };

  const renderMoodyBg = () => (
    <Svg
      width="100%"
      height="100%"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="bookingMoodyGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#2A4C52" />
          <Stop offset="50%" stopColor="#172F34" />
          <Stop offset="100%" stopColor="#0C1719" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#bookingMoodyGrad)" />
    </Svg>
  );

  // Stage: holding / held
  if (stage === 'holding' || stage === 'held') {
    const isHeld = stage === 'held';
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
        {renderMoodyBg()}
        <SafeAreaView style={styles.centerStage}>
          <View style={styles.miniHoldCard}>
            <Image source={posterSource} style={styles.miniHoldPoster} resizeMode="cover" />
            <View style={styles.miniHoldBody}>
              <Text style={styles.miniHoldTitle} numberOfLines={2}>
                {event?.title || 'Event'}
              </Text>
              <Text style={styles.miniHoldMeta}>{dateLine}</Text>
            </View>
            {isHeld && (
              <View style={styles.heldCheckOverlay}>
                <Ionicons name="checkmark" size={28} color="#0A0A0B" />
              </View>
            )}
          </View>
          <Text style={styles.stageBigHeading}>
            {isHeld ? "They're yours" : 'Holding your spots'}
          </Text>
          <Text style={styles.stageSubCopy}>
            {isHeld
              ? 'Held for 10 minutes while you pay'
              : `${totalTickets} ${totalTickets === 1 ? 'ticket' : 'tickets'}, ${totalPeople} ${
                  totalPeople === 1 ? 'person' : 'people'
                }`}
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  // Stage: paying / checking / paid
  if (stage === 'paying' || stage === 'checking' || stage === 'paid') {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
        {renderMoodyBg()}
        <SafeAreaView style={styles.centerStage}>
          <View style={styles.payingPosterFrame}>
            <Image source={posterSource} style={styles.payingPosterImg} resizeMode="cover" />
            {stage === 'paid' && (
              <View style={styles.paidCheckCircle}>
                <Ionicons name="checkmark" size={34} color="#0A0A0B" />
              </View>
            )}
          </View>
          <Text style={styles.stageBigHeading}>
            {stage === 'paying'
              ? totalPrice > 0
                ? `Opening Razorpay for ₹${totalPrice}`
                : 'Confirming your spot'
              : stage === 'checking'
              ? 'Verifying payment'
              : 'Paid'}
          </Text>
          <Text style={styles.stageSubCopy}>
            {stage === 'paid'
              ? 'Your ticket pass is ready.'
              : 'Keep this screen open for a moment.'}
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      {renderMoodyBg()}

      <SafeAreaView style={styles.flexOne}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.glassCircleBtn}
            onPress={() => {
              if (stage === 'almost_in') setStage('tickets');
              else onBack();
            }}
            activeOpacity={0.82}
          >
            <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.topBarMid}>
            <Text style={styles.topBarTitle} numberOfLines={1}>
              {stage === 'almost_in' ? 'Almost in' : event?.title || 'Tickets'}
            </Text>
            <Text style={styles.topBarSub} numberOfLines={1}>
              {stage === 'almost_in' ? `Held for ${formatTimer(holdSecondsLeft)}` : dateLine}
            </Text>
          </View>

          <Image source={posterSource} style={styles.topMiniPoster} resizeMode="cover" />
        </View>

        {stage === 'tickets' ? (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.mainHeading}>Pick your tickets</Text>
              <Text style={styles.mainSub}>Prices are all in. No surprise fees at checkout.</Text>

              <View style={styles.tierList}>
                {tiers.map((tier) => {
                  const qty = quantities[tier.id] || 0;
                  const selected = qty > 0;
                  return (
                    <View
                      key={tier.id}
                      style={[styles.tierCard, selected && styles.tierCardSelected]}
                    >
                      <View style={styles.tierTopRow}>
                        <View style={styles.flexOne}>
                          <Text
                            style={[styles.tierName, selected && styles.tierNameSelected]}
                          >
                            {tier.name}
                          </Text>
                          <Text
                            style={[styles.tierDesc, selected && styles.tierDescSelected]}
                          >
                            {tier.description}
                          </Text>
                        </View>
                        <Text
                          style={[styles.tierPrice, selected && styles.tierPriceSelected]}
                        >
                          {tier.price <= 0 ? 'Free' : `₹${tier.price}`}
                        </Text>
                      </View>

                      <View style={styles.tierBottomRow}>
                        <View style={styles.badgesRow}>
                          <View style={[styles.metaPill, selected && styles.metaPillSelected]}>
                            <Text
                              style={[
                                styles.metaPillText,
                                selected && styles.metaPillTextSelected,
                              ]}
                            >
                              Lets in {tier.spotsPerTicket}
                            </Text>
                          </View>
                          <View style={[styles.metaPill, selected && styles.metaPillSelected]}>
                            <Text
                              style={[
                                styles.metaPillText,
                                selected && styles.metaPillTextSelected,
                              ]}
                            >
                              {tier.left} left
                            </Text>
                          </View>
                        </View>

                        {selected ? (
                          <View style={styles.stepper}>
                            <TouchableOpacity
                              onPress={() => adjustQty(tier.id, -1, tier.left)}
                              style={styles.stepperBtn}
                            >
                              <Ionicons name="remove" size={16} color="#0A0A0B" />
                            </TouchableOpacity>
                            <Text style={styles.stepperQty}>{qty}</Text>
                            <TouchableOpacity
                              onPress={() => adjustQty(tier.id, 1, tier.left)}
                              style={styles.stepperBtn}
                            >
                              <Ionicons name="add" size={16} color="#0A0A0B" />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            onPress={() => adjustQty(tier.id, 1, tier.left)}
                            style={styles.addCircleBtn}
                            activeOpacity={0.82}
                          >
                            <Ionicons name="add" size={18} color="#FFFFFF" />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.stickyFooter}>
              <View>
                <Text style={styles.footerTotal}>
                  {totalPrice <= 0 ? 'Free' : `₹${totalPrice}`}
                </Text>
                <Text style={styles.footerMeta}>
                  {totalTickets} {totalTickets === 1 ? 'ticket' : 'tickets'} · {totalPeople}{' '}
                  {totalPeople === 1 ? 'person' : 'people'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleContinueFromTickets}
                disabled={totalTickets === 0}
                style={[styles.whiteCtaBtn, totalTickets === 0 && { opacity: 0.45 }]}
                activeOpacity={0.88}
              >
                <Text style={styles.whiteCtaText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Your pace */}
              <Text style={styles.sectionHeading}>Your pace</Text>
              <View style={styles.paceRow}>
                {PACE_OPTIONS.map((opt) => {
                  const active = selectedPace === opt.key;
                  const count =
                    opt.key === 'Chill'
                      ? paceStats.chill
                      : opt.key === 'Steady'
                      ? paceStats.steady
                      : paceStats.push;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setSelectedPace(opt.key)}
                      style={[styles.paceCard, active && styles.paceCardActive]}
                      activeOpacity={0.84}
                    >
                      <Text style={[styles.paceTitle, active && styles.paceTitleActive]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.paceCount, active && styles.paceCountActive]}>
                        {count} going
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.paceLeaderCaption}>
                {PACE_OPTIONS.find((p) => p.key === selectedPace)?.leader}
              </Text>

              {/* Friend Details (Required for every additional person) */}
              {friendDetails.length > 0 && (
                <>
                  <Text style={styles.sectionHeading}>
                    Friends coming with you ({friendDetails.length})
                  </Text>
                  <View style={styles.darkSectionCard}>
                    {friendDetails.map((friend, idx) => (
                      <View
                        key={`friend-${idx}`}
                        style={idx > 0 ? { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' } : undefined}
                      >
                        <Text style={styles.questionLabel}>Friend {idx + 1}</Text>
                        <View style={[styles.inputRow, { marginBottom: 8 }]}>
                          <TextInput
                            value={friend.name}
                            onChangeText={(txt) =>
                              setFriendDetails((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, name: txt } : item))
                              )
                            }
                            placeholder="Full name"
                            placeholderTextColor="rgba(255,255,255,0.42)"
                            style={styles.contactInput}
                          />
                        </View>
                        <View style={styles.inputRow}>
                          <TextInput
                            value={friend.phone}
                            onChangeText={(txt) =>
                              setFriendDetails((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, phone: txt.replace(/\D/g, '').slice(0, 10) } : item
                                )
                              )
                            }
                            placeholder="Phone number (10 digits)"
                            placeholderTextColor="rgba(255,255,255,0.42)"
                            keyboardType="number-pad"
                            maxLength={10}
                            style={styles.contactInput}
                          />
                          {friend.name.trim().length > 0 &&
                            friend.phone.replace(/\D/g, '').length === 10 && (
                              <Ionicons name="checkmark-circle" size={18} color="#6EE7B7" />
                            )}
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {/* Community asks */}
              <Text style={styles.sectionHeading}>{communityName} asks</Text>
              <View style={styles.darkSectionCard}>
                <Text style={styles.questionLabel}>Is this your first session?</Text>
                <View style={styles.yesNoRow}>
                  {(['yes', 'no'] as const).map((val) => {
                    const active = firstSession === val;
                    return (
                      <TouchableOpacity
                        key={val}
                        onPress={() => setFirstSession(val)}
                        style={[styles.yesNoPill, active && styles.yesNoPillActive]}
                        activeOpacity={0.84}
                      >
                        <Text style={[styles.yesNoText, active && styles.yesNoTextActive]}>
                          {val === 'yes' ? 'Yes' : 'No'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.questionLabel, { marginTop: 14 }]}>Emergency contact</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    value={emergencyContact}
                    onChangeText={(txt) => setEmergencyContact(txt.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    placeholderTextColor="rgba(255,255,255,0.42)"
                    keyboardType="number-pad"
                    maxLength={10}
                    style={styles.contactInput}
                  />
                  {emergencyContact.replace(/\D/g, '').length === 10 && (
                    <Ionicons name="checkmark-circle" size={18} color="#6EE7B7" />
                  )}
                </View>

                {hostQuestions.map((q) => {
                  const val = customAnswers[q.key] || '';
                  const setVal = (next: string) =>
                    setCustomAnswers((prev) => ({ ...prev, [q.key]: next }));
                  return (
                    <View key={q.key} style={{ marginTop: 14 }}>
                      <Text style={styles.questionLabel}>
                        {q.question}
                        {q.required ? ' *' : ''}
                      </Text>

                      {q.type === 'boolean' || q.type === 'yes_no' ? (
                        <View style={styles.yesNoRow}>
                          {['Yes', 'No'].map((opt) => {
                            const active = val === opt;
                            return (
                              <TouchableOpacity
                                key={opt}
                                onPress={() => setVal(opt)}
                                style={[styles.yesNoPill, active && styles.yesNoPillActive]}
                                activeOpacity={0.84}
                              >
                                <Text style={[styles.yesNoText, active && styles.yesNoTextActive]}>
                                  {opt}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ) : (q.type === 'choice' || q.type === 'pick_one') && q.options.length > 0 ? (
                        <View style={[styles.yesNoRow, { flexWrap: 'wrap' }]}>
                          {q.options.map((opt: string) => {
                            const active = val === opt;
                            return (
                              <TouchableOpacity
                                key={opt}
                                onPress={() => setVal(opt)}
                                style={[
                                  styles.yesNoPill,
                                  { flex: 0, paddingHorizontal: 14 },
                                  active && styles.yesNoPillActive,
                                ]}
                                activeOpacity={0.84}
                              >
                                <Text style={[styles.yesNoText, active && styles.yesNoTextActive]}>
                                  {opt}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ) : q.type === 'phone' || q.type === 'phone_number' ? (
                        <View style={styles.inputRow}>
                          <TextInput
                            value={val}
                            onChangeText={(txt) => setVal(txt.replace(/\D/g, '').slice(0, 10))}
                            placeholder="10-digit mobile number"
                            placeholderTextColor="rgba(255,255,255,0.42)"
                            keyboardType="number-pad"
                            maxLength={10}
                            style={styles.contactInput}
                          />
                          {val.replace(/\D/g, '').length === 10 && (
                            <Ionicons name="checkmark-circle" size={18} color="#6EE7B7" />
                          )}
                        </View>
                      ) : (
                        <View style={styles.inputRow}>
                          <TextInput
                            value={val}
                            onChangeText={setVal}
                            placeholder="Type your answer"
                            placeholderTextColor="rgba(255,255,255,0.42)"
                            style={styles.contactInput}
                          />
                          {val.trim().length > 0 && (
                            <Ionicons name="checkmark-circle" size={18} color="#6EE7B7" />
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* The waiver */}
              <Text style={styles.sectionHeading}>The waiver</Text>
              <View style={styles.waiverCard}>
                <Text style={styles.waiverCopy}>
                  I understand running and group sessions carry physical risk. I&apos;ll listen to my body, follow the crew leads, and respect other participants.
                </Text>
                <TouchableOpacity onPress={() => setShowWaiverModal(true)}>
                  <Text style={styles.readAllLink}>Read all of it</Text>
                </TouchableOpacity>

                <View style={styles.sigPadWrap} {...panResponder.panHandlers}>
                  <Svg width="100%" height="100%">
                    {signaturePaths.map((d, i) => (
                      <Path
                        key={i}
                        d={d}
                        stroke="#0A0A0B"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    ))}
                    {Boolean(currentPath) && (
                      <Path
                        d={currentPath}
                        stroke="#0A0A0B"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    )}
                  </Svg>
                  {!hasSignature && !currentPath && (
                    <Text style={styles.sigPlaceholder}>Sign here with your finger</Text>
                  )}
                </View>

                <View style={styles.waiverFooterRow}>
                  {hasSignature ? (
                    <Text style={styles.signedText}>✓ Signed by {signerName}</Text>
                  ) : (
                    <Text style={styles.unsignedText}>Signature required</Text>
                  )}
                  <TouchableOpacity
                    onPress={() => {
                      setSignaturePaths([]);
                      setCurrentPath('');
                      currentPathRef.current = '';
                    }}
                  >
                    <Text style={styles.clearSigLink}>Clear</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Your tickets summary */}
              <Text style={styles.sectionHeading}>Your tickets</Text>
              <View style={styles.darkSectionCard}>
                {selectedItems.map(({ tier, qty }) => (
                  <View key={tier.id} style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      {qty} × {tier.name}
                    </Text>
                    <Text style={styles.summaryValue}>
                      {tier.price * qty <= 0 ? 'Free' : `₹${tier.price * qty}`}
                    </Text>
                  </View>
                ))}
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryTotalLabel}>Total, all in</Text>
                  <Text style={styles.summaryTotalValue}>
                    {totalPrice <= 0 ? 'Free' : `₹${totalPrice}`}
                  </Text>
                </View>
                <Text style={styles.refundPolicy}>
                  {event?.refundPolicy || 'Full refund up to 24 hours before the start.'}
                </Text>
              </View>
            </ScrollView>

            <View style={styles.stickyFooter}>
              <View style={styles.paymentSelector}>
                <Text style={styles.footerTotal}>
                  {totalPrice <= 0 ? 'Free' : `₹${totalPrice}`}
                </Text>
                <Text style={styles.footerMeta}>
                  {totalPrice > 0 ? 'Secured by Razorpay' : 'No payment required'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleCompleteBooking}
                disabled={isSubmitting}
                style={styles.whiteCtaBtn}
                activeOpacity={0.88}
              >
                <Text style={styles.whiteCtaText}>{ctaLabel}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </SafeAreaView>

      {/* Full Waiver Modal */}
      <Modal
        visible={showWaiverModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowWaiverModal(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.flexOne} onPress={() => setShowWaiverModal(false)} />
          <View style={styles.paymentSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetHeading}>Event Waiver</Text>
            <ScrollView style={{ maxHeight: 280 }}>
              <Text style={styles.fullWaiverBody}>
                By signing this waiver for {event?.title || 'this event'}, I confirm that I am physically fit to participate, assume all risks associated with outdoor/group activity, agree to follow instructions from {communityName} hosts and pacers, and consent to emergency medical care if required. I also agree to abide by the community code of conduct and flash album privacy rules.
              </Text>
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowWaiverModal(false)}
              style={[styles.whiteCtaBtn, { width: '100%', marginTop: 16 }]}
            >
              <Text style={styles.whiteCtaText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  root: { flex: 1, backgroundColor: '#0C1719' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 12,
  },
  glassCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(13,25,27,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarMid: { flex: 1 },
  topBarTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  topBarSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
  },
  topMiniPoster: {
    width: 38,
    height: 38,
    borderRadius: 10,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 120,
  },
  mainHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#FFFFFF',
    marginTop: 6,
  },
  mainSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.74)',
    marginTop: 4,
    marginBottom: 18,
  },
  tierList: { gap: 12 },
  tierCard: {
    backgroundColor: 'rgba(13,25,27,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 20,
    padding: 16,
  },
  tierCardSelected: {
    backgroundColor: '#F5F4F0',
    borderColor: '#F5F4F0',
  },
  tierTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tierName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
  },
  tierNameSelected: { color: '#0A0A0B' },
  tierDesc: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 2,
  },
  tierDescSelected: { color: '#5A5954' },
  tierPrice: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  tierPriceSelected: { color: '#0A0A0B' },
  tierBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  badgesRow: { flexDirection: 'row', gap: 6 },
  metaPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaPillSelected: { backgroundColor: '#E5E3DC' },
  metaPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  metaPillTextSelected: { color: '#2B2B27' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5E3DC',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 10,
  },
  stepperBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperQty: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
    minWidth: 16,
    textAlign: 'center',
  },
  addCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 10,
  },
  paceRow: { flexDirection: 'row', gap: 8 },
  paceCard: {
    flex: 1,
    backgroundColor: 'rgba(13,25,27,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  paceCardActive: {
    backgroundColor: '#F5F4F0',
    borderColor: '#F5F4F0',
  },
  paceTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  paceTitleActive: { color: '#0A0A0B' },
  paceCount: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.68)',
    marginTop: 2,
  },
  paceCountActive: { color: '#5A5954' },
  paceLeaderCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 8,
  },
  darkSectionCard: {
    backgroundColor: 'rgba(13,25,27,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 18,
    padding: 14,
  },
  questionLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  yesNoRow: { flexDirection: 'row', gap: 10 },
  yesNoPill: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  yesNoPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  yesNoText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  yesNoTextActive: { color: '#0A0A0B' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  contactInput: {
    flex: 1,
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
  },
  waiverCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 20,
    padding: 16,
  },
  waiverCopy: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#3A3A36',
  },
  readAllLink: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#0A0A0B',
    textDecorationLine: 'underline',
    marginTop: 6,
    marginBottom: 12,
  },
  sigPadWrap: {
    height: 112,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8D6CE',
    overflow: 'hidden',
    position: 'relative',
  },
  sigPlaceholder: {
    position: 'absolute',
    alignSelf: 'center',
    top: 44,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#9C9A92',
  },
  waiverFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  signedText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#0F7A4D',
  },
  unsignedText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#7A7973',
  },
  clearSigLink: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#0A0A0B',
    textDecorationLine: 'underline',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.82)',
  },
  summaryValue: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginVertical: 8,
  },
  summaryTotalLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  summaryTotalValue: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
  },
  refundPolicy: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.62)',
    marginTop: 8,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(12,23,25,0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerTotal: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  footerMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
  },
  paymentSelector: { justifyContent: 'center' },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  whiteCtaBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 22,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteCtaText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#0A0A0B',
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  miniHoldCard: {
    width: 196,
    borderRadius: 22,
    backgroundColor: '#F5F4F0',
    overflow: 'hidden',
    marginBottom: 22,
    position: 'relative',
  },
  miniHoldPoster: { width: '100%', height: 150 },
  miniHoldBody: { padding: 12 },
  miniHoldTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 18,
    color: '#0A0A0B',
  },
  miniHoldMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#6A6963',
    marginTop: 2,
  },
  heldCheckOverlay: {
    position: 'absolute',
    top: 56,
    alignSelf: 'center',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payingPosterFrame: {
    width: 196,
    height: 230,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payingPosterImg: { width: '100%', height: '100%' },
  paidCheckCircle: {
    position: 'absolute',
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBigHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  stageSubCopy: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    marginTop: 6,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  paymentSheet: {
    backgroundColor: '#14181C',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A404A',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#1D2228',
    marginBottom: 8,
  },
  methodOptionActive: {
    backgroundColor: '#FFFFFF',
  },
  methodOptionText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  fullWaiverBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: '#CFD4DC',
  },
});
