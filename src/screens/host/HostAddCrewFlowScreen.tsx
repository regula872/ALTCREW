import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import {
  HostFadeScreen,
  HostTopHeader,
  HostPillButton,
  HostCheckPop,
  HostRunningLine,
} from './HostUI';
import { AnimatedStepSlide } from '../../components/common/Motion';
import { copyTextToClipboard } from '../../services/instagramService';

export interface HostAddCrewResult {
  kind: 'crew' | 'city';
  name: string;
  slug: string;
  cities: string[];
  instagram?: string;
  activities: string[];
  bio: string;
  shareBank: boolean;
  shareRules: boolean;
  shareTeam: boolean;
}

export interface HostAddCrewFlowScreenProps {
  existingCrewName?: string;
  onClose: () => void;
  onFinish: (result: HostAddCrewResult) => Promise<void> | void;
  onOpenNewCrew?: (result: HostAddCrewResult) => void;
  onCrossPromote?: (result: HostAddCrewResult) => Promise<void> | void;
  onSomeoneAddedMe?: () => void;
}

const CITIES = ['Visakhapatnam', 'Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai'];
const ACTIVITIES = ['Running', 'Trekking', 'Cycling', 'Yoga', 'Swimming', 'Strength', 'Walking', 'Pickleball', 'Dance', 'Climbing'];

type FlowStep =
  | 1 // What do you want to add?
  | 2 // Where is {Crew}?
  | 3 // What should both crews share?
  | 4 // Does it have its own Instagram?
  | 5 // What's it called?
  | 6 // What does it do?
  | 7 // Tell people about it
  | 8 // Does this look right?
  | 9 // Making {Crew} live
  | 10 // {Crew} is live
  | 11; // Tell {OtherCrew}

