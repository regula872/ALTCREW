import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { TicketTypeOption } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface TicketTypeSelectorProps {
  ticketTypes: TicketTypeOption[];
  selectedTypeId: string;
  onSelectType: (type: TicketTypeOption) => void;
}

export const TicketTypeSelector: React.FC<TicketTypeSelectorProps> = ({
  ticketTypes,
  selectedTypeId,
  onSelectType,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Choose Ticket</Text>
      <Text style={styles.subtitle}>Select your entry tier for this event</Text>

      <View style={styles.list}>
        {ticketTypes.map(ticket => {
          const isSelected = ticket.id === selectedTypeId;
          const isSoldOut = ticket.availableQuantity <= 0;

          return (
            <TouchableOpacity
              key={ticket.id}
              disabled={isSoldOut}
              activeOpacity={0.8}
              onPress={() => onSelectType(ticket)}
              style={[
                styles.ticketItem,
                isSelected && styles.ticketItemSelected,
                isSoldOut && styles.ticketItemSoldOut,
              ]}
            >
              <View style={styles.leftInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, isSelected && styles.nameSelected]}>
                    {ticket.name}
                  </Text>
                  {ticket.price === 0 && (
                    <View style={styles.freeBadge}>
                      <Text style={styles.freeText}>FREE</Text>
                    </View>
                  )}
                </View>

                {ticket.description && (
                  <Text style={styles.description}>{ticket.description}</Text>
                )}

                <Text style={styles.availability}>
                  {isSoldOut ? 'Sold Out' : `${ticket.availableQuantity} spots remaining`}
                </Text>
              </View>

              <View style={styles.priceContainer}>
                <Text style={[styles.price, isSelected && styles.priceSelected]}>
                  {ticket.price === 0 ? '₹0' : `₹${ticket.price}`}
                </Text>

                <View
                  style={[
                    styles.radioCircle,
                    isSelected && styles.radioCircleSelected,
                  ]}
                >
                  {isSelected && (
                    <Ionicons name="checkmark" size={14} color={colors.textInverse} />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 14,
  },
  list: {
    gap: 10,
  },
  ticketItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  ticketItemSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 229, 153, 0.06)',
  },
  ticketItemSoldOut: {
    opacity: 0.4,
  },
  leftInfo: {
    flex: 1,
    marginRight: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  nameSelected: {
    color: colors.primary,
  },
  freeBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  freeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
  },
  description: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  availability: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
  },
  priceContainer: {
    alignItems: 'flex-end',
    gap: 10,
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  priceSelected: {
    color: colors.primary,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
});
