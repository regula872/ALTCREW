import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Modal,
  Pressable,
  Alert,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostErrorLine } from './HostUI';

export interface HostNameScreenProps {
  initialName?: string;
  initialPhotoUri?: string | null;
  onBack: () => void;
  onNext: (
    name: string,
    photoUri?: string | null,
    extra?: { dateOfBirth?: string; email?: string }
  ) => void;
}

type PassStep = 'name' | 'dob' | 'email' | 'photo';

const EMAIL_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'hotnail.com': 'hotmail.com',
};

function getEmailTypoSuggestion(email: string): string | null {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return null;
  const fixed = EMAIL_TYPOS[parts[1]];
  return fixed ? `${parts[0]}@${fixed}` : null;
}

function isAtLeast18(dob: string): { valid: boolean; error?: string } {
  const digits = dob.replace(/\D/g, '');
  if (digits.length !== 8) return { valid: false };
  const dd = parseInt(digits.slice(0, 2), 10);
  const mm = parseInt(digits.slice(2, 4), 10);
  const yyyy = parseInt(digits.slice(4, 8), 10);
  if (dd < 1 || dd > 31 || mm < 1 || mm > 12 || yyyy < 1920 || yyyy > 2026) {
    return { valid: false, error: 'Enter a valid date (DD MM YYYY).' };
  }
  const birth = new Date(yyyy, mm - 1, dd);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const mDiff = today.getMonth() - birth.getMonth();
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  if (age < 18) {
    return { valid: false, error: 'Hosts must be at least 18 years old.' };
  }
  return { valid: true };
}

