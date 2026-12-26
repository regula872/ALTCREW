import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Share,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader } from './HostUI';
import { VectorQRCode } from '../../components/common/AltCrewGraphics';
import { copyTextToClipboard } from '../../services/instagramService';

export interface HostShareScreenProps {
  title?: string;
  subtitle?: string;
  url?: string;
  onClose: () => void;
  onSaveQr?: () => void;
  onShareWhatsApp?: () => void;
  onShareInstagram?: () => void;
  onShareMore?: () => void;
}

export const HostShareScreen: React.FC<HostShareScreenProps> = ({
  title = 'Your Crew',
  subtitle = 'People can scan this to open your page and join.',
  url = 'altcrew.in',
  onClose,
  onSaveQr,
  onShareWhatsApp,
  onShareInstagram,
  onShareMore,
}) => {
  const [format, setFormat] = useState<'story' | 'post'>('story');
  const [copied, setCopied] = useState(false);

  const displayTitle = (title || 'Your Crew').trim();
  const fullUrl = url.startsWith('http') ? url : `https://${url}`;

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
    if (!ok) Share.share({ message: fullUrl }).catch(() => {});
  };

  const handleWhatsApp = async () => {
    if (onShareWhatsApp) {
      onShareWhatsApp();
      return;
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(`Join ${displayTitle} on AltCrew: ${fullUrl}`)}`;
    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) await Linking.openURL(waUrl);
      else await Share.share({ message: `Join ${displayTitle} on AltCrew: ${fullUrl}` });
    } catch {
      Alert.alert('Share', fullUrl);
    }
  };

  const handleInstagram = async () => {
    if (onShareInstagram) {
      onShareInstagram();
      return;
    }
    try {
      await Share.share({ message: `Join ${displayTitle} on AltCrew: ${fullUrl}` });
    } catch {}
  };

  const handleMore = async () => {
    if (onShareMore) {
      onShareMore();
      return;
    }
    try {
      await Share.share({ title: displayTitle, message: `Join ${displayTitle} on AltCrew: ${fullUrl}` });
    } catch {}
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onClose={onClose} title={`Share ${displayTitle}`} />

        <View style={styles.body}>
          {/* Story / Post Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setFormat('story')}
              activeOpacity={0.85}
              style={[styles.toggleBtn, format === 'story' && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, format === 'story' && styles.toggleTextActive]}>
                Story
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setFormat('post')}
              activeOpacity={0.85}
              style={[styles.toggleBtn, format === 'post' && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, format === 'post' && styles.toggleTextActive]}>
                Post
              </Text>
            </TouchableOpacity>
          </View>

          {/* Preview Card */}
          <View
            style={[
              styles.previewCard,
              format === 'story' ? styles.previewStory : styles.previewPost,
            ]}
          >
            <Text style={styles.cardBrand}>altcrew</Text>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {displayTitle}
            </Text>

            <View style={styles.qrWrap}>
              <VectorQRCode code={fullUrl} size={format === 'story' ? 148 : 126} />
            </View>

            {/* Link sticker placeholder */}
            <TouchableOpacity onPress={handleCopy} activeOpacity={0.85} style={styles.stickerPill}>
              <Ionicons name="link" size={14} color={HOST_COLORS.paper} />
              <Text style={styles.stickerText} numberOfLines={1}>
                {copied ? 'Link copied!' : url}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {/* Quick share row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={handleWhatsApp} style={styles.actionItem} activeOpacity={0.85}>
            <View style={styles.actionCircle}>
              <Ionicons name="logo-whatsapp" size={20} color={HOST_COLORS.paper} />
            </View>
            <Text style={styles.actionLabel}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleInstagram} style={styles.actionItem} activeOpacity={0.85}>
            <View style={styles.actionCircle}>
              <Ionicons name="logo-instagram" size={20} color={HOST_COLORS.paper} />
            </View>
            <Text style={styles.actionLabel}>Instagram</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => (onSaveQr ? onSaveQr() : Alert.alert('QR saved', 'Saved to photos.'))}
            style={styles.actionItem}
            activeOpacity={0.85}
          >
            <View style={styles.actionCircle}>
              <Ionicons name="download-outline" size={20} color={HOST_COLORS.paper} />
            </View>
            <Text style={styles.actionLabel}>Save QR</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleMore} style={styles.actionItem} activeOpacity={0.85}>
            <View style={styles.actionCircle}>
              <Ionicons name="ellipsis-horizontal" size={20} color={HOST_COLORS.paper} />
            </View>
            <Text style={styles.actionLabel}>More</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  body: { flex: 1, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: HOST_COLORS.card,
    borderRadius: 999,
    padding: 4,
    width: 210,
    marginBottom: 20,
  },
  toggleBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: { backgroundColor: HOST_COLORS.paper },
  toggleText: { fontFamily: HOST_FONTS.semibold, fontSize: 13, color: HOST_COLORS.grey },
  toggleTextActive: { fontFamily: HOST_FONTS.bold, color: HOST_COLORS.black },
  previewCard: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewStory: {
    width: 256,
    height: 392,
  },
  previewPost: {
    width: 296,
    height: 296,
  },
  cardBrand: {
    fontFamily: HOST_FONTS.extrabold,
    fontSize: 13,
    color: HOST_COLORS.greyOnPaper,
    letterSpacing: 0.4,
  },
  cardTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.black,
    textAlign: 'center',
  },
  qrWrap: {
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  stickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: HOST_COLORS.black,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  stickerText: { fontFamily: HOST_FONTS.bold, fontSize: 12, color: HOST_COLORS.paper },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    marginTop: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  actionItem: { alignItems: 'center', gap: 6 },
  actionCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontFamily: HOST_FONTS.medium, fontSize: 11.5, color: HOST_COLORS.grey },
});
