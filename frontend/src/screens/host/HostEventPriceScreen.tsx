import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton, HostTicketStubCard } from './HostUI';
import { EventBuilderHeader } from './EventBuilderHeader';
import { BulkDiscountRule } from '../../types';

export type PriceType = 'FREE' | 'PAID' | 'DONATION';
export type DiscountType = 'percentage' | 'flat';
export type PaymentGatewayType = 'razorpay' | 'direct_upi';
export type FeePayerType = 'host' | 'buyer';

export interface EventPriceData {
  priceType: PriceType;
  price: number;
  originalPrice?: number;
  discountEnabled?: boolean;
  discountType?: DiscountType;
  discountValue?: number;
  bulkDiscounts?: BulkDiscountRule[];
  capacity: number;
  gateway?: PaymentGatewayType;
  feePayer?: FeePayerType;
}

export interface HostEventPriceScreenProps {
  initialPriceType?: PriceType;
  initialPrice?: number;
  initialOriginalPrice?: number;
  initialDiscountEnabled?: boolean;
  initialDiscountType?: DiscountType;
  initialDiscountValue?: number;
  initialBulkDiscounts?: BulkDiscountRule[];
  initialCapacity?: number;
  initialGateway?: PaymentGatewayType;
  initialFeePayer?: FeePayerType;
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (data: EventPriceData) => void;
  onQuickPublish?: (data: EventPriceData) => void;
  onSetupPayments?: () => void;
  paymentStatus?: 'not_setup' | 'checking' | 'verified' | 'mismatch';
}

interface StubTemplate {
  id: string;
  label: string;
  priceType: PriceType;
  price: number;
  capacity: number;
  note: string;
}

const TEMPLATES: StubTemplate[] = [
  { id: 'free', label: 'Free RSVP', priceType: 'FREE', price: 0, capacity: 40, note: 'Open to everyone' },
  { id: 'paid', label: 'Standard ticket', priceType: 'PAID', price: 299, capacity: 30, note: 'You keep ₹275 after fee' },
  { id: 'pwyw', label: 'Pay what you want', priceType: 'DONATION', price: 199, capacity: 30, note: 'Suggested contribution' },
];

