import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  StatusBar,
  TextInput,
  ScrollView,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';
import { extractDateParts } from '../../utils/ticketQr';
import { useWebModalBackHandler } from '../../components/common/LocationSelectorModal';

export interface HostDatePickerSheetProps {
  visible?: boolean;
  initialDate?: number;
  initialIsoDate?: string;
  initialHour?: string;
  initialMinute?: string;
  initialAmpm?: string;
  initialEndHour?: string;
  initialEndMinute?: string;
  initialEndAmpm?: string;
  initialDuration?: string;
  onClose: () => void;
  onDone: (
    selectedDate: number,
    timeStr: string,
    ampm: string,
    monthYearStr?: string,
    isoDate?: string,
    extra?: { endTime: string; endAmpm: string; durationLabel?: string }
  ) => void;
  isStandaloneScreen?: boolean;
}

const CLOCK_SIZE = 216;
const CLOCK_CENTER = CLOCK_SIZE / 2;
const CLOCK_LABEL_RADIUS = 80;
const CLOCK_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const CLOCK_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const to24Hour = (h12: number, m: number, period: string): number => {
  const safeH = Math.max(1, Math.min(12, h12 || 12));
  const h24 = period === 'PM' ? (safeH === 12 ? 12 : safeH + 12) : safeH === 12 ? 0 : safeH;
  return h24 * 60 + Math.max(0, Math.min(59, m || 0));
};

