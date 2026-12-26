import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';
import { EventBuilderHeader } from './EventBuilderHeader';
import { HostDatePickerSheet } from './HostDatePickerSheet';
import { extractDateParts } from '../../utils/ticketQr';

export interface EventWhenData {
  date: string;
  time: string;
  ampm: string;
  duration: string;
  isWeekly: boolean;
}

export interface HostEventWhenScreenProps {
  initialData?: Partial<EventWhenData>;
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (data: EventWhenData) => void;
  onOpenDatePicker?: () => void;
}

type RepeatMode = 'once' | 'weekly' | 'multi';

const toIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const formatHumanDate = (iso: string): string => {
  const { year, month, day } = extractDateParts(iso);
  const d = new Date(year, month, day);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${dayNames[d.getDay()]}, ${monthNames[d.getMonth()]} ${d.getDate()}`;
};

const buildNextDays = (count = 8) => {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const results: { day: string; date: number; isoDate: string }[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  for (let i = 0; i < count; i++) {
    results.push({
      day: dayNames[cursor.getDay()],
      date: cursor.getDate(),
      isoDate: toIsoDate(cursor),
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return results;
};

const QUICK_TIMES = [
  { label: '5:30 AM', time: '5:30', ampm: 'AM' },
  { label: '6:00 AM', time: '6:00', ampm: 'AM' },
  { label: '7:00 AM', time: '7:00', ampm: 'AM' },
  { label: '5:30 PM', time: '5:30', ampm: 'PM' },
];

const toMinutes = (time: string, ampm: string): number => {
  const [hRaw, mRaw] = (time || '6:00').split(':');
  let h = parseInt(hRaw || '6', 10);
  const m = parseInt(mRaw || '0', 10);
  const upper = (ampm || 'AM').toUpperCase();
  if (upper === 'PM' && h !== 12) h += 12;
  if (upper === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

const fromMinutes = (totalMins: number): { time: string; ampm: string; label: string } => {
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const time = `${h12}:${String(m).padStart(2, '0')}`;
  return { time, ampm, label: `${time} ${ampm}` };
};

const formatDurationLabel = (diffMins: number): string => {
  if (diffMins <= 0) return '1 hr';
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
  if (hrs > 0) return `${hrs} hr`;
  return `${mins} min`;
};

const parseInitialDurationMins = (raw?: string): number => {
  const s = (raw || '').toLowerCase();
  if (s.includes('half')) return 240;
  const hMatch = s.match(/(\d+(?:\.\d+)?)\s*h/);
  const mMatch = s.match(/(\d+)\s*m/);
  let total = 0;
  if (hMatch) total += Math.round(parseFloat(hMatch[1]) * 60);
  if (mMatch) total += parseInt(mMatch[1], 10);
  return total > 0 ? total : 120;
};

export const HostEventWhenScreen: React.FC<HostEventWhenScreenProps> = ({
  initialData,
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  onOpenDatePicker,
}) => {
  const dateOptions = React.useMemo(() => buildNextDays(8), []);
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(() => {
    if (initialData?.date) {
      const p = extractDateParts(String(initialData.date));
      const d = new Date(p.year, p.month, p.day);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (d >= today) return toIsoDate(d);
    }
    return dateOptions[0].isoDate;
  });
  const [timeStr, setTimeStr] = useState(() =>
    (initialData?.time || '6:00').trim().replace(/\s*(AM|PM)$/i, '')
  );
  const [ampm, setAmpm] = useState(() => {
    if (initialData?.ampm) return initialData.ampm;
    const m = (initialData?.time || '').match(/\b(AM|PM)\b/i);
    return m ? m[1].toUpperCase() : 'AM';
  });
  const [endTimeStr, setEndTimeStr] = useState(() => {
    const startMins = toMinutes(
      (initialData?.time || '6:00').trim().replace(/\s*(AM|PM)$/i, ''),
      initialData?.ampm || ((initialData?.time || '').match(/\b(AM|PM)\b/i)?.[1]?.toUpperCase() || 'AM')
    );
    return fromMinutes(startMins + parseInitialDurationMins(initialData?.duration)).time;
  });
  const [endAmpm, setEndAmpm] = useState(() => {
    const startMins = toMinutes(
      (initialData?.time || '6:00').trim().replace(/\s*(AM|PM)$/i, ''),
      initialData?.ampm || ((initialData?.time || '').match(/\b(AM|PM)\b/i)?.[1]?.toUpperCase() || 'AM')
    );
    return fromMinutes(startMins + parseInitialDurationMins(initialData?.duration)).ampm;
  });
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(
    initialData?.isWeekly ? 'weekly' : 'once'
  );
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const startMins = toMinutes(timeStr, ampm);
  const endMinsRaw = toMinutes(endTimeStr, endAmpm);
  const durationDiffMins = endMinsRaw > startMins ? endMinsRaw - startMins : endMinsRaw + 1440 - startMins;
  const computedDuration = formatDurationLabel(durationDiffMins);

  const endTimeOptions = React.useMemo(
    () => [30, 60, 90, 120, 180, 240].map((offset) => fromMinutes(startMins + offset)),
    [startMins]
  );

  const adjustEndTime = (deltaMins: number) => {
    const nextDiff = Math.max(30, Math.min(720, durationDiffMins + deltaMins));
    const next = fromMinutes(startMins + nextDiff);
    setEndTimeStr(next.time);
    setEndAmpm(next.ampm);
  };

  const openPicker = () => {
    if (onOpenDatePicker) onOpenDatePicker();
    else setDatePickerVisible(true);
  };

  const hasTime = timeStr.trim().length > 0;
  const timeParts = timeStr ? timeStr.split(':') : [];
  const hourPart = timeParts[0] ? timeParts[0].padStart(2, '0') : '06';
  const minutePart = timeParts[1] ? timeParts[1].padStart(2, '0') : '00';

  const getStartDateTimeMs = (isoDate: string, tStr: string, ap: string): number => {
    const p = extractDateParts(isoDate);
    const mins = toMinutes(tStr, ap);
    return new Date(p.year, p.month, p.day, Math.floor(mins / 60), mins % 60, 0, 0).getTime();
  };
  const nowMs = Date.now();
  const isSelectedTimeInPast = hasTime && getStartDateTimeMs(selectedIsoDate, timeStr, ampm) <= nowMs;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <EventBuilderHeader
          currentStep={4}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>When is it?</Text>

          {/* Once / Every week / Many days toggle */}
          <View style={styles.segmented}>
            {(
              [
                { id: 'once', label: 'Once' },
                { id: 'weekly', label: 'Every week' },
                { id: 'multi', label: 'Many days' },
              ] as const
            ).map((item) => {
              const active = repeatMode === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setRepeatMode(item.id)}
                  activeOpacity={0.85}
                  style={[styles.segBtn, active && styles.segBtnActive]}
                >
                  <Text style={[styles.segText, active && styles.segTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Calendar Grid */}
          <View style={styles.dateGrid}>
            {dateOptions.map((item) => {
              const active = selectedIsoDate === item.isoDate;
              return (
                <TouchableOpacity
                  key={item.isoDate}
                  onPress={() => setSelectedIsoDate(item.isoDate)}
                  activeOpacity={0.85}
                  style={[styles.dateBox, active && styles.dateBoxSelected]}
                >
                  <Text style={[styles.dateDay, active && styles.dateDaySelected]}>
                    {item.day}
                  </Text>
                  <Text style={[styles.dateNum, active && styles.dateNumSelected]}>
                    {item.date}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity onPress={openPicker} activeOpacity={0.75} style={styles.pickAnotherBtn}>
            <Text style={styles.pickAnotherText}>
              {formatHumanDate(selectedIsoDate)} · Pick another date
            </Text>
          </TouchableOpacity>

          {/* Start time */}
          <Text style={styles.sectionLabel}>Start time</Text>
          <View style={styles.chipsRow}>
            {QUICK_TIMES.map((qt) => {
              const active = timeStr === qt.time && ampm === qt.ampm;
              const chipPast = getStartDateTimeMs(selectedIsoDate, qt.time, qt.ampm) <= nowMs;
              return (
                <TouchableOpacity
                  key={qt.label}
                  disabled={chipPast}
                  onPress={() => {
                    const prevDuration = Math.max(30, durationDiffMins);
                    const nextStartMins = toMinutes(qt.time, qt.ampm);
                    const nextEnd = fromMinutes(nextStartMins + prevDuration);
                    setTimeStr(qt.time);
                    setAmpm(qt.ampm);
                    setEndTimeStr(nextEnd.time);
                    setEndAmpm(nextEnd.ampm);
                  }}
                  activeOpacity={0.84}
                  style={[
                    styles.chipPill,
                    active && styles.chipPillActive,
                    chipPast && { opacity: 0.35 },
                  ]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {qt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isSelectedTimeInPast && (
            <Text style={styles.pastTimeError}>
              This time has already passed. Choose a future start time.
            </Text>
          )}

          <TouchableOpacity onPress={openPicker} activeOpacity={0.82} style={styles.timeCard}>
            <View>
              <Text style={styles.timeEyebrow}>Start time</Text>
              <Text style={styles.timeBig}>
                {hasTime ? `${timeStr} ${ampm}` : 'Choose time'}
              </Text>
            </View>
            <Text style={styles.changeLink}>Change</Text>
          </TouchableOpacity>

          {/* End time */}
          <Text style={styles.sectionLabel}>End time</Text>
          <View style={styles.chipsRow}>
            {endTimeOptions.map((opt) => {
              const active = endTimeStr === opt.time && endAmpm === opt.ampm;
              return (
                <TouchableOpacity
                  key={`end-${opt.label}`}
                  onPress={() => {
                    setEndTimeStr(opt.time);
                    setEndAmpm(opt.ampm);
                  }}
                  activeOpacity={0.84}
                  style={[styles.chipPill, active && styles.chipPillActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.timeCard}>
            <View>
              <Text style={styles.timeEyebrow}>End time</Text>
              <Text style={styles.timeBig}>
                {endTimeStr} {endAmpm}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity
                onPress={() => adjustEndTime(-30)}
                activeOpacity={0.8}
                style={styles.adjustBtn}
              >
                <Text style={styles.adjustBtnText}>−30m</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => adjustEndTime(30)}
                activeOpacity={0.8}
                style={styles.adjustBtn}
              >
                <Text style={styles.adjustBtnText}>+30m</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Next"
            variant="paper"
            disabled={!hasTime || isSelectedTimeInPast}
            onPress={() =>
              hasTime &&
              !isSelectedTimeInPast &&
              onNext({
                date: selectedIsoDate,
                time: timeStr,
                ampm,
                duration: computedDuration,
                isWeekly: repeatMode === 'weekly',
              })
            }
          />
        </View>

        <HostDatePickerSheet
          visible={datePickerVisible}
          initialIsoDate={selectedIsoDate}
          initialHour={hourPart}
          initialMinute={minutePart}
          initialAmpm={ampm}
          initialDuration={computedDuration}
          onClose={() => setDatePickerVisible(false)}
          onDone={(pickedDay, pickedTime, pickedAmpm, _monthYearStr, isoDate, extra) => {
            if (isoDate) setSelectedIsoDate(isoDate);
            else {
              const p = extractDateParts(selectedIsoDate);
              setSelectedIsoDate(toIsoDate(new Date(p.year, p.month, pickedDay)));
            }
            const cleanTime =
              pickedTime.startsWith('0') && pickedTime.length > 4
                ? pickedTime.slice(1)
                : pickedTime;
            const newStartMins = toMinutes(cleanTime, pickedAmpm);
            const durMins = extra?.durationLabel
              ? parseInitialDurationMins(extra.durationLabel)
              : Math.max(30, durationDiffMins);
            const nextEnd = fromMinutes(newStartMins + durMins);
            setTimeStr(cleanTime);
            setAmpm(pickedAmpm);
            setEndTimeStr(nextEnd.time);
            setEndAmpm(nextEnd.ampm);
            setDatePickerVisible(false);
          }}
        />
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
    marginBottom: 16,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: HOST_COLORS.card,
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: HOST_COLORS.paper },
  segText: { fontFamily: HOST_FONTS.semibold, fontSize: 13, color: HOST_COLORS.grey },
  segTextActive: { fontFamily: HOST_FONTS.bold, color: HOST_COLORS.black },
  dateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dateBox: {
    width: '23%',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dateBoxSelected: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  dateDay: { fontFamily: HOST_FONTS.medium, fontSize: 11.5, color: HOST_COLORS.grey },
  dateDaySelected: { color: HOST_COLORS.greyOnPaper },
  dateNum: { fontFamily: HOST_FONTS.bold, fontSize: 18, color: HOST_COLORS.paper, marginTop: 2 },
  dateNumSelected: { color: HOST_COLORS.black },
  pickAnotherBtn: { alignSelf: 'center', paddingVertical: 14 },
  pickAnotherText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    textDecorationLine: 'underline',
  },
  sectionLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    marginTop: 14,
    marginBottom: 10,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipPill: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
  },
  chipPillActive: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  chipText: { fontFamily: HOST_FONTS.semibold, fontSize: 13, color: HOST_COLORS.paper },
  chipTextActive: { fontFamily: HOST_FONTS.bold, color: HOST_COLORS.black },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginTop: 12,
  },
  timeEyebrow: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey },
  timeBig: { fontFamily: HOST_FONTS.bold, fontSize: 22, color: HOST_COLORS.paper, marginTop: 2 },
  changeLink: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    textDecorationLine: 'underline',
  },
  adjustBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.black,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
  },
  adjustBtnText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 12.5,
    color: HOST_COLORS.paper,
  },
  pastTimeError: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12.5,
    color: HOST_COLORS.errorOnBlack,
    marginTop: 10,
  },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
});
