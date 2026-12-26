import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import {
  colors,
  typography,
  spacing,
  radius,
  borders,
} from '../../theme/headliner';
import { Icon } from '../../components/headliner/Icon';
import { Button } from '../../components/headliner/Button';
import { IconButton } from '../../components/headliner/IconButton';
import { Chip } from '../../components/headliner/Chip';
import { Sticker } from '../../components/headliner/Sticker';
import { Ribbon } from '../../components/headliner/Ribbon';
import { Stamp } from '../../components/headliner/Stamp';
import { Starburst } from '../../components/headliner/Starburst';
import { MiniPoster } from '../../components/headliner/MiniPoster';
import { InfoLine } from '../../components/headliner/InfoLine';
import { EventCard } from '../../components/headliner/EventCard';
import { PromoCard } from '../../components/headliner/PromoCard';
import { SectionHeading } from '../../components/headliner/SectionHeading';
import { ListGroup } from '../../components/headliner/ListGroup';
import { Row } from '../../components/headliner/Row';
import { Switch } from '../../components/headliner/Switch';
import { Segmented } from '../../components/headliner/Segmented';
import { TabBar, TabName } from '../../components/headliner/TabBar';
import { StepHeader } from '../../components/headliner/StepHeader';
import { AltCrewLogo } from '../../components/headliner/AltCrewLogo';
import { HalftoneHero } from '../../components/headliner/HalftoneHero';

export const DevGalleryScreen: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [selectedChip, setSelectedChip] = useState(true);
  const [switchVal, setSwitchVal] = useState(true);
  const [segmentedIdx, setSegmentedIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<TabName>('HOME');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.galleryHeader}>
          <Text style={styles.galleryTitle}>HEADLINER COMPONENT GALLERY</Text>
          <Text style={styles.gallerySub}>
            Design tokens & shared components verification
          </Text>
          {onClose ? (
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>EXIT GALLERY</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Brand & Logos */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>1. BRANDING & BADGES</Text>
          <View style={styles.rowItem}>
            <AltCrewLogo height={30} />
          </View>
          <View style={[styles.rowItem, { gap: 16, marginTop: 12 }]}>
            <Ribbon text="HOST MODE" />
            <Stamp text="FILLED IN" />
            <Sticker text="STICKER -4Â°" />
          </View>
          <View style={[styles.rowItem, { marginTop: 16 }]}>
            <Starburst text="FREE TO&#10;START" size={100} />
          </View>
        </View>

        {/* Buttons */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>2. BUTTONS</Text>
          <Button label="CREAM BUTTON" arrow={true} variant="cream" onPress={() => {}} style={styles.mb} />
          <Button label="ORANGE BUTTON" arrow={true} variant="orange" onPress={() => {}} style={styles.mb} />
          <Button label="OUTLINE CREAM" variant="outline-cream" onPress={() => {}} style={styles.mb} />
          <Button label="BLACK BUTTON" variant="black" onPress={() => {}} style={styles.mb} />
          <Button label="DANGER BUTTON" variant="danger" onPress={() => {}} style={styles.mb} />

          <View style={[styles.rowItem, { gap: 12, marginTop: 8 }]}>
            <IconButton icon="back" variant="cream" accessibilityLabel="Back" onPress={() => {}} />
            <IconButton icon="close" variant="black" accessibilityLabel="Close" onPress={() => {}} />
            <IconButton icon="arrow" variant="orange" accessibilityLabel="Next" onPress={() => {}} />
            <IconButton icon="share" variant="outline" accessibilityLabel="Share" onPress={() => {}} />
          </View>
        </View>

        {/* Chips & Switches */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>3. CHIPS & SWITCHES</Text>
          <View style={[styles.rowItem, { gap: 8, marginBottom: 16 }]}>
            <Chip
              label="SELECTED CHIP"
              selected={selectedChip}
              onPress={() => setSelectedChip(!selectedChip)}
            />
            <Chip
              label="UNSELECTED"
              selected={!selectedChip}
              onPress={() => setSelectedChip(!selectedChip)}
            />
          </View>

          <View style={[styles.rowItem, { justifyContent: 'space-between', alignItems: 'center' }]}>
            <Text style={{ color: colors.cream, ...typography.bodyStrong }}>
              SWITCH: {switchVal ? 'ON (ORANGE)' : 'OFF (CREAM)'}
            </Text>
            <Switch value={switchVal} onValueChange={setSwitchVal} />
          </View>
        </View>

        {/* Segmented Control */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>4. SEGMENTED CONTROL</Text>
          <Segmented
            options={['UPCOMING', 'PAST', 'DRAFTS']}
            selectedIndex={segmentedIdx}
            onSelect={setSegmentedIdx}
          />
        </View>

        {/* Step Header */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>5. STEP HEADER (4 SEGMENTS)</Text>
          <StepHeader currentStep={2} totalSteps={4} onBack={() => {}} />
        </View>

        {/* Mini Posters */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>6. MINI POSTERS</Text>
          <View style={[styles.rowItem, { gap: 12 }]}>
            <MiniPoster color="cobalt" width={68} height={76} />
            <MiniPoster color="orange" width={68} height={76} />
            <MiniPoster color="green" width={68} height={76} />
            <MiniPoster color="pink" width={68} height={76} />
            <MiniPoster color="black" width={68} height={76} />
          </View>
        </View>

        {/* Cards & Lists */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>7. CARDS & LIST GROUP</Text>
          <EventCard
            title="COMMUNITY SESSION"
            date="DATE & TIME"
            location="Meeting point"
            price="FREE"
            posterColor="cobalt"
          />

          <ListGroup>
            <Row title="Check-in Guests" subtitle="Scan QR or search by phone" leftIcon="ticket" />
            <Row title="Event Settings" subtitle="Edit waiver, pace groups" leftIcon="pin" />
            <Row title="Cancel Event" borderBottom={false} leftIcon="close" />
          </ListGroup>
        </View>

        {/* Tab Bar */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>8. TAB BAR</Text>
          <TabBar currentTab={activeTab} onTabPress={setActiveTab} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.black,
  },
  scrollContent: {
    padding: spacing.gutter,
    paddingBottom: 48,
  },
  galleryHeader: {
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.dimOnBlack,
    paddingBottom: 16,
  },
  galleryTitle: {
    fontFamily: typography.posterMd.fontFamily,
    fontSize: 28,
    color: colors.orange,
  },
  gallerySub: {
    ...typography.meta,
    color: colors.mutedOnBlack,
    marginTop: 4,
  },
  closeBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cream,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginTop: 10,
  },
  closeText: {
    ...typography.chip,
    color: colors.black,
  },
  section: {
    marginBottom: 28,
  },
  sectionLabel: {
    fontFamily: typography.chip.fontFamily,
    fontSize: 14,
    color: colors.mutedOnBlack,
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  mb: {
    marginBottom: 10,
  },
});

export default DevGalleryScreen;
