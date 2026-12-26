import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SawtoothRibbonSticker } from '../../components/common/AltCrewGraphics';
import { useApp } from '../../store/AppContext';

interface Screen20AccountDeletedProps {
  onBack: () => void;
  userName?: string;
}

export const Screen20AccountDeleted: React.FC<Screen20AccountDeletedProps> = ({
  onBack,
  userName,
}) => {
  const { user } = useApp();
  const displayName = userName || user?.name || 'Athlete';

  return (
    <View style={styles.container}>
      {/* Top Bar: Back Button */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={20} color="#08090C" />
        </TouchableOpacity>
      </View>

      {/* Centered Message Block */}
      <View style={styles.contentBlock}>
        {/* Pink Jagged 'DELETED' Tape Ribbon */}
        <SawtoothRibbonSticker
          text="DELETED"
          color="#FFA1B2"
          textColor="#08090C"
          width={110}
          height={30}
          fontSize={13}
          rotation="-2deg"
          style={{ marginBottom: 16 }}
        />

        {/* Big Bold Woodblock Headline */}
        <Text style={styles.headline}>
          YOUR ACCOUNT{'\n'}IS DELETED
        </Text>

        {/* Subtitle Message */}
        <Text style={styles.subtitle}>
          A confirmation SMS is on its way. Thanks for showing up, {displayName}. You’re welcome back any time.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentBlock: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 80,
  },
  deletedRibbon: {
    width: 101,
    height: 38,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  headline: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFF2DC',
    letterSpacing: -1.5,
    fontFamily: 'sans-serif-condensed',
    lineHeight: 50,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: '#94A3B8',
    fontWeight: '500',
    maxWidth: '92%',
  },
});
