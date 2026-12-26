import React, { useEffect, useRef, useState } from 'react';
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
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';
import { PaceBarsIcon } from '../../features/discovery/EventDetailsModals';

export interface PaceGroupItem {
  id: string;
  name: string;
  paceRange: string;
  leader: string;
  color: string;
}

export interface HostEventPaceGroupsScreenProps {
  initialGroups?: PaceGroupItem[];
  onBack: () => void;
  onSave?: (groups: PaceGroupItem[]) => void;
  onRemove?: () => void;
}

export const HostEventPaceGroupsScreen: React.FC<HostEventPaceGroupsScreenProps> = ({
  initialGroups = [],
  onBack,
  onSave,
}) => {
  const [groups, setGroups] = useState<PaceGroupItem[]>(initialGroups || []);
  const [editingGroup, setEditingGroup] = useState<PaceGroupItem | null>(null);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPace, setFormPace] = useState('');
  const [formLeader, setFormLeader] = useState('');

  const initialKey = JSON.stringify(initialGroups || []);
  const syncedKeyRef = useRef(initialKey);

  useEffect(() => {
    if (syncedKeyRef.current !== initialKey) {
      syncedKeyRef.current = initialKey;
      setGroups(initialGroups || []);
    }
  }, [initialKey, initialGroups]);

  const openEdit = (grp: PaceGroupItem) => {
    setIsNewGroup(false);
    setEditingGroup(grp);
    setFormName(grp.name);
    setFormPace(grp.paceRange);
    setFormLeader(grp.leader);
  };

  const openAdd = () => {
    const newGrp: PaceGroupItem = {
      id: `grp_${Date.now()}`,
      name: '',
      paceRange: '',
      leader: '',
      color: '#0F1012',
    };
    setIsNewGroup(true);
    setEditingGroup(newGrp);
    setFormName('');
    setFormPace('');
    setFormLeader('');
  };

  const saveModal = () => {
    if (!editingGroup) return;
    const cleanName = formName.trim();
    if (!cleanName) {
      Alert.alert('Missing name', 'Enter a name for this pace group (for example, Steady or Fast).');
      return;
    }
    const updated: PaceGroupItem = {
      ...editingGroup,
      name: cleanName,
      paceRange: formPace.trim(),
      leader: formLeader.trim(),
    };
    if (isNewGroup) {
      setGroups((prev) => [...prev, updated]);
    } else {
      setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    }
    setEditingGroup(null);
  };

  const deleteFromModal = () => {
    if (!editingGroup) return;
    setGroups((prev) => prev.filter((g) => g.id !== editingGroup.id));
    setEditingGroup(null);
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
          <Text style={styles.heading}>Pace groups</Text>
          <Text style={styles.subtitle}>
            People pick one when they book. Each group gets a leader.
          </Text>

          {/* Groups White Card */}
          <View style={styles.whiteCard}>
            {groups.length === 0 ? (
              <View style={styles.groupRow}>
                <View style={styles.groupCopy}>
                  <Text style={styles.groupTitle}>No pace groups yet</Text>
                  <Text style={styles.groupSub}>Add groups so guests can pick a pace when booking.</Text>
                </View>
              </View>
            ) : (
              groups.map((grp, idx) => {
                const hasLeader =
                  Boolean(grp.leader?.trim()) && grp.leader.toLowerCase() !== 'add one';
                const lowerName = (grp.name || '').toLowerCase();
                const levelIndex =
                  lowerName.includes('easy') || lowerName.includes('new') || lowerName.includes('beginner')
                    ? 0
                    : lowerName.includes('fast') ||
                      lowerName.includes('regular') ||
                      lowerName.includes('advanced') ||
                      lowerName.includes('hard')
                    ? 2
                    : lowerName.includes('medium') ||
                      lowerName.includes('moderate') ||
                      lowerName.includes('steady')
                    ? 1
                    : Math.min(2, idx);
                return (
                  <React.Fragment key={grp.id}>
                    {idx > 0 && <View style={styles.divider} />}
                    <View style={styles.groupRow}>
                      <PaceBarsIcon levelIndex={levelIndex} size={32} />
                      <View style={styles.groupCopy}>
                        <Text style={styles.groupTitle}>{grp.name}</Text>
                        <Text style={styles.groupSub}>
                          {grp.paceRange}.{' '}
                          {hasLeader ? (
                            <Text style={styles.groupSub}>{`Leader: ${grp.leader}`}</Text>
                          ) : (
                          <Text style={styles.noLeaderText}>No leader yet</Text>
                        )}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => openEdit(grp)} activeOpacity={0.75}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                </React.Fragment>
              );
            })
            )}
          </View>

          <TouchableOpacity onPress={openAdd} activeOpacity={0.86} style={styles.addBtn}>
            <Ionicons name="add" size={18} color="#111214" />
            <Text style={styles.addBtnText}>Add another group</Text>
          </TouchableOpacity>

          <Text style={styles.helperCaption}>
            No leader yet? You lead that group. Add a co-host to lead it instead.
          </Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoHeader}>What guests see when they book</Text>
            <Text style={styles.infoBody}>
              Pick a pace, then see how many people are in it and their first names. Nobody sees times or rankings.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (onSave) onSave(groups);
              else onBack();
            }}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Save pace groups</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Edit/Add Modal */}
      <Modal
        visible={Boolean(editingGroup)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingGroup(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setEditingGroup(null)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>
                {isNewGroup ? 'Add pace group' : 'Edit pace group'}
              </Text>
              <TouchableOpacity
                onPress={() => setEditingGroup(null)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Group name</Text>
            <TextInput
              style={styles.modalInput}
              value={formName}
              onChangeText={setFormName}
              placeholder="e.g. Steady"
              placeholderTextColor="#9A9994"
            />

            <Text style={styles.modalLabel}>Pace range</Text>
            <TextInput
              style={styles.modalInput}
              value={formPace}
              onChangeText={setFormPace}
              placeholder="e.g. 10 to 12 min/km"
              placeholderTextColor="#9A9994"
            />

            <Text style={styles.modalLabel}>Group leader (optional)</Text>
            <TextInput
              style={styles.modalInput}
              value={formLeader}
              onChangeText={setFormLeader}
              placeholder="Leave blank if no leader yet"
              placeholderTextColor="#9A9994"
            />

            <TouchableOpacity onPress={saveModal} activeOpacity={0.88} style={styles.modalSaveBtn}>
              <Text style={styles.blackPillText}>Save</Text>
            </TouchableOpacity>

            {!isNewGroup && groups.length > 0 && (
              <TouchableOpacity onPress={deleteFromModal} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Remove group</Text>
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
    paddingHorizontal: 16,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  barsWrap: {
    width: 24,
    gap: 3,
    marginRight: 12,
    alignItems: 'flex-start',
  },
  barLine: {
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#D6D4CC',
  },
  barLineActive: {
    backgroundColor: '#111214',
  },
  groupCopy: {
    flex: 1,
    paddingRight: 10,
  },
  groupTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  groupSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  noLeaderText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12,
    color: '#B9382C',
  },
  editLink: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEBE6',
  },
  addBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  addBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  helperCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
    marginTop: 12,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginTop: 16,
  },
  infoHeader: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginBottom: 6,
  },
  infoBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#111214',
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
  modalLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginTop: 10,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#111214',
  },
  modalSaveBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  deleteBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
  },
  deleteText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#B9382C',
    textDecorationLine: 'underline',
  },
});
