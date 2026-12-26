import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  Switch,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostRunningLine } from './HostUI';
import { AnimatedStepSlide } from '../../components/common/Motion';

const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');

type SettingsView = 'menu' | 'edit_page' | 'shares' | 'transfer_pick' | 'transfer_wait';

export interface HostEditCrewScreenProps {
  initialCrewName?: string;
  initialSlug?: string;
  initialBio?: string;
  initialCoverUrl?: string | null;
  initialInstagram?: string;
  onBack: () => void;
  onSave: (data: {
    crewName: string;
    slug: string;
    bio: string;
    coverUri?: string | null;
    instagram?: string;
  }) => void;
  onDeleteCrew?: () => void;
  onOpenTeam?: () => void;
}

const getInitials = (name: string): string => {
  const words = (name || 'AC').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (words[0] || 'AC').slice(0, 2).toUpperCase();
};

const OWNER_CANDIDATES = [
  { id: 'c1', name: 'Ananya Rao', role: 'Co-host' },
  { id: 'c2', name: 'Vikram Nair', role: 'Manager' },
];

export const HostEditCrewScreen: React.FC<HostEditCrewScreenProps> = ({
  initialCrewName = '',
  initialSlug = '',
  initialBio = '',
  initialCoverUrl = null,
  initialInstagram = '',
  onBack,
  onSave,
  onDeleteCrew,
  onOpenTeam,
}) => {
  const [view, setView] = useState<SettingsView>('menu');
  const [crewName, setCrewName] = useState(initialCrewName || '');
  const [slug, setSlug] = useState(initialSlug || '');
  const [bio, setBio] = useState(initialBio || '');
  const [instagram, setInstagram] = useState(initialInstagram || '');
  const [coverUri, setCoverUri] = useState<string | null>(initialCoverUrl || null);

  const [shareBank, setShareBank] = useState(true);
  const [shareRules, setShareRules] = useState(true);
  const [shareTeam, setShareTeam] = useState(false);

  const [isHidden, setIsHidden] = useState(false);
  const [showHideSheet, setShowHideSheet] = useState(false);
  const [showCloseSheet, setShowCloseSheet] = useState(false);
  const [transferTarget, setTransferTarget] = useState<string>('Ananya Rao');

  const displayName = crewName.trim() || 'Your Crew';
  const displaySlug = slug.trim() || 'your.crew';

  const handleBack = () => {
    if (view !== 'menu') {
      setView('menu');
      return;
    }
    onBack();
  };

  const handlePickCover = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Photo access is required to change your crew cover.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.72,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        setCoverUri(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch {
      Alert.alert('Cover', 'Could not pick a new cover photo.');
    }
  };

  const handleSavePage = () => {
    if (!crewName.trim()) {
      Alert.alert('Crew name required', 'Please enter a name for your crew.');
      return;
    }
    onSave({
      crewName: crewName.trim(),
      slug: slug.trim() || crewName.trim().toLowerCase().replace(/\s+/g, '.'),
      bio: bio.trim(),
      coverUri,
      instagram: instagram.trim(),
    });
    setView('menu');
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader
          onBack={handleBack}
          title={
            view === 'menu'
              ? 'Crew settings'
              : view === 'edit_page'
              ? 'Edit the page'
              : view === 'shares'
              ? 'What it shares'
              : view === 'transfer_pick'
              ? 'Change the owner'
              : 'Transfer pending'
          }
        />

        <AnimatedStepSlide stepKey={view} style={styles.flexOne}>
          {view === 'menu' && (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {/* Hero Crew Card */}
              <View style={styles.heroCard}>
                <View style={styles.heroLogo}>
                  <Text style={styles.heroLogoText}>{getInitials(displayName)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroName}>{displayName}</Text>
                  <Text style={styles.heroSlug}>altcrew.in/{displaySlug}</Text>
                </View>
                {isHidden && (
                  <View style={styles.hiddenBadge}>
                    <Text style={styles.hiddenBadgeText}>Hidden</Text>
                  </View>
                )}
              </View>

              <View style={styles.menuCard}>
                <TouchableOpacity style={styles.menuRow} onPress={() => setView('edit_page')}>
                  <Ionicons name="create-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.menuLabel}>Edit the page</Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.menuRow} onPress={() => setView('edit_page')}>
                  <Ionicons name="logo-instagram" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.menuLabel}>Instagram</Text>
                  <Text style={styles.menuMeta}>{instagram ? `@${instagram}` : 'Connect'}</Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.menuRow} onPress={() => setView('shares')}>
                  <Ionicons name="git-branch-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.menuLabel}>What it shares</Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity
                  style={styles.menuRow}
                  onPress={() => (onOpenTeam ? onOpenTeam() : Alert.alert('Team', 'Open team view'))}
                >
                  <Ionicons name="people-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.menuLabel}>Team</Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
              </View>

              <View style={[styles.menuCard, { marginTop: 14 }]}>
                <TouchableOpacity style={styles.menuRow} onPress={() => setShowHideSheet(true)}>
                  <Ionicons
                    name={isHidden ? 'eye-outline' : 'eye-off-outline'}
                    size={19}
                    color={HOST_COLORS.paper}
                  />
                  <Text style={styles.menuLabel}>
                    {isHidden ? 'Show it again' : 'Hide it for a while'}
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.menuRow} onPress={() => setView('transfer_pick')}>
                  <Ionicons name="swap-horizontal-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.menuLabel}>Change the owner</Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.menuRow} onPress={() => setShowCloseSheet(true)}>
                  <Ionicons name="trash-outline" size={19} color={HOST_COLORS.errorOnBlack} />
                  <Text style={[styles.menuLabel, { color: HOST_COLORS.errorOnBlack }]}>
                    Close this crew
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.errorOnBlack} />
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}

          {view === 'edit_page' && (
            <>
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.coverBanner}>
                  <Image
                    source={coverUri ? { uri: coverUri } : DiscoverPoster2}
                    style={styles.coverImg}
                    resizeMode="cover"
                  />
                  <TouchableOpacity
                    onPress={handlePickCover}
                    activeOpacity={0.86}
                    style={styles.changeCoverPill}
                  >
                    <Ionicons name="camera-outline" size={14} color={HOST_COLORS.paper} />
                    <Text style={styles.changeCoverText}>Change cover</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.fieldLabel}>Crew name</Text>
                <TextInput
                  style={styles.darkInput}
                  value={crewName}
                  onChangeText={setCrewName}
                  placeholder="Enter crew name"
                  placeholderTextColor={HOST_COLORS.greyDim}
                />

                <Text style={styles.fieldLabel}>Link</Text>
                <View style={styles.linkInputWrap}>
                  <Text style={styles.linkPrefix}>altcrew.in/</Text>
                  <TextInput
                    style={styles.linkInput}
                    value={slug}
                    onChangeText={(t) => setSlug(t.toLowerCase().replace(/\s+/g, ''))}
                    placeholder="your.crew"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    autoCapitalize="none"
                  />
                </View>
                <Text style={styles.warningNote}>
                  Changing it redirects the old link for 30 days.
                </Text>

                <Text style={styles.fieldLabel}>About the crew</Text>
                <TextInput
                  style={styles.textArea}
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Tell people what your crew is about..."
                  placeholderTextColor={HOST_COLORS.greyDim}
                  multiline
                  textAlignVertical="top"
                />

                <Text style={styles.fieldLabel}>Instagram handle</Text>
                <View style={styles.linkInputWrap}>
                  <Text style={styles.linkPrefix}>@</Text>
                  <TextInput
                    style={styles.linkInput}
                    value={instagram}
                    onChangeText={(t) => setInstagram(t.replace(/[@\s]/g, '').toLowerCase())}
                    placeholder="your.crew"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    autoCapitalize="none"
                  />
                </View>
              </ScrollView>

              <View style={styles.bottomBar}>
                <HostPillButton label="Save changes" variant="paper" onPress={handleSavePage} />
              </View>
            </>
          )}

          {view === 'shares' && (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.subHeading}>What {displayName} shares</Text>
              <Text style={styles.subCopy}>
                Choose which settings are shared with your other crews. Members always stay separate.
              </Text>

              <View style={styles.menuCard}>
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.toggleTitle}>Your bank</Text>
                    <Text style={styles.toggleSub}>Use the same verified payout account</Text>
                  </View>
                  <Switch
                    value={shareBank}
                    onValueChange={setShareBank}
                    trackColor={{ false: '#323338', true: HOST_COLORS.paper }}
                    thumbColor={shareBank ? HOST_COLORS.black : HOST_COLORS.grey}
                  />
                </View>
                <View style={styles.divider} />
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.toggleTitle}>Rules, safety form and refunds</Text>
                    <Text style={styles.toggleSub}>Keep waivers and refund policies synced</Text>
                  </View>
                  <Switch
                    value={shareRules}
                    onValueChange={setShareRules}
                    trackColor={{ false: '#323338', true: HOST_COLORS.paper }}
                    thumbColor={shareRules ? HOST_COLORS.black : HOST_COLORS.grey}
                  />
                </View>
                <View style={styles.divider} />
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.toggleTitle}>Your team</Text>
                    <Text style={styles.toggleSub}>Give co-hosts access across crews</Text>
                  </View>
                  <Switch
                    value={shareTeam}
                    onValueChange={setShareTeam}
                    trackColor={{ false: '#323338', true: HOST_COLORS.paper }}
                    thumbColor={shareTeam ? HOST_COLORS.black : HOST_COLORS.grey}
                  />
                </View>
              </View>
            </ScrollView>
          )}

          {view === 'transfer_pick' && (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.subHeading}>Who is the new owner?</Text>
              <Text style={styles.subCopy}>
                They&apos;ll get full control of {displayName} once they accept.
              </Text>

              <View style={{ gap: 10, marginTop: 10 }}>
                {OWNER_CANDIDATES.map((person) => {
                  const active = transferTarget === person.name;
                  return (
                    <TouchableOpacity
                      key={person.id}
                      style={[styles.candidateCard, active && styles.candidateCardActive]}
                      onPress={() => setTransferTarget(person.name)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.candidateName, active && { color: HOST_COLORS.black }]}>
                          {person.name}
                        </Text>
                        <Text
                          style={[
                            styles.candidateRole,
                            active && { color: HOST_COLORS.greyOnPaper },
                          ]}
                        >
                          {person.role}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? HOST_COLORS.black : HOST_COLORS.greyDim}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              <HostPillButton
                label={`Send invite to ${transferTarget}`}
                variant="paper"
                onPress={() => setView('transfer_wait')}
                style={{ marginTop: 22 }}
              />
            </ScrollView>
          )}

          {view === 'transfer_wait' && (
            <View style={styles.waitCenter}>
              <HostRunningLine width={180} style={{ marginBottom: 22 }} />
              <Text style={styles.waitTitle}>Waiting for {transferTarget}</Text>
              <Text style={styles.waitSub}>
                We sent a transfer link. Until they accept, you&apos;re still the owner of {displayName}.
              </Text>
              <HostPillButton
                label="Back to settings"
                variant="paper"
                onPress={() => setView('menu')}
                style={{ width: '100%', marginTop: 24 }}
              />
            </View>
          )}
        </AnimatedStepSlide>
      </SafeAreaView>

      {/* Hide Crew Sheet */}
      <Modal
        visible={showHideSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowHideSheet(false)}
      >
        <Pressable style={styles.sheetOverlay} onPress={() => setShowHideSheet(false)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <Text style={styles.sheetTitle}>
              {isHidden ? `Show ${displayName}?` : `Hide ${displayName}?`}
            </Text>
            <Text style={styles.sheetSub}>
              {isHidden
                ? 'Your crew page will appear in discovery again immediately.'
                : 'Your crew page is paused and hidden from new people. You can turn it back on anytime.'}
            </Text>
            <HostPillButton
              label={isHidden ? 'Show it again' : 'Hide it'}
              variant="paper"
              onPress={() => {
                setIsHidden((prev) => !prev);
                setShowHideSheet(false);
              }}
              style={{ marginBottom: 10 }}
            />
            <HostPillButton
              label={isHidden ? 'Keep hidden' : 'Keep showing it'}
              variant="card"
              onPress={() => setShowHideSheet(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Close Crew Sheet */}
      <Modal
        visible={showCloseSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCloseSheet(false)}
      >
        <Pressable style={styles.sheetOverlay} onPress={() => setShowCloseSheet(false)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <Text style={styles.sheetTitle}>Close {displayName}?</Text>
            <Text style={styles.sheetSub}>
              This permanently removes your crew page. Active events must finish or be cancelled first.
            </Text>
            <HostPillButton
              label="Hide it instead"
              variant="paper"
              onPress={() => {
                setIsHidden(true);
                setShowCloseSheet(false);
              }}
              style={{ marginBottom: 10 }}
            />
            <HostPillButton
              label={`Close ${displayName}`}
              variant="danger"
              onPress={() => {
                setShowCloseSheet(false);
                if (onDeleteCrew) onDeleteCrew();
                else onBack();
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
  },
  heroLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLogoText: { fontFamily: HOST_FONTS.extrabold, fontSize: 16, color: HOST_COLORS.paper },
  heroName: { fontFamily: HOST_FONTS.heading, fontSize: 24, color: HOST_COLORS.black },
  heroSlug: { fontFamily: HOST_FONTS.medium, fontSize: 12.5, color: HOST_COLORS.greyOnPaper },
  hiddenBadge: {
    backgroundColor: HOST_COLORS.black,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  hiddenBadgeText: { fontFamily: HOST_FONTS.bold, fontSize: 11, color: HOST_COLORS.paper },
  menuCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15 },
  menuLabel: { flex: 1, fontFamily: HOST_FONTS.semibold, fontSize: 15, color: HOST_COLORS.paper },
  menuMeta: { fontFamily: HOST_FONTS.medium, fontSize: 12.5, color: HOST_COLORS.grey },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  coverBanner: {
    height: 140,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: HOST_COLORS.card,
    marginBottom: 16,
  },
  coverImg: { width: '100%', height: '100%' },
  changeCoverPill: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(10,10,11,0.8)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  changeCoverText: { fontFamily: HOST_FONTS.bold, fontSize: 12, color: HOST_COLORS.paper },
  fieldLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 14,
    marginBottom: 6,
  },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
    fontFamily: HOST_FONTS.medium,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  linkInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
  },
  linkPrefix: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.grey },
  linkInput: { flex: 1, fontFamily: HOST_FONTS.medium, fontSize: 14.5, color: HOST_COLORS.paper },
  warningNote: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    marginTop: 6,
  },
  textArea: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    minHeight: 96,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: HOST_FONTS.regular,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  bottomBar: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22 },
  subHeading: { fontFamily: HOST_FONTS.heading, fontSize: 30, color: HOST_COLORS.paper },
  subCopy: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 18,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  toggleTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  toggleSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  candidateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 18,
    padding: 16,
  },
  candidateCardActive: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  candidateName: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.paper },
  candidateRole: { fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.grey, marginTop: 2 },
  waitCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  waitTitle: { fontFamily: HOST_FONTS.heading, fontSize: 30, color: HOST_COLORS.paper, textAlign: 'center' },
  waitSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    marginTop: 8,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: HOST_COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontFamily: HOST_FONTS.heading, fontSize: 26, color: HOST_COLORS.paper },
  sheetSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 20,
  },
});