export const HostEventPriceScreen: React.FC<HostEventPriceScreenProps> = ({
  initialPriceType = 'FREE',
  initialPrice = 0,
  initialOriginalPrice,
  initialDiscountEnabled = false,
  initialDiscountType = 'percentage',
  initialDiscountValue = 0,
  initialBulkDiscounts = [],
  initialCapacity = 30,
  initialGateway = 'razorpay',
  initialFeePayer = 'host',
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  onSetupPayments,
  paymentStatus = 'not_setup',
}) => {
  const [priceType, setPriceType] = useState<PriceType>(initialPriceType || 'FREE');
  const [priceStr, setPriceStr] = useState(
    String(initialOriginalPrice || initialPrice || 0)
  );
  const [capacity, setCapacity] = useState(Math.max(1, initialCapacity || 30));
  const [capacityStr, setCapacityStr] = useState(String(Math.max(1, initialCapacity || 30)));
  const [editOpen, setEditOpen] = useState(false);

  const numericPrice = priceType === 'FREE' ? 0 : Math.max(0, parseInt(priceStr.replace(/\D/g, ''), 10) || 0);
  const netYouGet = Math.round(numericPrice * 0.92);

  const activeTitle =
    priceType === 'FREE'
      ? 'Free RSVP'
      : priceType === 'DONATION'
      ? 'Pay what you want'
      : 'Standard ticket';

  const applyTemplate = (tpl: StubTemplate) => {
    setPriceType(tpl.priceType);
    setPriceStr(String(tpl.price));
    setCapacity(tpl.capacity);
    setCapacityStr(String(tpl.capacity));
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <EventBuilderHeader
          currentStep={7}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>Tickets & price</Text>
          <Text style={styles.subtitle}>Tap the stub to edit price or spots.</Text>

          {/* Active Paper HostTicketStubCard */}
          <HostTicketStubCard
            onPress={() => setEditOpen(true)}
            left={
              <View>
                <Text style={styles.stubTitle}>{activeTitle}</Text>
                <Text style={styles.stubMeta}>
                  {capacity} spots · {priceType === 'FREE' ? 'Free entry' : `You get ₹${netYouGet}`}
                </Text>
              </View>
            }
            right={
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.stubPrice}>
                  {priceType === 'FREE' ? 'FREE' : `₹${numericPrice}`}
                </Text>
                <Text style={styles.stubEdit}>Edit</Text>
              </View>
            }
          />

          {/* Dashed template list */}
          <Text style={styles.sectionLabel}>Quick templates</Text>
          <View style={{ gap: 10 }}>
            {TEMPLATES.map((tpl) => {
              const isSelected = tpl.priceType === priceType;
              return (
                <TouchableOpacity
                  key={tpl.id}
                  style={[styles.templateBtn, isSelected && styles.templateBtnSelected]}
                  onPress={() => applyTemplate(tpl)}
                  activeOpacity={0.84}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.templateTitle}>{tpl.label}</Text>
                    <Text style={styles.templateNote}>{tpl.note}</Text>
                  </View>
                  <Ionicons
                    name={isSelected ? 'checkmark-circle' : 'add-circle-outline'}
                    size={22}
                    color={isSelected ? HOST_COLORS.success : HOST_COLORS.grey}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {priceType !== 'FREE' && paymentStatus !== 'verified' && (
            <TouchableOpacity onPress={onSetupPayments} style={styles.noticeRow} activeOpacity={0.8}>
              <Ionicons name="warning-outline" size={16} color={HOST_COLORS.errorOnBlack} />
              <Text style={styles.noticeText}>
                Set up payouts to receive ticket money. You can still publish now.
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Next"
            variant="paper"
            onPress={() =>
              onNext({
                priceType,
                price: numericPrice,
                originalPrice: numericPrice,
                discountEnabled: initialDiscountEnabled,
                discountType: initialDiscountType,
                discountValue: initialDiscountValue,
                bulkDiscounts: initialBulkDiscounts,
                capacity,
                gateway: initialGateway,
                feePayer: initialFeePayer,
              })
            }
          />
        </View>
      </SafeAreaView>

      {/* Edit Sheet */}
      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setEditOpen(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Edit ticket</Text>

            {priceType !== 'FREE' && (
              <>
                <Text style={styles.inputLabel}>Price (₹)</Text>
                <TextInput
                  style={styles.sheetInput}
                  value={priceStr}
                  onChangeText={(t) => setPriceStr(t.replace(/\D/g, ''))}
                  keyboardType="numeric"
                  placeholder="299"
                  placeholderTextColor={HOST_COLORS.greyDim}
                />
              </>
            )}

            <Text style={styles.inputLabel}>Total spots</Text>
            <TextInput
              style={styles.sheetInput}
              value={capacityStr}
              onChangeText={(t) => {
                const digits = t.replace(/\D/g, '');
                setCapacityStr(digits);
                const parsed = parseInt(digits, 10);
                if (parsed >= 1) setCapacity(Math.min(500, parsed));
              }}
              keyboardType="number-pad"
              placeholder="30"
              placeholderTextColor={HOST_COLORS.greyDim}
            />

            <HostPillButton
              label="Save ticket"
              variant="paper"
              onPress={() => setEditOpen(false)}
              style={{ marginTop: 18 }}
            />
          </View>
        </View>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 20,
  },
  stubTitle: { fontFamily: HOST_FONTS.heading, fontSize: 22, color: HOST_COLORS.black },
  stubMeta: { fontFamily: HOST_FONTS.medium, fontSize: 12.5, color: HOST_COLORS.greyOnPaper, marginTop: 2 },
  stubPrice: { fontFamily: HOST_FONTS.heading, fontSize: 24, color: HOST_COLORS.black },
  stubEdit: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 11.5,
    color: HOST_COLORS.greyOnPaper,
    textDecorationLine: 'underline',
  },
  sectionLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.grey,
    marginTop: 24,
    marginBottom: 10,
  },
  templateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  templateBtnSelected: {
    borderStyle: 'solid',
    borderColor: HOST_COLORS.paper,
    backgroundColor: HOST_COLORS.card,
  },
  templateTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  templateNote: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    backgroundColor: HOST_COLORS.card,
    borderRadius: 14,
    padding: 12,
  },
  noticeText: { flex: 1, fontFamily: HOST_FONTS.medium, fontSize: 12.5, color: HOST_COLORS.errorOnBlack },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheetCard: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontFamily: HOST_FONTS.heading, fontSize: 24, color: HOST_COLORS.paper, marginBottom: 8 },
  inputLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 12,
    marginBottom: 6,
  },
  sheetInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    fontFamily: HOST_FONTS.bold,
    fontSize: 16,
    color: HOST_COLORS.paper,
  },
});
