import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS, maskAccount } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPayoutSlip } from './HostUI';

export interface PayoutItem {
  id: string;
  dateLabel: string;
  description: string;
  amount: number;
}

export interface HostPayoutsScreenProps {
  onBack: () => void;
  nextPayoutDate?: string;
  nextPayoutAmount?: number;
  bankName?: string;
  accountLast4?: string;
  paidOutItems?: PayoutItem[];
  ticketsSoldGross?: number;
  platformFee?: number;
  refunds?: number;
  netEarnings?: number;
}

export const HostPayoutsScreen: React.FC<HostPayoutsScreenProps> = ({
  onBack,
  nextPayoutDate = 'Next Monday',
  nextPayoutAmount = 0,
  bankName = '',
  accountLast4 = '',
  paidOutItems = [],
  ticketsSoldGross = 0,
  platformFee = 0,
  refunds = 0,
  netEarnings = 0,
}) => {
  const bankLine = accountLast4
    ? maskAccount(accountLast4, bankName || 'Bank')
    : bankName
    ? bankName
    : 'No bank account linked yet';

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onBack={onBack} title="Payouts" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Paper Payout Balance Card */}
          <HostPayoutSlip stampLabel="WEEKLY" stampColor={HOST_COLORS.black}>
            <Text style={styles.balanceLabel}>Next payout · {nextPayoutDate}</Text>
            <Text style={styles.balanceAmount}>
              ₹{nextPayoutAmount.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.balanceBank}>{bankLine}</Text>
          </HostPayoutSlip>

          {/* Breakdown */}
          <View style={styles.breakdownCard}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Tickets sold</Text>
              <Text style={styles.breakdownValue}>₹{ticketsSoldGross.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>altcrew fee (8%)</Text>
              <Text style={styles.breakdownValue}>- ₹{platformFee.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Refunds</Text>
              <Text style={styles.breakdownValue}>₹{refunds.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.breakdownDivider} />
            <View style={[styles.breakdownRow, { marginBottom: 0 }]}>
              <Text style={styles.breakdownLabelBold}>You get</Text>
              <Text style={styles.breakdownValueBold}>₹{netEarnings.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <Text style={styles.sectionHeading}>Paid out</Text>
          <View style={styles.historyCard}>
            {paidOutItems.length === 0 ? (
              <View style={styles.payoutRow}>
                <View style={styles.bankIconCircle}>
                  <Ionicons name="business-outline" size={18} color={HOST_COLORS.paper} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payoutDate}>No payouts yet</Text>
                  <Text style={styles.payoutDesc}>
                    Weekly payouts appear here once settled
                  </Text>
                </View>
              </View>
            ) : (
              paidOutItems.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <View style={styles.divider} />}
                  <View style={styles.payoutRow}>
                    <View style={styles.bankIconCircle}>
                      <Ionicons name="business-outline" size={18} color={HOST_COLORS.paper} />
                    </View>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.payoutDate}>{item.dateLabel}</Text>
                      <Text style={styles.payoutDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>
                    <Text style={styles.payoutAmount}>
                      ₹{item.amount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </React.Fragment>
              ))
            )}
          </View>

          <Text style={styles.footerNote}>
            Money from tickets lands every Monday for the week before.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 30 },
  balanceLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
  },
  balanceAmount: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 44,
    lineHeight: 50,
    color: HOST_COLORS.black,
    marginTop: 6,
  },
  balanceBank: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 4,
  },
  breakdownCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    padding: 18,
    marginTop: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  breakdownLabel: { fontFamily: HOST_FONTS.regular, fontSize: 14, color: HOST_COLORS.grey },
  breakdownValue: { fontFamily: HOST_FONTS.bold, fontSize: 14, color: HOST_COLORS.paper },
  breakdownDivider: { height: 1, backgroundColor: HOST_COLORS.dividerOnDark, marginVertical: 10 },
  breakdownLabelBold: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.paper },
  breakdownValueBold: { fontFamily: HOST_FONTS.bold, fontSize: 16, color: HOST_COLORS.paper },
  sectionHeading: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.paper,
    marginTop: 22,
    marginBottom: 10,
  },
  historyCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  payoutRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  bankIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2A2B2F',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  payoutDate: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  payoutDesc: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  payoutAmount: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  divider: { height: 1, backgroundColor: HOST_COLORS.dividerOnDark },
  footerNote: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    marginTop: 12,
    paddingHorizontal: 2,
  },
});
