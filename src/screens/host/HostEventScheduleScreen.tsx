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

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
}

export interface HostEventScheduleScreenProps {
  initialSchedule?: ScheduleItem[];
  eventStartTime?: string;
  eventDuration?: string;
  onBack: () => void;
  onSave?: (schedule: ScheduleItem[]) => void;
}

const parseTimeMinutes = (raw?: string): number | null => {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  if (Number.isNaN(hours) || Number.isNaN(mins) || mins < 0 || mins > 59) return null;
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  if (!period && (hours < 0 || hours > 23)) return null;
  return hours * 60 + mins;
};

const parseDurationMinutes = (raw?: string): number => {
  const upper = (raw || '2 HR').toUpperCase();
  if (upper.includes('HALF')) return 240;
  const num = parseFloat(upper);
  if (!Number.isNaN(num) && num > 0) return Math.round(num * 60);
  return 120;
};

export const HostEventScheduleScreen: React.FC<HostEventScheduleScreenProps> = ({
  initialSchedule = [],
  eventStartTime,
  eventDuration,
  onBack,
  onSave,
}) => {
  const [schedule, setSchedule] = useState<ScheduleItem[]>(initialSchedule || []);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [isNewItem, setIsNewItem] = useState(false);

  const initialKey = JSON.stringify(initialSchedule || []);
  const syncedKeyRef = useRef(initialKey);

  useEffect(() => {
    if (syncedKeyRef.current !== initialKey) {
      syncedKeyRef.current = initialKey;
      setSchedule(initialSchedule || []);
    }
  }, [initialKey, initialSchedule]);

  const startMins = parseTimeMinutes(eventStartTime);
  const endMins = startMins !== null ? startMins + parseDurationMinutes(eventDuration) : null;

  const isOutOfEventWindow = (timeStr: string): boolean => {
    const mins = parseTimeMinutes(timeStr);
    if (mins === null) return true;
    if (startMins === null || endMins === null) return false;
    // Allow 30 minutes early arrival window before official start
    const adjusted = mins < startMins - 180 && endMins > 24 * 60 ? mins + 24 * 60 : mins;
    return adjusted < startMins - 30 || adjusted > endMins;
  };

  const handleOpenAdd = () => {
    setIsNewItem(true);
    setEditingItem({
      id: `item_${Date.now()}`,
      time: '8:30 AM',
      title: '',
    });
    setEditTime('8:30 AM');
    setEditTitle('');
  };

  const handleOpenEdit = (item: ScheduleItem) => {
    setIsNewItem(false);
    setEditingItem(item);
    setEditTime(item.time);
    setEditTitle(item.title);
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const cleanTime = editTime.trim();
    const cleanTitle = editTitle.trim();
    if (!cleanTime || parseTimeMinutes(cleanTime) === null) {
      Alert.alert('Invalid time', 'Enter a valid time like 6:00 AM or 18:30.');
      return;
    }
    if (!cleanTitle) {
      Alert.alert('Missing description', 'Enter what happens at this time.');
      return;
    }
    const updated = { ...editingItem, time: cleanTime, title: cleanTitle };
    if (isNewItem) {
      setSchedule((prev) => [...prev, updated]);
    } else {
      setSchedule((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    }
    setEditingItem(null);
  };

  const handleDelete = () => {
    if (!editingItem) return;
    setSchedule((prev) => prev.filter((it) => it.id !== editingItem.id));
    setEditingItem(null);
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
          <Text style={styles.heading}>Schedule</Text>
          <Text style={styles.subtitle}>
            So people know when to arrive and when they&apos;ll be done.
          </Text>

          {/* Stacked White Timeline Cards */}
          {schedule.length === 0 ? (
            <View style={styles.itemCard}>
              <Text style={styles.itemTitle}>No schedule lines added yet</Text>
            </View>
          ) : (
            schedule.map((item) => {
              const outOfRange = isOutOfEventWindow(item.time);
              return (
                <View key={item.id} style={styles.itemCard}>
                  <View style={{ width: 74, marginRight: 10 }}>
                    <Text style={styles.itemTime}>{item.time}</Text>
                    {outOfRange && (
                      <Text style={{ fontSize: 10, color: '#B45309', fontFamily: ONBOARDING_FONTS.semibold, marginTop: 2 }}>
                        Outside hours
                      </Text>
                    )}
                  </View>
                  <Text style={styles.itemTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleOpenEdit(item)}
                    activeOpacity={0.8}
                    style={styles.dotsBtn}
                    accessibilityLabel={`Edit ${item.title}`}
                  >
                    <Ionicons name="ellipsis-horizontal" size={16} color="#111214" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          <TouchableOpacity onPress={handleOpenAdd} activeOpacity={0.86} style={styles.addBtn}>
            <Ionicons name="add" size={18} color="#111214" />
            <Text style={styles.addBtnText}>Add a line</Text>
          </TouchableOpacity>

          <Text style={styles.helperCaption}>
            Times outside the event&apos;s start and end get a warning so you can fix them.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (onSave) onSave(schedule);
              else onBack();
            }}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Save schedule</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Edit/Add Line Modal */}
      <Modal
        visible={Boolean(editingItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingItem(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setEditingItem(null)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>
                {isNewItem ? 'Add schedule line' : 'Edit schedule line'}
              </Text>
              <TouchableOpacity
                onPress={() => setEditingItem(null)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Time</Text>
            <TextInput
              style={styles.modalInput}
              value={editTime}
              onChangeText={setEditTime}
              placeholder="e.g. 5:10 AM"
              placeholderTextColor="#9A9994"
            />

            <Text style={styles.modalLabel}>What happens</Text>
            <TextInput
              style={styles.modalInput}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="e.g. Start walking"
              placeholderTextColor="#9A9994"
            />

            <TouchableOpacity onPress={handleSaveEdit} activeOpacity={0.88} style={styles.modalSaveBtn}>
              <Text style={styles.blackPillText}>Save</Text>
            </TouchableOpacity>

            {!isNewItem && (
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Delete line</Text>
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
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
  },
  itemTime: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    width: 74,
  },
  itemTitle: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#111214',
    paddingRight: 10,
  },
  dotsBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#ECEBE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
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
    marginTop: 14,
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
