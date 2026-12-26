import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  Switch,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface HostEventWaiverScreenProps {
  initialMode?: 'use_ours' | 'upload_own';
  initialEmergencyContact?: boolean;
  initialUseForAllEvents?: boolean;
  initialUnder18Parent?: boolean;
  initialCustomText?: string;
  onBack: () => void;
  onSave?: (settings: {
    mode: 'use_ours' | 'upload_own';
    emergencyContact: boolean;
    useForAllEvents: boolean;
    under18Parent: boolean;
    customText: string;
  }) => void;
}

const DEFAULT_CUSTOM_WAIVER =
  "I confirm I am medically fit to participate, accept inherent outdoor trail/road risks, and will abide by the crew leader's safety guidelines.";

export const HostEventWaiverScreen: React.FC<HostEventWaiverScreenProps> = ({
  initialMode = 'use_ours',
  initialEmergencyContact = true,
  initialUseForAllEvents = true,
  initialUnder18Parent = true,
  initialCustomText,
  onBack,
  onSave,
}) => {
  const [mode, setMode] = useState<'use_ours' | 'upload_own'>(initialMode);
  const [emergencyContact, setEmergencyContact] = useState<boolean>(initialEmergencyContact);
  const [under18Parent, setUnder18Parent] = useState<boolean>(initialUnder18Parent);
  const [fullWaiverModalVisible, setFullWaiverModalVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customText, setCustomText] = useState(initialCustomText?.trim() || DEFAULT_CUSTOM_WAIVER);

  useEffect(() => {
    setMode(initialMode);
    setEmergencyContact(initialEmergencyContact);
    setUnder18Parent(initialUnder18Parent);
    if (initialCustomText && initialCustomText.trim()) {
      setCustomText(initialCustomText.trim());
    }
  }, [initialMode, initialEmergencyContact, initialUnder18Parent, initialCustomText]);

  const handleSave = () => {
    if (onSave) {
      onSave({
        mode,
        emergencyContact,
        useForAllEvents: initialUseForAllEvents,
        under18Parent,
        customText: customText.trim(),
      });
    } else {
      onBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.backCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Waiver</Text>
          <Text style={styles.subtitle}>
            People sign once before they join. It protects you and them.
          </Text>

          {/* Waiver Summary Card */}
          <View style={styles.whiteCard}>
            <Text style={styles.cardTitle}>
              {mode === 'use_ours' ? 'altcrew standard waiver' : 'Your custom waiver'}
            </Text>
            <Text style={styles.cardBody}>
              {mode === 'use_ours'
                ? "I'm joining at my own risk. I'm fit enough for this activity and I'll tell the host about any health issue before we start. I'll follow the host's safety instructions."
                : customText}
            </Text>

            <TouchableOpacity
              onPress={() => setFullWaiverModalVisible(true)}
              activeOpacity={0.75}
              style={styles.readAllBtn}
            >
              <Text style={styles.readAllText}>Read all of it</Text>
            </TouchableOpacity>
          </View>

          {/* Toggle 1: Emergency contact */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Ask for an emergency contact</Text>
              <Text style={styles.toggleSub}>
                Name and phone, seen only by you and co-hosts
              </Text>
            </View>
            <Switch
              value={emergencyContact}
              onValueChange={setEmergencyContact}
              trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Toggle 2: Under 18 needs a parent */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Under 18 needs a parent</Text>
              <Text style={styles.toggleSub}>A parent signs on their phone</Text>
            </View>
            <Switch
              value={under18Parent}
              onValueChange={setUnder18Parent}
              trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            onPress={() => setCustomModalVisible(true)}
            activeOpacity={0.75}
            style={styles.useOwnBtn}
          >
            <Text style={styles.useOwnText}>
              {mode === 'use_ours' ? 'Use my own waiver' : 'Switch to altcrew standard waiver'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleSave} activeOpacity={0.88} style={styles.blackPillBtn}>
            <Text style={styles.blackPillText}>Save waiver</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Full Waiver Text Modal */}
      <Modal
        visible={fullWaiverModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFullWaiverModalVisible(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setFullWaiverModalVisible(false)}
        >
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Standard safety waiver</Text>
              <TouchableOpacity
                onPress={() => setFullWaiverModalVisible(false)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.fullWaiverPara}>
                1. Assumption of risk: I voluntarily participate in this community athletic session. I acknowledge that running, trekking, cycling, and outdoor workouts involve physical exertion and uneven terrain.
              </Text>
              <Text style={styles.fullWaiverPara}>
                2. Medical readiness: I confirm I am physically fit and have no undisclosed condition that makes group participation unsafe.
              </Text>
              <Text style={styles.fullWaiverPara}>
                3. Safety instructions: I agree to follow crew leader guidance, traffic rules, and hydration/cut-off directions throughout the session.
              </Text>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setFullWaiverModalVisible(false)}
              activeOpacity={0.88}
              style={[styles.blackPillBtn, { marginTop: 14 }]}
            >
              <Text style={styles.blackPillText}>Done</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Waiver Modal */}
      <Modal
        visible={customModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCustomModalVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setCustomModalVisible(false)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Your own waiver</Text>
              <TouchableOpacity
                onPress={() => setCustomModalVisible(false)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.customInput}
              value={customText}
              onChangeText={setCustomText}
              multiline
              textAlignVertical="top"
              placeholder="Paste or write your custom waiver terms..."
              placeholderTextColor="#9A9994"
            />

            <TouchableOpacity
              onPress={() => {
                if (!customText.trim()) {
                  Alert.alert('Custom waiver required', 'Enter your custom waiver wording or switch to the altcrew standard waiver.');
                  return;
                }
                setMode('upload_own');
                setCustomModalVisible(false);
              }}
              activeOpacity={0.88}
              style={styles.blackPillBtn}
            >
              <Text style={styles.blackPillText}>Use this waiver</Text>
            </TouchableOpacity>

            {mode === 'upload_own' && (
              <TouchableOpacity
                onPress={() => {
                  setMode('use_ours');
                  setCustomModalVisible(false);
                }}
                style={styles.useOwnBtn}
              >
                <Text style={styles.useOwnText}>Use altcrew standard instead</Text>
              </TouchableOpacity>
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
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#111214',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  cardTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
    marginBottom: 8,
  },
  cardBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#6D6C67',
  },
  readAllBtn: {
    alignSelf: 'center',
    paddingTop: 14,
    paddingBottom: 2,
  },
  readAllText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 12,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  toggleSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  useOwnBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  useOwnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },

  /* Modal */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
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
    fontSize: 22,
    color: '#111214',
  },
  closeCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWaiverPara: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#111214',
    marginBottom: 12,
  },
  customInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    minHeight: 120,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#111214',
    marginBottom: 16,
  },
});
