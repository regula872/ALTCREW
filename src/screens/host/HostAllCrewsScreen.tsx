import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Community } from '../../types';
import { resolveEventCoverSource } from '../../services/apiClient';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader } from './HostUI';
import { AnimatedStagger } from '../../components/common/Motion';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface HostAllCrewsScreenProps {
  crews?: Community[];
  events?: AltEvent[];
  onBack: () => void;
  onSelectEvent?: (event: AltEvent) => void;
  onSelectCrew?: (crewId: string) => void;
}

export const HostAllCrewsScreen: React.FC<HostAllCrewsScreenProps> = ({
  crews = [],
  events = [],
  onBack,
  onSelectEvent,
  onSelectCrew,
}) => {
  const activeEvents = events.filter(
    (e) => e.status !== 'cancelled' && e.status !== 'completed'
  );

  const crewEarnings = crews.map((crew) => {
    const crewEvents = activeEvents.filter(
      (e) => e.communityId === crew.id || (e.communityName || '').toLowerCase() === crew.name.toLowerCase()
    );
    const amount = crewEvents.reduce(
      (sum, e) => sum + (e.attendeeCount || 0) * (e.eventPrice || 0),
      0
    );
    return { id: crew.id, name: crew.name, amount, eventCount: crewEvents.length };
  });

  const totalMonth = crewEarnings.reduce((sum, c) => sum + c.amount, 0);

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onBack={onBack} title="All crews together" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionHeading}>Coming up</Text>

          {activeEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No upcoming events</Text>
              <Text style={styles.emptySub}>Events across all your crews will appear here.</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {activeEvents.map((evt, idx) => (
                <AnimatedStagger key={evt.id} index={idx}>
                  <TouchableOpacity
                    style={styles.eventCard}
                    onPress={() => onSelectEvent?.(evt)}
                    activeOpacity={0.86}
                  >
                    <Image
                      source={resolveEventCoverSource(
                        evt.coverImage,
                        DiscoverPoster1,
                        evt.coverPageSettings?.coverTheme
                      )}
                      style={styles.poster}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eventCrew}>{evt.communityName || 'Crew'}</Text>
                      <Text style={styles.eventTitle} numberOfLines={1}>
                        {evt.title}
                      </Text>
                      <Text style={styles.eventMeta}>
                        {evt.dateDisplay || evt.date} · {evt.time}
                      </Text>
                      <Text style={styles.eventBooked}>
                        {evt.attendeeCount || 0} of {evt.capacity || 0} booked
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyOnPaper} />
                  </TouchableOpacity>
                </AnimatedStagger>
              ))}
            </View>
          )}

          <Text style={[styles.sectionHeading, { marginTop: 26 }]}>Money this month</Text>

          <View style={styles.moneyCard}>
            {crewEarnings.map((row, idx) => (
              <React.Fragment key={row.id}>
                {idx > 0 && <View style={styles.divider} />}
                <TouchableOpacity
                  style={styles.moneyRow}
                  onPress={() => onSelectCrew?.(row.id)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.moneyCrew}>{row.name}</Text>
                    <Text style={styles.moneySub}>
                      {row.eventCount} {row.eventCount === 1 ? 'event' : 'events'}
                    </Text>
                  </View>
                  <Text style={styles.moneyAmt}>₹{row.amount.toLocaleString('en-IN')}</Text>
                </TouchableOpacity>
              </React.Fragment>
            ))}

            {crewEarnings.length > 0 && <View style={styles.totalDivider} />}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmt}>₹{totalMonth.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <Text style={styles.footnote}>
            Paid weekly via Razorpay to your verified bank account. Each crew&apos;s balance stays tracked separately.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28 },
  sectionHeading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 28,
    color: HOST_COLORS.paper,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    padding: 20,
  },
  emptyTitle: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.paper },
  emptySub: { fontFamily: HOST_FONTS.regular, fontSize: 13, color: HOST_COLORS.grey, marginTop: 4 },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    padding: 12,
  },
  poster: { width: 64, height: 76, borderRadius: 12, backgroundColor: HOST_COLORS.black },
  eventCrew: { fontFamily: HOST_FONTS.bold, fontSize: 11, color: HOST_COLORS.greyOnPaper, textTransform: 'uppercase' },
  eventTitle: { fontFamily: HOST_FONTS.bold, fontSize: 15.5, color: HOST_COLORS.black, marginTop: 1 },
  eventMeta: { fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.greyOnPaper, marginTop: 2 },
  eventBooked: { fontFamily: HOST_FONTS.semibold, fontSize: 12, color: HOST_COLORS.black, marginTop: 3 },
  moneyCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  moneyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  moneyCrew: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.paper },
  moneySub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  moneyAmt: { fontFamily: HOST_FONTS.bold, fontSize: 15.5, color: HOST_COLORS.paper },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  totalDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 4 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  totalLabel: { fontFamily: HOST_FONTS.bold, fontSize: 15.5, color: HOST_COLORS.paper },
  totalAmt: { fontFamily: HOST_FONTS.heading, fontSize: 28, color: HOST_COLORS.paper },
  footnote: { fontFamily: HOST_FONTS.regular, fontSize: 12, lineHeight: 17, color: HOST_COLORS.greyDim, marginTop: 12 },
});
