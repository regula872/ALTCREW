import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface HowAltCrewWorksModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToScreen: (screenId: string) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type FlowTab = 'ATHLETE' | 'HOST' | 'STAFF';

export const HowAltCrewWorksModal: React.FC<HowAltCrewWorksModalProps> = ({
  visible,
  onClose,
  onNavigateToScreen,
}) => {
  const [activeTab, setActiveTab] = useState<FlowTab>('ATHLETE');

  const athleteSteps = [
    {
      step: '01',
      title: 'Find Your Crew & Pace',
      desc: 'Browse local weekend runs, rides, and treks. Join PacePals to run with peers at your conversational speed—from Chatty (7:30+ min/km) to Quick (under 5:00).',
      icon: 'compass-outline',
      highlight: 'Every pace is celebrated. Beginner is never an option.',
    },
    {
      step: '02',
      title: 'One-Tap Check-In & Waiver',
      desc: 'Your ticket pass works 100% offline at remote lake gates. Tap once to digitally sign the Smart Waiver v3—no paperwork or queuing.',
      icon: 'shield-checkmark-outline',
      highlight: 'Offline encrypted passes work with zero mobile reception.',
    },
    {
      step: '03',
      title: 'Relive in the 24h Flash Album',
      desc: 'After the run, a crowdsourced photo vault opens for 24 hours. Download community snaps and manage your privacy with one-tap athlete moderation.',
      icon: 'images-outline',
      highlight: 'Track running shoe cushion health in your digital Shoe Locker.',
    },
  ];

  const hostSteps = [
    {
      step: '01',
      title: 'Create Weekly Sessions in 60s',
      desc: 'Set meeting points, pace leads, capacity limits, and tier pricing (Free, Regular ₹199, Run + Breakfast ₹349). Recurrence is fully automated.',
      icon: 'calendar-outline',
      highlight: 'Define effort levels without labelling people.',
    },
    {
      step: '02',
      title: 'Live Gate Scanner & Hand Check-In',
      desc: 'On event morning, admit athletes via the QR scanner or tap names by hand. Attendance queues offline and syncs when back online.',
      icon: 'scan-outline',
      highlight: '15/19 real-time meter tracks every runner.',
    },
    {
      step: '03',
      title: 'Instant Recaps & Automated Payouts',
      desc: 'Conclude check-ins to generate attendance analytics by pace category, export CSV and WhatsApp broadcast lists, and receive Razorpay payouts.',
      icon: 'trending-up-outline',
      highlight: 'Payouts arrive straight to your verified bank account.',
    },
  ];

  const staffSteps = [
    {
      step: '01',
      title: 'Unified Athlete Support Queue',
      desc: 'Search athletes by phone number or ID. Monitor open tickets, app crashes, and payment webhook discrepancies in real time.',
      icon: 'headset-outline',
      highlight: 'Staff and Admin exclusive queue view.',
    },
    {
      step: '02',
      title: '1-Tap Ticket Issue & Razorpay Refunds',
      desc: 'Fix webhook failures on the spot: manually issue missing tickets or trigger instant Razorpay refunds directly from the athlete profile.',
      icon: 'card-outline',
      highlight: 'Pastel pink alert banners highlight unissued captured payments.',
    },
    {
      step: '03',
      title: 'Immutable System Audit Trail',
      desc: 'Every single admin action is automatically logged: who, what, when, before, and after—ensuring full transparency and data integrity.',
      icon: 'list-outline',
      highlight: 'Full event history, check-in timestamps, and signed waiver audits.',
    },
  ];

  const currentSteps =
    activeTab === 'ATHLETE'
      ? athleteSteps
      : activeTab === 'HOST'
      ? hostSteps
      : staffSteps;

  const handleStartFlow = () => {
    onClose();
    if (activeTab === 'ATHLETE') {
      onNavigateToScreen('04_discover');
    } else if (activeTab === 'HOST') {
      onNavigateToScreen('host_welcome');
    } else {
      onNavigateToScreen('04_discover');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerSuper}>ALTCREW APP GUIDE</Text>
              <Text style={styles.headerTitle}>HOW IT WORKS</Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={20} color="#08090C" />
            </TouchableOpacity>
          </View>

          {/* Persona Segmented Tabs: ATHLETE | HOST | STAFF */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              onPress={() => setActiveTab('ATHLETE')}
              style={[styles.tabItem, activeTab === 'ATHLETE' && styles.tabItemActive]}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'ATHLETE' && styles.tabTextActive,
                ]}
              >
                ATHLETE
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('HOST')}
              style={[styles.tabItem, activeTab === 'HOST' && styles.tabItemActive]}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'HOST' && styles.tabTextActive,
                ]}
              >
                HOST / CREW
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('STAFF')}
              style={[styles.tabItem, activeTab === 'STAFF' && styles.tabItemActive]}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'STAFF' && styles.tabTextActive,
                ]}
              >
                ADMIN / STAFF
              </Text>
            </TouchableOpacity>
          </View>

          {/* 3 Step Cards ScrollView */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.stepsScroll}
          >
            {currentSteps.map((item) => (
              <View key={item.step} style={styles.stepCard}>
                <View style={styles.stepCardHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepNumber}>{item.step}</Text>
                  </View>
                  <Ionicons name={item.icon as any} size={22} color="#FF5500" />
                  <Text style={styles.stepTitle}>{item.title}</Text>
                </View>

                <Text style={styles.stepDesc}>{item.desc}</Text>

                <View style={styles.highlightRow}>
                  <Ionicons name="flash" size={12} color="#FF5500" />
                  <Text style={styles.highlightText}>{item.highlight}</Text>
                </View>
              </View>
            ))}

            {/* Quick Action CTA */}
            <TouchableOpacity
              onPress={handleStartFlow}
              style={styles.actionBtn}
              activeOpacity={0.88}
            >
              <Text style={styles.actionBtnText}>
                {activeTab === 'ATHLETE'
                  ? 'EXPLORE AS ATHLETE  →'
                  : activeTab === 'HOST'
                  ? 'LAUNCH HOST MODE  →'
                  : 'OPEN STAFF CONSOLE  →'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#08090C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: '#3F3F46',
    maxHeight: '90%',
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: '#27272A',
  },
  headerSuper: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FF5500',
    letterSpacing: 1,
    fontFamily: 'sans-serif-condensed',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFF2DC',
    letterSpacing: -0.5,
    fontFamily: 'sans-serif-condensed',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#18181B',
    borderRadius: 22,
    padding: 3,
    marginBottom: 16,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
  },
  tabItemActive: {
    backgroundColor: '#FF5500',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#A1A1AA',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  tabTextActive: {
    color: '#08090C',
  },
  stepsScroll: {
    paddingBottom: 32,
    gap: 12,
  },
  stepCard: {
    backgroundColor: '#FFF2DC',
    borderRadius: 18,
    padding: 16,
  },
  stepCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stepBadge: {
    backgroundColor: '#08090C',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.2,
    flex: 1,
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: '#27272A',
    fontWeight: '500',
    marginBottom: 10,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3E8D2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  highlightText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#08090C',
    flex: 1,
  },
  actionBtn: {
    backgroundColor: '#FF5500',
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
});