function formatDobDisplay(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)} ${d.slice(2)}`;
  return `${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4)}`;
}

export const HostNameScreen: React.FC<HostNameScreenProps> = ({
  initialName = '',
  initialPhotoUri = null,
  onBack,
  onNext,
}) => {
  const [step, setStep] = useState<PassStep>('name');
  const [name, setName] = useState(initialName);
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(initialPhotoUri || null);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);

  const flipAnim = useRef(new Animated.Value(0)).current; // 0 = front, 1 = back

  const flipTo = (target: 0 | 1) => {
    Animated.timing(flipAnim, {
      toValue: target,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const goToStep = (nextStep: PassStep) => {
    const targetBack = nextStep === 'dob' || nextStep === 'email';
    flipTo(targetBack ? 1 : 0);
    setStep(nextStep);
  };

  const handleBack = () => {
    if (step === 'photo') goToStep('email');
    else if (step === 'email') goToStep('dob');
    else if (step === 'dob') goToStep('name');
    else onBack();
  };

  const dobCheck = isAtLeast18(dob);
  const typoSuggestion = getEmailTypoSuggestion(email);

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const handleTakePhoto = async () => {
    setShowPhotoSheet(false);
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Camera access required', 'Enable camera permission to take your host photo.');
          return;
        }
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const asset = result.assets[0];
        setPhotoUri(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch {}
  };

  const handleChooseGallery = async () => {
    setShowPhotoSheet(false);
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Photo access required', 'Enable photo library permission to choose a photo.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const asset = result.assets[0];
        setPhotoUri(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch {}
  };

  const handlePrimaryPress = () => {
    if (step === 'name') {
      if (!name.trim()) return;
      goToStep('dob');
    } else if (step === 'dob') {
      if (!dobCheck.valid) return;
      goToStep('email');
    } else if (step === 'email') {
      goToStep('photo');
    } else {
      const dobDigits = dob.replace(/\D/g, '');
      const isoDob =
        dobDigits.length === 8
          ? `${dobDigits.slice(4, 8)}-${dobDigits.slice(2, 4)}-${dobDigits.slice(0, 2)}`
          : undefined;
      const cleanEmail = email.trim().toLowerCase() || undefined;
      onNext(name.trim(), photoUri, { dateOfBirth: isoDob, email: cleanEmail });
    }
  };

  const primaryDisabled =
    (step === 'name' && !name.trim()) || (step === 'dob' && !dobCheck.valid);

  const primaryLabel =
    step === 'photo' ? 'Continue' : step === 'email' ? (email.trim() ? 'Continue' : 'Skip email') : 'Continue';

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Hanging lanyard strap behind header */}
          <View style={styles.lanyardStrap} pointerEvents="none" />

          <HostTopHeader
            currentStep={3}
            totalSteps={4}
            onBack={handleBack}
            rightText={step === 'email' || step === 'photo' ? 'Skip' : undefined}
            onRightPress={
              step === 'email'
                ? () => goToStep('photo')
                : step === 'photo'
                ? () => onNext(name.trim(), photoUri)
                : undefined
            }
          />

          <View style={styles.content}>
            {/* 3D Flipping Lanyard Host Pass */}
            <View style={styles.passStage}>
              {/* FRONT FACE */}
              <Animated.View
                style={[
                  styles.passCard,
                  styles.passFront,
                  {
                    opacity: frontOpacity,
                    transform: [{ perspective: 900 }, { rotateY: frontRotate }],
                  },
                ]}
                pointerEvents={step === 'name' || step === 'photo' ? 'auto' : 'none'}
              >
                <View style={styles.passSlot} />
                <View style={styles.passTopMeta}>
                  <Text style={styles.passBrand}>altcrew</Text>
                  <Text style={styles.passRole}>HOST</Text>
                </View>

                <TouchableOpacity
                  onPress={() => setShowPhotoSheet(true)}
                  activeOpacity={0.85}
                  style={styles.avatarRing}
                >
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.avatarImg} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Ionicons name="camera-outline" size={24} color={HOST_COLORS.greyOnPaper} />
                    </View>
                  )}
                </TouchableOpacity>

                <Text style={styles.passName} numberOfLines={2}>
                  {name.trim() || 'Your name'}
                </Text>
                <Text style={styles.passHint}>
                  {step === 'photo' ? 'Tap photo to add or change' : 'Front of your host pass'}
                </Text>
              </Animated.View>

              {/* BACK FACE */}
              <Animated.View
                style={[
                  styles.passCard,
                  styles.passBack,
                  {
                    opacity: backOpacity,
                    transform: [{ perspective: 900 }, { rotateY: backRotate }],
                  },
                ]}
                pointerEvents={step === 'dob' || step === 'email' ? 'auto' : 'none'}
              >
                <View style={styles.passSlotDark} />
                <View style={styles.lockNoteRow}>
                  <Ionicons name="lock-closed" size={13} color={HOST_COLORS.grey} />
                  <Text style={styles.lockNoteText}>Back of your pass · Private</Text>
                </View>

                <View style={styles.backField}>
                  <Text style={styles.backLabel}>BORN</Text>
                  <Text style={[styles.backValue, step === 'dob' && styles.backValueActive]}>
                    {dob ? formatDobDisplay(dob) : 'DD MM YYYY'}
                  </Text>
                </View>

                <View style={styles.backDivider} />

                <View style={styles.backField}>
                  <Text style={styles.backLabel}>EMAIL</Text>
                  <Text
                    style={[styles.backValue, step === 'email' && styles.backValueActive]}
                    numberOfLines={1}
                  >
                    {email.trim() || 'you@email.com'}
                  </Text>
                </View>
              </Animated.View>
            </View>

            {/* Step Inputs */}
            <View style={styles.inputSection}>
              {step === 'name' && (
                <>
                  <Text style={styles.heading}>What&apos;s your name?</Text>
                  <Text style={styles.subtitle}>People see it on every event you host.</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="First name"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    style={styles.darkInput}
                    autoCapitalize="words"
                    autoFocus={Platform.OS !== 'web'}
                  />
                </>
              )}

              {step === 'dob' && (
                <>
                  <Text style={styles.heading}>When were you born?</Text>
                  <Text style={styles.subtitle}>Hosts must be 18 or older to run events.</Text>
                  <TextInput
                    value={formatDobDisplay(dob)}
                    onChangeText={(t) => setDob(t.replace(/\D/g, '').slice(0, 8))}
                    placeholder="DD MM YYYY"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    keyboardType="number-pad"
                    maxLength={10}
                    style={styles.darkInput}
                    autoFocus={Platform.OS !== 'web'}
                  />
                  {dobCheck.valid ? (
                    <View style={styles.validRow}>
                      <Ionicons name="checkmark-circle" size={16} color={HOST_COLORS.success} />
                      <Text style={styles.validText}>Thanks, all good</Text>
                    </View>
                  ) : (
                    <HostErrorLine message={dobCheck.error} />
                  )}
                </>
              )}

              {step === 'email' && (
                <>
                  <Text style={styles.heading}>Your email</Text>
                  <Text style={styles.subtitle}>Payout slips and important event notices only.</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@email.com"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.darkInput}
                    autoFocus={Platform.OS !== 'web'}
                  />
                  {typoSuggestion ? (
                    <TouchableOpacity
                      onPress={() => setEmail(typoSuggestion)}
                      style={styles.typoRow}
                    >
                      <Text style={styles.typoText}>
                        Did you mean <Text style={styles.typoBold}>{typoSuggestion}</Text>?
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}

              {step === 'photo' && (
                <>
                  <Text style={styles.heading}>Add your photo</Text>
                  <Text style={styles.subtitle}>
                    Optional. Helps guests spot you on event morning.
                  </Text>
                  <HostPillButton
                    label={photoUri ? 'Change photo' : 'Add a photo'}
                    variant="card"
                    leftIcon="camera-outline"
                    onPress={() => setShowPhotoSheet(true)}
                    style={{ marginTop: 14 }}
                  />
                </>
              )}
            </View>
          </View>

          <View style={styles.bottomBar}>
            <HostPillButton
              label={primaryLabel}
              variant="paper"
              disabled={primaryDisabled}
              onPress={handlePrimaryPress}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Photo picker sheet */}
      <Modal
        visible={showPhotoSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPhotoSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowPhotoSheet(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Add a photo</Text>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={() => setShowPhotoSheet(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color={HOST_COLORS.paper} />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetCard}>
              <TouchableOpacity
                style={styles.sheetRow}
                onPress={handleTakePhoto}
                activeOpacity={0.78}
              >
                <Ionicons name="camera-outline" size={20} color={HOST_COLORS.paper} />
                <Text style={styles.sheetRowText}>Take a photo</Text>
                <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
              </TouchableOpacity>
              <View style={styles.sheetDivider} />
              <TouchableOpacity
                style={styles.sheetRow}
                onPress={handleChooseGallery}
                activeOpacity={0.78}
              >
                <Ionicons name="images-outline" size={20} color={HOST_COLORS.paper} />
                <Text style={styles.sheetRowText}>Choose from gallery</Text>
                <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  flexOne: {
    flex: 1,
  },
  lanyardStrap: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 28,
    height: 76,
    backgroundColor: '#191C22',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  passStage: {
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  passCard: {
    position: 'absolute',
    width: '100%',
    maxWidth: 300,
    height: 224,
    borderRadius: 24,
    padding: 18,
    backfaceVisibility: 'hidden',
  },
  passFront: {
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
  },
  passBack: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    justifyContent: 'center',
  },
  passSlot: {
    width: 44,
    height: 6,
    borderRadius: 3,
    backgroundColor: HOST_COLORS.black,
    marginBottom: 12,
  },
  passSlotDark: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    width: 44,
    height: 6,
    borderRadius: 3,
    backgroundColor: HOST_COLORS.black,
  },
  passTopMeta: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  passBrand: {
    fontFamily: HOST_FONTS.extrabold,
    fontSize: 13,
    color: HOST_COLORS.black,
  },
  passRole: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    color: HOST_COLORS.greyOnPaper,
  },
  avatarRing: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 10,
  },
  avatarImg: {
    width: 74,
    height: 74,
  },
  avatarPlaceholder: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passName: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    color: HOST_COLORS.black,
    textAlign: 'center',
  },
  passHint: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 11.5,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 2,
  },
  lockNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 18,
  },
  lockNoteText: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12,
    color: HOST_COLORS.grey,
  },
  backField: {
    paddingVertical: 6,
  },
  backLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: HOST_COLORS.greyDim,
  },
  backValue: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 17,
    color: HOST_COLORS.grey,
    marginTop: 4,
  },
  backValueActive: {
    color: HOST_COLORS.paper,
  },
  backDivider: {
    height: 1,
    backgroundColor: HOST_COLORS.dividerOnDark,
    marginVertical: 10,
  },
  inputSection: {
    flex: 1,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    color: HOST_COLORS.paper,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
    marginTop: 6,
    marginBottom: 18,
  },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    fontSize: 16,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.semibold,
  },
  validRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  validText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13,
    color: HOST_COLORS.success,
  },
  typoRow: {
    marginTop: 10,
  },
  typoText: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13,
    color: HOST_COLORS.grey,
  },
  typoBold: {
    fontFamily: HOST_FONTS.bold,
    color: HOST_COLORS.paper,
    textDecorationLine: 'underline',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.paper,
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HOST_COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCard: {
    backgroundColor: HOST_COLORS.card,
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.bold,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: HOST_COLORS.dividerOnDark,
    marginLeft: 48,
  },
});
