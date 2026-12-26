import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { AltEvent } from '../../types';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import {
  STONE_BG,
  StoneProgressHeader,
  PickYourPaceContent,
  PacePalsView,
} from './BookingConfirmationViews';

interface Screen09PacePalsProps {
  event: AltEvent;
  price?: number;
  onBack: () => void;
  onContinueToWaiver: (pace: string, showName: boolean) => void;
  initialMode?: 'pick_pace' | 'pace_pals';
}

export const Screen09PacePals: React.FC<Screen09PacePalsProps> = ({
  event,
  onBack,
  onContinueToWaiver,
  initialMode = 'pick_pace',
}) => {
  const [currentView, setCurrentView] = useState<'pick_pace' | 'pace_pals'>(initialMode);
  const [selectedPace, setSelectedPace] = useState<string>('Medium');
  const [showName, setShowName] = useState(true);

  const venueStr = event?.meetingPoint || event?.locationName || 'Meeting point';
  const shortVenue = venueStr.includes(',') ? venueStr.split(',').slice(-1)[0].trim() : venueStr;

  if (currentView === 'pace_pals') {
    return (
      <PacePalsView
        eventTitle={event?.title || 'Event'}
        paceLabel={selectedPace}
        meetingShortLabel={shortVenue}
        showMyName={showName}
        onToggleShowMyName={setShowName}
        onBack={() => {
          if (initialMode === 'pace_pals') onBack();
          else setCurrentView('pick_pace');
        }}
        onViewTicket={() => onContinueToWaiver(selectedPace, showName)}
      />
    );
  }

  return (
    <View style={styles.stoneRoot}>
      <StatusBar barStyle="dark-content" />

      <StoneProgressHeader step={2} totalSteps={5} onBack={onBack} />

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PickYourPaceContent selectedPace={selectedPace} onSelectPace={setSelectedPace} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.stoneCtaPill}
          onPress={() => onContinueToWaiver(selectedPace, showName)}
          activeOpacity={0.88}
        >
          <Text style={styles.stoneCtaTitle}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  stoneRoot: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 20,
    backgroundColor: STONE_BG,
  },
  stoneCtaPill: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stoneCtaTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
