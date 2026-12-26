import { Linking, Alert, Platform } from 'react-native';

export const ALTRCEW_OFFICIAL_INSTAGRAM_URL =
  'https://www.instagram.com/altcrew_app?stkn=MWs3NWd2b3gyZ3l4Nw==';
export const ALTRCEW_INSTAGRAM_HANDLE = '@altcrew_app';
export const ALTRCEW_BASE_DOMAIN = 'altcrew.app';

/**
 * Universal clipboard utility that works across Expo Web and Native React Native
 */
export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    }

    return false;
  } catch (error) {
    console.log('[INSTAGRAM] Clipboard write warning:', error);
    return false;
  }
};

/**
 * Open Altcrew's official Instagram page:
 * https://www.instagram.com/altcrew_app?stkn=MWs3NWd2b3gyZ3l4Nw==
 * Tries deep linking into native Instagram app first, falls back to web URL.
 */
export const openOfficialInstagram = async (): Promise<void> => {
  const nativeAppUrl = 'instagram://user?username=altcrew_app';
  const webUrl = ALTRCEW_OFFICIAL_INSTAGRAM_URL;

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.open(webUrl, '_blank');
        return;
      }
    }

    const canOpen = await Linking.canOpenURL(nativeAppUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(nativeAppUrl);
    } else {
      await Linking.openURL(webUrl);
    }
  } catch (err) {
    try {
      await Linking.openURL(webUrl);
    } catch {
      Alert.alert(
        'Altcrew Instagram',
        `Visit our official page:\n${webUrl}`
      );
    }
  }
};

/**
 * Generates an event-specific RSVP slug:
 * e.g. "Sunday Morning Run 10K" -> "altcrew.app/e/sunday-morning-run-10k"
 */
export const buildEventRsvpSlug = (title: string): string => {
  const clean = (title || 'event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'crew-session';
};

/**
 * Builds the public RSVP link with optional tracking ref
 */
export const buildPublicRsvpUrl = (title: string, refChannel?: string): string => {
  const slug = buildEventRsvpSlug(title);
  const base = `https://${ALTRCEW_BASE_DOMAIN}/e/${slug}`;
  if (refChannel) {
    return `${base}?ref=${refChannel}`;
  }
  return base;
};

/**
 * Generates a high-converting Instagram caption with RSVP tracking link and tags
 */
export const generateInstagramCaption = (
  event: {
    title: string;
    dateDisplay?: string;
    date?: string;
    venueName?: string;
    location?: string;
    activity?: string;
    hostName?: string;
    communityName?: string;
  },
  trackingUrl: string,
  channel: 'ig_bio' | 'ig_story' | 'ig_reel' | 'whatsapp' | 'altcrew_feature' = 'ig_story'
): string => {
  const eventTitle = (event.title || 'COMMUNITY SESSION').toUpperCase();
  const dateStr = event.dateDisplay || event.date || 'Upcoming this week';
  const venueStr = event.venueName || event.location || 'City Landmark';
  const activityTag = (event.activity || 'Running').replace(/\s+/g, '');
  const crewTag = (event.communityName || 'Altcrew').replace(/\s+/g, '');

  if (channel === 'ig_bio') {
    return `⚡ NEXT UP: ${eventTitle}\n📅 ${dateStr} · 📍 ${venueStr}\n🎟️ Grab your spot via link in bio: ${trackingUrl}\n\nTag ${ALTRCEW_INSTAGRAM_HANDLE} for official reposts & athlete feature!\n#AltCrew #${crewTag} #${activityTag}`;
  }

  if (channel === 'ig_reel') {
    return `🔥 Join our squad for ${eventTitle}!\n\n📅 Date: ${dateStr}\n📍 Venue: ${venueStr}\n🔗 RSVP Link: ${trackingUrl}\n\nTap link sticker or check bio to lock in your pass. Tagging ${ALTRCEW_INSTAGRAM_HANDLE}!\n\n#AltCrew #${crewTag} #${activityTag} #CrewSession #IndiaFitness`;
  }

  if (channel === 'whatsapp') {
    return `*ALTCREW SESSION DROP: ${eventTitle}* 🚀\n\n📅 *When:* ${dateStr}\n📍 *Where:* ${venueStr}\n🎟️ *RSVP & Passes:* ${trackingUrl}\n\nAll paces and athletes welcome. Lock your slot before capacity fills up!`;
  }

  // Default: ig_story
  return `⚡ JOIN THE CREW: ${eventTitle}\n📅 ${dateStr}\n📍 ${venueStr}\n🎟️ Tap the link sticker or visit: ${trackingUrl}\n\nTag ${ALTRCEW_INSTAGRAM_HANDLE} to get featured on the official community feed! 🏃‍♂️💨\n#AltCrew #${crewTag} #${activityTag}`;
};

/**
 * Launches Instagram Story Camera or opens official page with copied caption
 */
export const shareToInstagramStory = async (
  caption: string,
  trackingUrl: string
): Promise<{ success: boolean; message: string }> => {
  // 1. Copy caption and link to clipboard
  const copied = await copyTextToClipboard(caption);

  // 2. Open Instagram Story Camera or app
  const storyUrl = 'instagram://story-camera';
  try {
    if (Platform.OS === 'web') {
      // In web browser, direct to Altcrew Instagram or web instagram
      window.open(ALTRCEW_OFFICIAL_INSTAGRAM_URL, '_blank');
      return {
        success: true,
        message: 'Caption & RSVP link copied! Opening Instagram in a new tab.',
      };
    }

    const canOpen = await Linking.canOpenURL(storyUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(storyUrl);
      return {
        success: true,
        message: 'Story caption & link copied to clipboard! Opening Instagram Story camera.',
      };
    } else {
      await openOfficialInstagram();
      return {
        success: true,
        message: 'Caption copied to clipboard! Opening Instagram page.',
      };
    }
  } catch (err) {
    await openOfficialInstagram();
    return {
      success: true,
      message: 'Caption copied! Opening Instagram.',
    };
  }
};
