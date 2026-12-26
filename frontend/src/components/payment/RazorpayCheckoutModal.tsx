import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface RazorpayModalProps {
  visible: boolean;
  amount: number;
  eventTitle: string;
  isProcessing?: boolean;
  onContinue: () => void;
  onDismiss: () => void;
}

export const RazorpayCheckoutModal: React.FC<RazorpayModalProps> = ({
  visible,
  amount,
  eventTitle,
  isProcessing = false,
  onContinue,
  onDismiss,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <TouchableOpacity
          accessibilityLabel="Close checkout"
          onPress={onDismiss}
          style={styles.closeButton}
          disabled={isProcessing}
        >
          <Ionicons name="close" size={22} color="#08090C" />
        </TouchableOpacity>

        <View style={styles.secureIcon}>
          <Ionicons name="lock-closed" size={24} color="#FF5500" />
        </View>
        <Text style={styles.title}>SECURE CHECKOUT</Text>
        <Text style={styles.subtitle} numberOfLines={2}>{eventTitle}</Text>
        <Text style={styles.amount}>₹{amount.toLocaleString('en-IN')}</Text>

        <View style={styles.providerRow}>
          <Ionicons name="shield-checkmark" size={18} color="#15803D" />
          <Text style={styles.providerText}>Payment processed securely by Razorpay</Text>
        </View>
        <View style={styles.paymentMethods}>
          <Text style={styles.paymentMethod}>UPI · Google Pay where available</Text>
          <Text style={styles.paymentMethod}>Credit/debit cards</Text>
          <Text style={styles.paymentMethod}>Netbanking</Text>
        </View>
        <Text style={styles.hint}>
          Available methods depend on your device and Razorpay account. Your ticket and scannable entry QR appear after payment is verified.
        </Text>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={onContinue}
          disabled={isProcessing}
          activeOpacity={0.85}
          style={[styles.payButton, isProcessing && styles.payButtonDisabled]}
        >
          {isProcessing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.payButtonText}>CONTINUE TO RAZORPAY</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 9, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFF2DC',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#08090C',
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 24,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secureIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    color: '#08090C',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  subtitle: {
    color: '#5F5B54',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  amount: {
    color: '#FF5500',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 14,
    marginBottom: 14,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  providerText: {
    color: '#08090C',
    fontSize: 12,
    fontWeight: '800',
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  paymentMethod: {
    overflow: 'hidden',
    color: '#08090C',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
    fontSize: 10,
    fontWeight: '800',
  },
  hint: {
    color: '#5F5B54',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  payButton: {
    width: '100%',
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#08090C',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  payButtonDisabled: {
    opacity: 0.65,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
});