const fromTotalMinutes = (total: number): { hour: string; minute: string; ampm: string } => {
  const normalized = ((total % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour: String(h12).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    ampm: period,
  };
};

const durationToMinutes = (dur?: string): number => {
  const lower = (dur || '').toLowerCase();
  if (lower.includes('half')) return 240;
  const match = lower.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 120;
  const num = parseFloat(match[1]);
  if (lower.includes('min') && !lower.includes('hr')) return Math.round(num);
  return Math.round(num * 60);
};

const formatDurationFromMinutes = (mins: number): string => {
  if (mins <= 0) return '1 hr';
  if (mins === 240) return 'Half day';
  if (mins % 60 === 0) return `${mins / 60} hr`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} hr ${m} min` : `${m} min`;
};

interface AnalogClockPickerProps {
  mode: 'hour' | 'minute';
  hourValue: number;
  minuteValue: number;
  onSelectHour: (h: number, commit?: boolean) => void;
  onSelectMinute: (m: number, commit?: boolean) => void;
}

const AnalogClockPicker: React.FC<AnalogClockPickerProps> = ({
  mode,
  hourValue,
  minuteValue,
  onSelectHour,
  onSelectMinute,
}) => {
  const modeRef = useRef(mode);
  const onSelectHourRef = useRef(onSelectHour);
  const onSelectMinuteRef = useRef(onSelectMinute);
  modeRef.current = mode;
  onSelectHourRef.current = onSelectHour;
  onSelectMinuteRef.current = onSelectMinute;

  const pickFromPoint = (x: number, y: number, commit: boolean) => {
    const dx = x - CLOCK_CENTER;
    const dy = y - CLOCK_CENTER;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (modeRef.current === 'hour') {
      const snapped = Math.round(deg / 30) % 12;
      const h = snapped === 0 ? 12 : snapped;
      onSelectHourRef.current(h, commit);
    } else {
      const m = Math.round(deg / 6) % 60;
      onSelectMinuteRef.current(m, commit);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        pickFromPoint(e.nativeEvent.locationX, e.nativeEvent.locationY, false);
      },
      onPanResponderMove: (e) => {
        pickFromPoint(e.nativeEvent.locationX, e.nativeEvent.locationY, false);
      },
      onPanResponderRelease: (e) => {
        pickFromPoint(e.nativeEvent.locationX, e.nativeEvent.locationY, true);
      },
    })
  ).current;

  const angleDeg = mode === 'hour' ? (hourValue % 12) * 30 : minuteValue * 6;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const knobX = CLOCK_CENTER + CLOCK_LABEL_RADIUS * Math.cos(angleRad);
  const knobY = CLOCK_CENTER + CLOCK_LABEL_RADIUS * Math.sin(angleRad);
  const items = mode === 'hour' ? CLOCK_HOURS : CLOCK_MINUTES;

  return (
    <View style={styles.clockWrap}>
      <View style={styles.clockDial} {...panResponder.panHandlers}>
        {/* Hand */}
        <View
          pointerEvents="none"
          style={[
            styles.clockHandContainer,
            { transform: [{ rotate: `${angleDeg}deg` }] },
          ]}
        >
          <View style={styles.clockHandLine} />
        </View>

        {/* Center dot */}
        <View pointerEvents="none" style={styles.clockCenterDot} />

        {/* Selected knob (shows exact minute even when between 5-min ticks) */}
        <View
          pointerEvents="none"
          style={[
            styles.clockKnob,
            {
              left: knobX - 18,
              top: knobY - 18,
            },
          ]}
        >
          <Text style={styles.clockKnobText}>
            {mode === 'hour' ? String(hourValue) : String(minuteValue).padStart(2, '0')}
          </Text>
        </View>

        {/* Labels */}
        {items.map((val, idx) => {
          const itemAngle = ((idx * 30 - 90) * Math.PI) / 180;
          const lx = CLOCK_CENTER + CLOCK_LABEL_RADIUS * Math.cos(itemAngle);
          const ly = CLOCK_CENTER + CLOCK_LABEL_RADIUS * Math.sin(itemAngle);
          const isSelected = mode === 'hour' ? hourValue === val : minuteValue === val;
          return (
            <View
              key={`clock-${mode}-${val}`}
              pointerEvents="none"
              style={[
                styles.clockLabelCell,
                {
                  left: lx - 18,
                  top: ly - 18,
                },
              ]}
            >
              <Text style={[styles.clockLabelText, isSelected && styles.clockLabelTextSelected]}>
                {mode === 'hour' ? String(val) : String(val).padStart(2, '0')}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.clockHint}>
        {mode === 'hour'
          ? 'Tap or drag to choose hour'
          : 'Tap or drag anywhere for exact minute (00–59)'}
      </Text>
    </View>
  );
};

const DAYS_OF_WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const toIsoDate = (y: number, m: number, d: number): string =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const buildMonthGrid = (year: number, month: number): number[][] => {
  const firstDow = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
  const mondayOffset = (firstDow + 6) % 7; // 0=Mon..6=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const weeks: number[][] = [];
  let currentWeek: number[] = new Array(mondayOffset).fill(0);

  for (let d = 1; d <= daysInMonth; d++) {
    currentWeek.push(d);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) currentWeek.push(0);
    weeks.push(currentWeek);
  }
  return weeks;
};

export const HostDatePickerSheet: React.FC<HostDatePickerSheetProps> = ({
  visible = true,
  initialDate,
  initialIsoDate,
  initialHour = '06',
  initialMinute = '00',
  initialAmpm = 'AM',
  initialEndHour,
  initialEndMinute,
  initialEndAmpm,
  initialDuration = '2 hr',
  onClose,
  onDone,
  isStandaloneScreen = false,
}) => {
  useWebModalBackHandler(visible && !isStandaloneScreen, onClose);
  const initialResolved = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (initialIsoDate) {
      const p = extractDateParts(initialIsoDate);
      const cand = new Date(p.year, p.month, p.day);
      if (cand >= today) {
        return { year: p.year, month: p.month, day: p.day };
      }
    }
    const targetDay = initialDate || today.getDate();
    return { year: today.getFullYear(), month: today.getMonth(), day: targetDay };
  }, [initialIsoDate, initialDate]);

  const computeDefaultEnd = () => {
    if (initialEndHour && initialEndMinute && initialEndAmpm) {
      return {
        hour: initialEndHour.padStart(2, '0'),
        minute: initialEndMinute.padStart(2, '0'),
        ampm: initialEndAmpm,
      };
    }
    const startMins = to24Hour(
      parseInt(initialHour || '6', 10),
      parseInt(initialMinute || '0', 10),
      initialAmpm || 'AM'
    );
    return fromTotalMinutes(startMins + durationToMinutes(initialDuration));
  };

  const [viewYear, setViewYear] = useState<number>(initialResolved.year);
  const [viewMonth, setViewMonth] = useState<number>(initialResolved.month);
  const [selectedYear, setSelectedYear] = useState<number>(initialResolved.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialResolved.month);
  const [selectedDay, setSelectedDay] = useState<number>(initialResolved.day);

  const [hour, setHour] = useState<string>((initialHour || '06').padStart(2, '0'));
  const [minute, setMinute] = useState<string>((initialMinute || '00').padStart(2, '0'));
  const [ampm, setAmpm] = useState<string>(initialAmpm || 'AM');

  const [endHour, setEndHour] = useState<string>(() => computeDefaultEnd().hour);
  const [endMinute, setEndMinute] = useState<string>(() => computeDefaultEnd().minute);
  const [endAmpm, setEndAmpm] = useState<string>(() => computeDefaultEnd().ampm);

  const [activeTarget, setActiveTarget] = useState<'start' | 'end'>('start');
  const [clockMode, setClockMode] = useState<'hour' | 'minute'>('hour');

  useEffect(() => {
    if (visible) {
      setViewYear(initialResolved.year);
      setViewMonth(initialResolved.month);
      setSelectedYear(initialResolved.year);
      setSelectedMonth(initialResolved.month);
      setSelectedDay(initialResolved.day);
      setHour((initialHour || '06').padStart(2, '0'));
      setMinute((initialMinute || '00').padStart(2, '0'));
      setAmpm(initialAmpm || 'AM');
      const defEnd = computeDefaultEnd();
      setEndHour(defEnd.hour);
      setEndMinute(defEnd.minute);
      setEndAmpm(defEnd.ampm);
      setActiveTarget('start');
      setClockMode('hour');
    }
  }, [visible, initialResolved, initialHour, initialMinute, initialAmpm, initialEndHour, initialEndMinute, initialEndAmpm, initialDuration]);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isAtCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const monthWeeks = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const handlePrevMonth = () => {
    if (isAtCurrentMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const currentHourStr = activeTarget === 'start' ? hour : endHour;
  const currentMinuteStr = activeTarget === 'start' ? minute : endMinute;
  const currentAmpm = activeTarget === 'start' ? ampm : endAmpm;

  const setCurrentHour = (val: string) => {
    if (activeTarget === 'start') setHour(val);
    else setEndHour(val);
  };
  const setCurrentMinute = (val: string) => {
    if (activeTarget === 'start') setMinute(val);
    else setEndMinute(val);
  };
  const setCurrentAmpm = (val: string) => {
    if (activeTarget === 'start') setAmpm(val);
    else setEndAmpm(val);
  };

  const handleManualHourChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (!digits) {
      setCurrentHour('');
      return;
    }
    const num = parseInt(digits, 10);
    if (num >= 1 && num <= 12) {
      setCurrentHour(digits);
    } else if (num > 12) {
      setCurrentHour('12');
    } else {
      setCurrentHour(digits);
    }
  };

  const handleManualHourBlur = () => {
    const num = parseInt(currentHourStr || '12', 10);
    const clamped = Number.isFinite(num) ? Math.max(1, Math.min(12, num)) : 12;
    setCurrentHour(String(clamped).padStart(2, '0'));
  };

  const handleManualMinuteChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (!digits) {
      setCurrentMinute('');
      return;
    }
    const num = parseInt(digits, 10);
    if (num >= 0 && num <= 59) {
      setCurrentMinute(digits);
    } else if (num > 59) {
      setCurrentMinute('59');
    }
  };

  const handleManualMinuteBlur = () => {
    const num = parseInt(currentMinuteStr || '0', 10);
    const clamped = Number.isFinite(num) ? Math.max(0, Math.min(59, num)) : 0;
    setCurrentMinute(String(clamped).padStart(2, '0'));
  };

  const activeHourNum = (() => {
    const n = parseInt(currentHourStr || '12', 10);
    if (!Number.isFinite(n) || n < 1 || n > 12) return 12;
    return n;
  })();

  const activeMinuteNum = (() => {
    const n = parseInt(currentMinuteStr || '0', 10);
    if (!Number.isFinite(n) || n < 0 || n > 59) return 0;
    return n;
  })();

  const content = (
    <View style={styles.sheetContainer}>
      <View style={styles.handleBar} />

      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>When is it?</Text>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel="Close date picker"
        >
          <Ionicons name="close" size={19} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.sheetScrollContent}
      >

      <View style={styles.monthHeaderRow}>
        <Text style={styles.monthLabel}>
          {FULL_MONTH_NAMES[viewMonth]} {viewYear}
        </Text>
        <View style={styles.monthNavGroup}>
          <TouchableOpacity
            onPress={handlePrevMonth}
            disabled={isAtCurrentMonth}
            activeOpacity={0.75}
            style={[styles.monthNavBtn, isAtCurrentMonth && styles.monthNavBtnDisabled]}
            accessibilityLabel="Previous month"
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={isAtCurrentMonth ? '#B8B7B2' : '#111214'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextMonth}
            activeOpacity={0.75}
            style={styles.monthNavBtn}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={16} color="#111214" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.daysHeaderRow}>
        {DAYS_OF_WEEK.map((d, idx) => (
          <Text key={`dow-${idx}`} style={styles.dowText}>
            {d}
          </Text>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {monthWeeks.map((week, wIdx) => (
          <View key={`week-${wIdx}`} style={styles.weekRow}>
            {week.map((dayNum, dIdx) => {
              if (dayNum === 0) {
                return <View key={`empty-${dIdx}`} style={styles.dayCell} />;
              }
              const cellDate = new Date(viewYear, viewMonth, dayNum);
              const isPast = cellDate < todayStart;
              const isSelected =
                dayNum === selectedDay &&
                viewMonth === selectedMonth &&
                viewYear === selectedYear;
              return (
                <TouchableOpacity
                  key={`day-${dayNum}`}
                  disabled={isPast}
                  onPress={() => {
                    setSelectedYear(viewYear);
                    setSelectedMonth(viewMonth);
                    setSelectedDay(dayNum);
                  }}
                  activeOpacity={0.8}
                  style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isPast && styles.dayTextPast,
                      isSelected && styles.dayTextSelected,
                    ]}
                  >
                    {dayNum}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Start / End Tabs */}
      <View style={styles.targetTabsRow}>
        <TouchableOpacity
          onPress={() => {
            setActiveTarget('start');
            setClockMode('hour');
          }}
          activeOpacity={0.85}
          style={[styles.targetTab, activeTarget === 'start' && styles.targetTabActive]}
        >
          <Text style={[styles.targetTabLabel, activeTarget === 'start' && styles.targetTabLabelActive]}>
            Start time
          </Text>
          <Text style={[styles.targetTabValue, activeTarget === 'start' && styles.targetTabValueActive]}>
            {(hour || '12').padStart(2, '0')}:{(minute || '00').padStart(2, '0')} {ampm}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setActiveTarget('end');
            setClockMode('hour');
          }}
          activeOpacity={0.85}
          style={[styles.targetTab, activeTarget === 'end' && styles.targetTabActive]}
        >
          <Text style={[styles.targetTabLabel, activeTarget === 'end' && styles.targetTabLabelActive]}>
            End time
          </Text>
          <Text style={[styles.targetTabValue, activeTarget === 'end' && styles.targetTabValueActive]}>
            {(endHour || '12').padStart(2, '0')}:{(endMinute || '00').padStart(2, '0')} {endAmpm}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Manual Time Input + AM/PM Row */}
      <View style={styles.timePickerRow}>
        <TextInput
          value={currentHourStr}
          onChangeText={handleManualHourChange}
          onFocus={() => setClockMode('hour')}
          onBlur={handleManualHourBlur}
          keyboardType="number-pad"
          maxLength={2}
          selectTextOnFocus
          style={[styles.timeBoxInput, clockMode === 'hour' && styles.timeBoxActive]}
          accessibilityLabel={`${activeTarget} hour`}
        />
        <Text style={styles.timeColon}>:</Text>
        <TextInput
          value={currentMinuteStr}
          onChangeText={handleManualMinuteChange}
          onFocus={() => setClockMode('minute')}
          onBlur={handleManualMinuteBlur}
          keyboardType="number-pad"
          maxLength={2}
          selectTextOnFocus
          style={[styles.timeBoxInput, clockMode === 'minute' && styles.timeBoxActive]}
          accessibilityLabel={`${activeTarget} minute`}
        />

        <View style={styles.ampmWrap}>
          {['AM', 'PM'].map((period) => {
            const active = currentAmpm === period;
            return (
              <TouchableOpacity
                key={period}
                onPress={() => setCurrentAmpm(period)}
                activeOpacity={0.85}
                style={[styles.ampmPill, active && styles.ampmPillActive]}
              >
                <Text style={[styles.ampmText, active && styles.ampmTextActive]}>
                  {period}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Interactive Analog Clock Picker */}
      <AnalogClockPicker
        mode={clockMode}
        hourValue={activeHourNum}
        minuteValue={activeMinuteNum}
        onSelectHour={(h, commit) => {
          setCurrentHour(String(h).padStart(2, '0'));
          if (commit) setClockMode('minute');
        }}
        onSelectMinute={(m) => {
          setCurrentMinute(String(m).padStart(2, '0'));
        }}
      />

      <Text style={styles.noticeCaption}>
        Events need at least 2 hours&apos; notice so people can book.
      </Text>
      </ScrollView>

      <TouchableOpacity
        onPress={() => {
          const safeSH = String(Math.max(1, Math.min(12, parseInt(hour || '12', 10) || 12))).padStart(2, '0');
          const safeSM = String(Math.max(0, Math.min(59, parseInt(minute || '0', 10) || 0))).padStart(2, '0');
          const safeEH = String(Math.max(1, Math.min(12, parseInt(endHour || '12', 10) || 12))).padStart(2, '0');
          const safeEM = String(Math.max(0, Math.min(59, parseInt(endMinute || '0', 10) || 0))).padStart(2, '0');

          const startTotal = to24Hour(parseInt(safeSH, 10), parseInt(safeSM, 10), ampm);
          const endTotal = to24Hour(parseInt(safeEH, 10), parseInt(safeEM, 10), endAmpm);
          let diffMins = endTotal - startTotal;
          if (diffMins <= 0) diffMins += 1440;

          const iso = toIsoDate(selectedYear, selectedMonth, selectedDay);
          const monthYearStr = `${SHORT_MONTH_NAMES[selectedMonth]} ${selectedYear}`;
          onDone(selectedDay, `${safeSH}:${safeSM}`, ampm, monthYearStr, iso, {
            endTime: `${safeEH}:${safeEM}`,
            endAmpm,
            durationLabel: formatDurationFromMinutes(diffMins),
          });
        }}
        activeOpacity={0.88}
        style={styles.doneBtn}
      >
        <Text style={styles.doneBtnText}>Done</Text>
      </TouchableOpacity>
    </View>
  );

  if (isStandaloneScreen) {
    return (
      <SafeAreaView style={styles.standaloneSafeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.standaloneBackdrop}>{content}</View>
      </SafeAreaView>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>{content}</Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  standaloneSafeArea: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  standaloneBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    maxHeight: '92%',
  },
  sheetScrollContent: {
    paddingBottom: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4C2BA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#111214',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
  },
  monthNavGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  monthNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavBtnDisabled: {
    opacity: 0.45,
  },
  daysHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dowText: {
    width: 38,
    textAlign: 'center',
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#7A7974',
  },
  calendarGrid: {
    gap: 4,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    backgroundColor: '#0F1012',
  },
  dayText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13.5,
    color: '#111214',
  },
  dayTextPast: {
    color: '#B8B7B2',
  },
  dayTextSelected: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#FFFFFF',
  },
  targetTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  targetTab: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  targetTabActive: {
    backgroundColor: '#0F1012',
  },
  targetTabLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#7A7974',
  },
  targetTabLabelActive: {
    color: '#B8B7B2',
  },
  targetTabValue: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    marginTop: 2,
  },
  targetTabValueActive: {
    color: '#FFFFFF',
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  timeBoxInput: {
    width: 62,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    textAlign: 'center',
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 22,
    color: '#111214',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  timeBoxActive: {
    borderColor: '#0F1012',
  },
  clockWrap: {
    alignItems: 'center',
    marginTop: 14,
  },
  clockDial: {
    width: CLOCK_SIZE,
    height: CLOCK_SIZE,
    borderRadius: CLOCK_SIZE / 2,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  clockHandContainer: {
    position: 'absolute',
    width: CLOCK_SIZE,
    height: CLOCK_SIZE,
    alignItems: 'center',
  },
  clockHandLine: {
    width: 2.5,
    height: CLOCK_LABEL_RADIUS,
    backgroundColor: '#0F1012',
    marginTop: CLOCK_CENTER - CLOCK_LABEL_RADIUS,
    borderRadius: 2,
  },
  clockCenterDot: {
    position: 'absolute',
    left: CLOCK_CENTER - 4,
    top: CLOCK_CENTER - 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0F1012',
  },
  clockKnob: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockKnobText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  clockLabelCell: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockLabelText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#111214',
  },
  clockLabelTextSelected: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  clockHint: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#7A7974',
    marginTop: 8,
  },
  timeColon: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 20,
    color: '#111214',
  },
  ampmWrap: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 4,
    marginLeft: 6,
  },
  ampmPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  ampmPillActive: {
    backgroundColor: '#0F1012',
  },
  ampmText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#111214',
  },
  ampmTextActive: {
    color: '#FFFFFF',
  },
  noticeCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    textAlign: 'center',
    marginTop: 14,
    marginBottom: 16,
  },
  doneBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
});