export const HostAddCrewFlowScreen: React.FC<HostAddCrewFlowScreenProps> = ({
  existingCrewName = 'Your Crew',
  onClose,
  onFinish,
  onOpenNewCrew,
  onCrossPromote,
  onSomeoneAddedMe,
}) => {
  const [step, setStep] = useState<FlowStep>(1);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');

  const [kind, setKind] = useState<'crew' | 'city'>('crew');
  const [cityQuery, setCityQuery] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>(['Bengaluru']);
  const [shareBank, setShareBank] = useState(true);
  const [shareRules, setShareRules] = useState(true);
  const [shareTeam, setShareTeam] = useState(false);
  const [instagram, setInstagram] = useState('');
  const [crewName, setCrewName] = useState('');
  const [slug, setSlug] = useState('');
  const [activities, setActivities] = useState<string[]>(['Running']);
  const [bio, setBio] = useState('');
  const [copied, setCopied] = useState(false);
  const [liveStage, setLiveStage] = useState(0);

  const otherCrew = existingCrewName.trim() || 'Your Crew';
  const displayName = crewName.trim() || (kind === 'city' ? `${otherCrew} ${selectedCities[0] || 'City'}` : 'New Crew');
  const cleanSlug = (slug || displayName).toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'new.crew';
  const fullUrl = `https://altcrew.in/${cleanSlug}`;

  const goTo = (next: FlowStep, dir: 'forward' | 'back' = 'forward') => {
    setDirection(dir);
    setStep(next);
  };

  const handleBack = () => {
    if (step === 1 || step === 10) {
      onClose();
      return;
    }
    if (step === 9) return;
    if (kind === 'crew' && step === 6) {
      goTo(4, 'back');
      return;
    }
    if (kind === 'crew' && step === 5) {
      goTo(1, 'back');
      return;
    }
    if (kind === 'crew' && step === 2) {
      goTo(5, 'back');
      return;
    }
    goTo((step - 1) as FlowStep, 'back');
  };

  const toggleCity = (city: string) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const toggleActivity = (act: string) => {
    setActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  const buildResult = (): HostAddCrewResult => ({
    kind,
    name: displayName,
    slug: cleanSlug,
    cities: selectedCities.length > 0 ? selectedCities : ['Bengaluru'],
    instagram: instagram.trim() || undefined,
    activities: activities.length > 0 ? activities : ['Running'],
    bio: bio.trim(),
    shareBank,
    shareRules,
    shareTeam,
  });

  useEffect(() => {
    if (step !== 9) return;
    setLiveStage(0);
    const t1 = setTimeout(() => setLiveStage(1), 600);
    const t2 = setTimeout(() => setLiveStage(2), 1200);
    let cancelled = false;
    const t3 = setTimeout(async () => {
      try {
        await onFinish(buildResult());
        if (!cancelled) goTo(10, 'forward');
      } catch (err: any) {
        if (!cancelled) {
          Alert.alert(
            'Could not create crew',
            err?.message || 'Please check your connection and try again.'
          );
          goTo(8, 'back');
        }
      }
    }, 1750);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [step]);

  const filteredCities = CITIES.filter((c) =>
    c.toLowerCase().includes(cityQuery.trim().toLowerCase())
  );

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        {step <= 8 && (
          <HostTopHeader
            currentStep={step}
            totalSteps={8}
            onBack={handleBack}
            onClose={onClose}
          />
        )}
        {step === 11 && <HostTopHeader onBack={() => goTo(10, 'back')} onClose={onClose} />}

        <AnimatedStepSlide stepKey={step} direction={direction} style={styles.flexOne}>
          {/* 1. What do you want to add? */}
          {step === 1 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>What do you want to add?</Text>
              <Text style={styles.subtitle}>Pick one to start your new page.</Text>

              <TouchableOpacity
                style={styles.paperChoice}
                activeOpacity={0.9}
                onPress={() => {
                  setKind('crew');
                  setCrewName('');
                  setSlug('');
                  goTo(5);
                }}
              >
                <View style={styles.choiceIconDark}>
                  <Ionicons name="people" size={20} color={HOST_COLORS.paper} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.paperChoiceTitle}>A new crew or club</Text>
                  <Text style={styles.paperChoiceSub}>
                    Different name, activity or audience. Own page and link.
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color={HOST_COLORS.black} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.darkChoice}
                activeOpacity={0.9}
                onPress={() => {
                  setKind('city');
                  setCrewName('');
                  setSlug('');
                  goTo(2);
                }}
              >
                <View style={styles.choiceIconLight}>
                  <Ionicons name="location" size={20} color={HOST_COLORS.paper} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.darkChoiceTitle}>A new city</Text>
                  <Text style={styles.darkChoiceSub}>
                    Expand {otherCrew} into another city with its own schedule.
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color={HOST_COLORS.paper} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (onSomeoneAddedMe) onSomeoneAddedMe();
                  else Alert.alert('Join a crew', 'Ask the crew owner to send you a team invite.');
                }}
                style={styles.footerLinkWrap}
              >
                <Text style={styles.footerLink}>Someone added me to theirs</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 2. Where is {Crew}? */}
          {step === 2 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>
                {kind === 'city' ? `Which new city?` : `Where is ${displayName} based?`}
              </Text>
              <Text style={styles.subtitle}>
                {kind === 'city'
                  ? `Expand ${otherCrew} into another city with its own page and schedule.`
                  : 'Pick one or more cities for your new crew.'}
              </Text>

              <View style={styles.searchWrap}>
                <Ionicons name="search" size={16} color={HOST_COLORS.greyDim} />
                <TextInput
                  style={styles.searchInput}
                  value={cityQuery}
                  onChangeText={setCityQuery}
                  placeholder="Search city"
                  placeholderTextColor={HOST_COLORS.greyDim}
                />
              </View>

              <View style={styles.chipsWrap}>
                {filteredCities.map((city) => {
                  const active = selectedCities.includes(city);
                  return (
                    <TouchableOpacity
                      key={city}
                      onPress={() => toggleCity(city)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{city}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton
                  label="Continue"
                  variant="paper"
                  disabled={selectedCities.length === 0}
                  onPress={() => goTo(3)}
                />
              </View>
            </View>
          )}

          {/* 3. What should both crews share? */}
          {step === 3 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>What should both crews share?</Text>
              <Text style={styles.subtitle}>You can change this anytime in Crew settings.</Text>

              <View style={styles.cardGroup}>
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
                    <Text style={styles.toggleSub}>Keep waivers and refund policy synced</Text>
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
                    <Text style={styles.toggleSub}>Bring your co-hosts & managers over</Text>
                  </View>
                  <Switch
                    value={shareTeam}
                    onValueChange={setShareTeam}
                    trackColor={{ false: '#323338', true: HOST_COLORS.paper }}
                    thumbColor={shareTeam ? HOST_COLORS.black : HOST_COLORS.grey}
                  />
                </View>
              </View>

              <View style={styles.lockNote}>
                <Ionicons name="lock-closed" size={14} color={HOST_COLORS.grey} />
                <Text style={styles.lockNoteText}>
                  Your members stay with {otherCrew}. Each crew grows its own community.
                </Text>
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton label="Continue" variant="paper" onPress={() => goTo(4)} />
              </View>
            </View>
          )}

          {/* 4. Instagram */}
          {step === 4 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>Does it have its own Instagram?</Text>
              <Text style={styles.subtitle}>Optional. Add the handle or skip for now.</Text>

              <View style={styles.prefixRow}>
                <Text style={styles.prefixText}>@</Text>
                <TextInput
                  style={styles.prefixInput}
                  value={instagram}
                  onChangeText={(t) => setInstagram(t.replace(/[@\s]/g, '').toLowerCase())}
                  placeholder="newcrew.handle"
                  placeholderTextColor={HOST_COLORS.greyDim}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton
                  label={instagram.trim() ? 'Connect & continue' : 'Skip for now'}
                  variant="paper"
                  onPress={() => goTo(kind === 'crew' ? 6 : 5)}
                />
              </View>
            </View>
          )}

          {/* 5. What's it called? */}
          {step === 5 && (
            <ScrollView contentContainerStyle={styles.scrollPad} keyboardShouldPersistTaps="handled">
              <Text style={styles.heading}>What&apos;s it called?</Text>
              <Text style={styles.subtitle}>Pick a name and link for the new crew.</Text>

              <View style={styles.paperPreview}>
                <Text style={styles.previewEyebrow}>CREW PAGE</Text>
                <Text style={styles.previewName}>{displayName}</Text>
                <Text style={styles.previewSlug}>altcrew.in/{cleanSlug}</Text>
              </View>

              <Text style={styles.fieldLabel}>Crew name</Text>
              <TextInput
                style={styles.darkInput}
                value={crewName}
                onChangeText={(t) => {
                  setCrewName(t);
                  setSlug(t.toLowerCase().replace(/[^a-z0-9._-]/g, ''));
                }}
                placeholder={kind === 'city' ? `${otherCrew} ${selectedCities[0] || ''}` : 'Enter crew name'}
                placeholderTextColor={HOST_COLORS.greyDim}
              />

              <Text style={styles.fieldLabel}>Link</Text>
              <View style={styles.prefixRow}>
                <Text style={styles.prefixText}>altcrew.in/</Text>
                <TextInput
                  style={styles.prefixInput}
                  value={slug}
                  onChangeText={(t) => setSlug(t.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                  placeholder="your.crew"
                  placeholderTextColor={HOST_COLORS.greyDim}
                  autoCapitalize="none"
                />
                <View style={styles.freeBadge}>
                  <Ionicons name="checkmark" size={12} color={HOST_COLORS.black} />
                  <Text style={styles.freeBadgeText}>Free</Text>
                </View>
              </View>

              <HostPillButton
                label="Continue"
                variant="paper"
                disabled={!displayName.trim()}
                onPress={() => goTo(kind === 'crew' ? 2 : 6)}
                style={{ marginTop: 26 }}
              />
            </ScrollView>
          )}

          {/* 6. Activities */}
          {step === 6 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>What does {displayName} do?</Text>
              <Text style={styles.subtitle}>Pick all that fit.</Text>

              <View style={styles.chipsWrap}>
                {ACTIVITIES.map((act) => {
                  const active = activities.includes(act);
                  return (
                    <TouchableOpacity
                      key={act}
                      onPress={() => toggleActivity(act)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{act}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton
                  label="Continue"
                  variant="paper"
                  disabled={activities.length === 0}
                  onPress={() => goTo(7)}
                />
              </View>
            </View>
          )}

          {/* 7. Tell people about it */}
          {step === 7 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>Tell people about it</Text>
              <Text style={styles.subtitle}>One or two short lines is plenty.</Text>

              <View style={styles.paperBioCard}>
                <TextInput
                  style={styles.bioInput}
                  value={bio}
                  onChangeText={(t) => setBio(t.slice(0, 160))}
                  placeholder="Saturday sunrise runs, coffee after. All paces welcome."
                  placeholderTextColor={HOST_COLORS.greyOnPaper}
                  multiline
                  textAlignVertical="top"
                />
                <Text style={styles.charCount}>{bio.length}/160</Text>
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton label="Continue" variant="paper" onPress={() => goTo(8)} />
              </View>
            </View>
          )}

          {/* 8. Does this look right? */}
          {step === 8 && (
            <ScrollView contentContainerStyle={styles.scrollPad}>
              <Text style={styles.heading}>Does this look right?</Text>

              <View style={styles.paperPreview}>
                <Text style={styles.previewEyebrow}>{selectedCities.join(' · ')}</Text>
                <Text style={styles.previewName}>{displayName}</Text>
                <Text style={styles.previewSlug}>altcrew.in/{cleanSlug}</Text>
                {bio.trim() ? <Text style={styles.previewBio}>{bio.trim()}</Text> : null}
                <View style={[styles.chipsWrap, { marginTop: 12 }]}>
                  {activities.slice(0, 4).map((a) => (
                    <View key={a} style={styles.miniTag}>
                      <Text style={styles.miniTagText}>{a}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={[styles.cardGroup, { marginTop: 14 }]}>
                <TouchableOpacity style={styles.editRow} onPress={() => goTo(5, 'back')}>
                  <Text style={styles.editRowLabel}>Name & link</Text>
                  <Text style={styles.editRowAction}>Edit</Text>
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.editRow} onPress={() => goTo(6, 'back')}>
                  <Text style={styles.editRowLabel}>Activities</Text>
                  <Text style={styles.editRowAction}>Edit</Text>
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.editRow} onPress={() => goTo(3, 'back')}>
                  <Text style={styles.editRowLabel}>Shared settings</Text>
                  <Text style={styles.editRowAction}>Edit</Text>
                </TouchableOpacity>
              </View>

              <HostPillButton
                label="Looks great, make it live"
                variant="paper"
                onPress={() => goTo(9)}
                style={{ marginTop: 24 }}
              />
            </ScrollView>
          )}

          {/* 9. Making {Crew} live */}
          {step === 9 && (
            <View style={styles.centerStage}>
              <HostRunningLine width={180} style={{ marginBottom: 24 }} />
              <Text style={styles.headingCenter}>Making {displayName} live</Text>
              <View style={[styles.cardGroup, { width: '100%', maxWidth: 300, marginTop: 20 }]}>
                {['Creating your page', 'Linking shared settings', 'Publishing altcrew.in link'].map(
                  (label, i) => (
                    <View key={label} style={styles.stageRow}>
                      <Ionicons
                        name={liveStage >= i ? 'checkmark-circle' : 'ellipse-outline'}
                        size={17}
                        color={liveStage >= i ? HOST_COLORS.success : HOST_COLORS.greyDim}
                      />
                      <Text
                        style={[
                          styles.stageText,
                          liveStage >= i && { color: HOST_COLORS.paper },
                        ]}
                      >
                        {label}
                      </Text>
                    </View>
                  )
                )}
              </View>
            </View>
          )}

          {/* 10. {Crew} is live */}
          {step === 10 && (
            <View style={styles.padFlex}>
              <View style={styles.liveCenter}>
                <HostCheckPop size={68} bgColor={HOST_COLORS.success} iconColor={HOST_COLORS.black} showRipple />
                <Text style={[styles.headingCenter, { marginTop: 20 }]}>
                  {displayName} is live
                </Text>
                <Text style={styles.subtitleCenter}>You can sell tickets right away.</Text>

                <TouchableOpacity
                  onPress={async () => {
                    await copyTextToClipboard(fullUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  style={styles.copyLinkPill}
                >
                  <Ionicons name="link" size={15} color={HOST_COLORS.paper} />
                  <Text style={styles.copyLinkText}>
                    {copied ? 'Link copied!' : `altcrew.in/${cleanSlug}`}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton
                  label={`Go to ${displayName}`}
                  variant="paper"
                  onPress={() => {
                    if (onOpenNewCrew) onOpenNewCrew(buildResult());
                    else onClose();
                  }}
                  style={{ marginBottom: 10 }}
                />
                <HostPillButton
                  label={`Tell ${otherCrew} about it`}
                  variant="card"
                  onPress={() => goTo(11)}
                />
              </View>
            </View>
          )}

          {/* 11. Tell {OtherCrew} */}
          {step === 11 && (
            <View style={styles.padFlex}>
              <Text style={styles.heading}>Tell {otherCrew}</Text>
              <Text style={styles.subtitle}>Send a quick announcement to existing members.</Text>

              <View style={styles.paperPreview}>
                <Text style={styles.previewEyebrow}>FROM {otherCrew.toUpperCase()}</Text>
                <Text style={styles.previewName}>We just launched {displayName}</Text>
                <Text style={styles.previewBio}>
                  Join our newest crew page at altcrew.in/{cleanSlug}. First events are live now.
                </Text>
              </View>

              <View style={styles.bottomPin}>
                <HostPillButton
                  label="Send it"
                  variant="paper"
                  onPress={async () => {
                    if (onCrossPromote) {
                      try {
                        await onCrossPromote(buildResult());
                      } catch {
                        // non-blocking
                      }
                    }
                    Alert.alert('Sent!', `Members of ${otherCrew} have been notified.`);
                    onClose();
                  }}
                  style={{ marginBottom: 10 }}
                />
                <HostPillButton label="Not now" variant="outline" onPress={onClose} />
              </View>
            </View>
          )}
        </AnimatedStepSlide>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  padFlex: { flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  scrollPad: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  heading: { fontFamily: HOST_FONTS.heading, fontSize: 34, lineHeight: 38, color: HOST_COLORS.paper },
  headingCenter: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  subtitle: { fontFamily: HOST_FONTS.regular, fontSize: 14, color: HOST_COLORS.grey, marginTop: 6, marginBottom: 22 },
  subtitleCenter: { fontFamily: HOST_FONTS.regular, fontSize: 14, color: HOST_COLORS.grey, marginTop: 6, textAlign: 'center' },
  paperChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 22,
    padding: 18,
    marginBottom: 12,
  },
  darkChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 22,
    padding: 18,
  },
  choiceIconDark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceIconLight: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paperChoiceTitle: { fontFamily: HOST_FONTS.bold, fontSize: 16, color: HOST_COLORS.black },
  paperChoiceSub: { fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.greyOnPaper, marginTop: 2 },
  darkChoiceTitle: { fontFamily: HOST_FONTS.bold, fontSize: 16, color: HOST_COLORS.paper },
  darkChoiceSub: { fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.grey, marginTop: 2 },
  footerLinkWrap: { alignSelf: 'center', marginTop: 24, padding: 8 },
  footerLink: { fontFamily: HOST_FONTS.semibold, fontSize: 13.5, color: HOST_COLORS.grey, textDecorationLine: 'underline' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 999,
    height: 48,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchInput: { flex: 1, color: HOST_COLORS.paper, fontFamily: HOST_FONTS.medium, fontSize: 14.5 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  chipActive: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  chipText: { fontFamily: HOST_FONTS.semibold, fontSize: 13.5, color: HOST_COLORS.paper },
  chipTextActive: { color: HOST_COLORS.black },
  cardGroup: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  toggleTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  toggleSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  lockNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, paddingHorizontal: 4 },
  lockNoteText: { flex: 1, fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.grey },
  prefixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
  },
  prefixText: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.grey },
  prefixInput: { flex: 1, fontFamily: HOST_FONTS.semibold, fontSize: 15, color: HOST_COLORS.paper },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: HOST_COLORS.success,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  freeBadgeText: { fontFamily: HOST_FONTS.bold, fontSize: 11, color: HOST_COLORS.black },
  paperPreview: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
  },
  previewEyebrow: { fontFamily: HOST_FONTS.bold, fontSize: 10.5, letterSpacing: 1.1, color: HOST_COLORS.greyOnPaper },
  previewName: { fontFamily: HOST_FONTS.heading, fontSize: 28, color: HOST_COLORS.black, marginTop: 4 },
  previewSlug: { fontFamily: HOST_FONTS.medium, fontSize: 13, color: HOST_COLORS.greyOnPaper, marginTop: 2 },
  previewBio: { fontFamily: HOST_FONTS.regular, fontSize: 13.5, lineHeight: 19, color: '#2F3136', marginTop: 8 },
  miniTag: { backgroundColor: HOST_COLORS.black, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  miniTagText: { fontFamily: HOST_FONTS.bold, fontSize: 11.5, color: HOST_COLORS.paper },
  fieldLabel: { fontFamily: HOST_FONTS.semibold, fontSize: 12.5, color: HOST_COLORS.grey, marginTop: 12, marginBottom: 6 },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    fontFamily: HOST_FONTS.semibold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  paperBioCard: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 22,
    padding: 18,
    minHeight: 150,
    justifyContent: 'space-between',
  },
  bioInput: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 16,
    lineHeight: 23,
    color: HOST_COLORS.black,
    minHeight: 96,
  },
  charCount: { alignSelf: 'flex-end', fontFamily: HOST_FONTS.bold, fontSize: 12, color: HOST_COLORS.greyOnPaper },
  editRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15 },
  editRowLabel: { fontFamily: HOST_FONTS.semibold, fontSize: 14.5, color: HOST_COLORS.paper },
  editRowAction: { fontFamily: HOST_FONTS.bold, fontSize: 13.5, color: HOST_COLORS.grey, textDecorationLine: 'underline' },
  centerStage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  stageText: { fontFamily: HOST_FONTS.medium, fontSize: 14, color: HOST_COLORS.greyDim },
  liveCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copyLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginTop: 18,
  },
  copyLinkText: { fontFamily: HOST_FONTS.bold, fontSize: 13.5, color: HOST_COLORS.paper },
  bottomPin: { marginTop: 'auto', paddingTop: 16 },
});
