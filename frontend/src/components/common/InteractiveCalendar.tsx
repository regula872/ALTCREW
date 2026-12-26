import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius } from '../../theme';
import { AltEvent } from '../../types';

interface InteractiveCalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  events?: AltEvent[];
  selectedActivity?: string;
  themeMode?: 'dark' | 'cream';
}

const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];

const WEEKDAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const InteractiveCalendar: React.FC<InteractiveCalendarProps> = ({
  selectedDate,
  onSelectDate,
  events = [],
  selectedActivity,
  themeMode = 'dark',
}) => {
  // Parse initial year and month from selectedDate or default to Oct 2026
  const parsed = useMemo(() => {
    if (selectedDate && selectedDate.includes('-')) {
      const parts = selectedDate.split('-');
      return {
        year: parseInt(parts[0], 10),
        month: parseInt(parts[1], 10) - 1,
      };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [selectedDate]);

  const [currentYear, setCurrentYear] = useState<number>(parsed.year);
  const [currentMonth, setCurrentMonth] = useState<number>(parsed.month);

  useEffect(() => {
    if (selectedDate && selectedDate.includes('-')) {
      const parts = selectedDate.split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      if (!isNaN(y) && !isNaN(m)) {
        setCurrentYear(y);
        setCurrentMonth(m);
      }
    }
  }, [selectedDate]);

  // Group events by date string YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map: Record<string, AltEvent[]> = {};
    events.forEach((evt) => {
      const key = evt.date;
      if (!map[key]) map[key] = [];
      map[key].push(evt);
    });
    return map;
  }, [events]);

  // Generate calendar days for current month view
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const days: Array<{
      dayNumber: number;
      dateString: string;
      isCurrentMonth: boolean;
      eventCount: number;
      activityEventCount: number;
      hasEvents: boolean;
      hasActivityMatch: boolean;
    }> = [];

    // Prev month padding
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const m = currentMonth === 0 ? 12 : currentMonth;
      const y = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        dayNumber: day,
        dateString: dateStr,
        isCurrentMonth: false,
        eventCount: 0,
        activityEventCount: 0,
        hasEvents: false,
        hasActivityMatch: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = eventsByDate[dateStr] || [];
      const actEvents = selectedActivity
        ? dayEvents.filter((e) => e.activity.toLowerCase() === selectedActivity.toLowerCase())
        : dayEvents;

      days.push({
        dayNumber: day,
        dateString: dateStr,
        isCurrentMonth: true,
        eventCount: dayEvents.length,
        activityEventCount: actEvents.length,
        hasEvents: dayEvents.length > 0,
        hasActivityMatch: actEvents.length > 0,
      });
    }

    // Next month padding to fill grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const m = currentMonth === 11 ? 1 : currentMonth + 2;
      const y = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        dayNumber: i,
        dateString: dateStr,
        isCurrentMonth: false,
        eventCount: 0,
        activityEventCount: 0,
        hasEvents: false,
        hasActivityMatch: false,
      });
    }

    return days;
  }, [currentYear, currentMonth, eventsByDate, selectedActivity]);

  // List of upcoming dates with active events
  const activeEventDates = useMemo(() => {
    const dates = Object.keys(eventsByDate).sort();
    return dates.map((dateStr) => {
      const evts = eventsByDate[dateStr];
      const parts = dateStr.split('-');
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
      const dayNum = d.getDate();
      const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];

      const matchAct = selectedActivity
        ? evts.some((e) => e.activity.toLowerCase() === selectedActivity.toLowerCase())
        : true;

      const actTitle = evts[0]?.activity || 'Sport';

      return {
        dateStr,
        label: `${dayName}, ${dayNum} ${monthShort}`,
        shortLabel: `${dayName} ${dayNum}`,
        activity: actTitle,
        count: evts.length,
        hasActivityMatch: matchAct,
      };
    });
  }, [eventsByDate, selectedActivity]);

  // Next available date with events
  const nextAvailableMatch = useMemo(() => {
    const matching = activeEventDates.find((d) => d.hasActivityMatch && d.dateStr !== selectedDate);
    return matching || activeEventDates.find((d) => d.dateStr !== selectedDate);
  }, [activeEventDates, selectedDate]);

  const currentSelectedHasEvents = (eventsByDate[selectedDate]?.length || 0) > 0;
  const currentSelectedHasMatch = selectedActivity
    ? (eventsByDate[selectedDate] || []).some(
        (e) => e.activity.toLowerCase() === selectedActivity.toLowerCase()
      )
    : currentSelectedHasEvents;

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((prev) => prev - 1);
    } else {
      setCurrentMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((prev) => prev + 1);
    } else {
      setCurrentMonth((prev) => prev + 1);
    }
  };

  const isCream = themeMode === 'cream';

  return (
    <View style={[styles.container, isCream ? styles.containerCream : styles.containerDark]}>
      {/* 1. TOP QUICK DATES STRIP (The active session dates) */}
      <View style={styles.quickDatesSection}>
        <View style={styles.quickDatesHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="sparkles" size={13} color="#FF5500" />
            <Text style={[styles.quickDatesTitle, isCream ? styles.titleCream : styles.titleDark]}>
              ACTIVE SESSIONS · TAP TO SELECT
            </Text>
          </View>
          <Text style={styles.quickDatesSub}>
            {activeEventDates.length} dates available
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickDatesScroll}
        >
          {activeEventDates.map((item) => {
            const isSelected = item.dateStr === selectedDate;
            return (
              <TouchableOpacity
                key={item.dateStr}
                onPress={() => onSelectDate(item.dateStr)}
                style={[
                  styles.quickDatePill,
                  isCream ? styles.quickPillCream : styles.quickPillDark,
                  item.hasActivityMatch && !isSelected && styles.quickPillMatched,
                  isSelected && styles.quickPillSelected,
                ]}
                activeOpacity={0.8}
              >
                <View style={styles.quickPillTop}>
                  <Text
                    style={[
                      styles.quickPillDay,
                      item.hasActivityMatch && !isSelected && styles.quickPillDayMatched,
                      isSelected && styles.quickPillDaySelected,
                    ]}
                  >
                    {item.shortLabel.toUpperCase()}
                  </Text>
                  {item.hasActivityMatch && !isSelected && (
                    <View style={styles.matchDot} />
                  )}
                </View>

                <View
                  style={[
                    styles.quickPillTag,
                    isSelected ? styles.quickPillTagSelected : styles.quickPillTagDefault,
                  ]}
                >
                  <Text
                    style={[
                      styles.quickPillTagText,
                      isSelected ? styles.quickPillTagTextSelected : styles.quickPillTagTextDefault,
                    ]}
                  >
                    {item.activity} · {item.count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. MONTH NAVIGATION HEADER */}
      <View style={styles.monthHeader}>
        <TouchableOpacity
          onPress={handlePrevMonth}
          style={[styles.navBtn, isCream ? styles.navBtnCream : styles.navBtnDark]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={18} color={isCream ? '#08090C' : '#FFF2DC'} />
        </TouchableOpacity>

        <View style={styles.monthTitleWrapper}>
          <Text style={[styles.monthTitle, isCream ? styles.monthTitleCream : styles.monthTitleDark]}>
            {MONTH_NAMES[currentMonth]} {currentYear}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleNextMonth}
          style={[styles.navBtn, isCream ? styles.navBtnCream : styles.navBtnDark]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-forward" size={18} color={isCream ? '#08090C' : '#FFF2DC'} />
        </TouchableOpacity>
      </View>

      {/* 3. WEEKDAYS ROW */}
      <View style={styles.weekdaysRow}>
        {WEEKDAY_NAMES.map((name, i) => (
          <Text
            key={`${name}-${i}`}
            style={[styles.weekdayText, (i === 0 || i === 6) && styles.weekendText]}
          >
            {name}
          </Text>
        ))}
      </View>

      {/* 4. DAYS GRID WITH UNMISTAKABLE SESSION BADGES */}
      <View style={styles.grid}>
        {calendarDays.map((item, idx) => {
          const isSelected = item.dateString === selectedDate;

          return (
            <TouchableOpacity
              key={`${item.dateString}-${idx}`}
              onPress={() => item.isCurrentMonth && onSelectDate(item.dateString)}
              disabled={!item.isCurrentMonth}
              activeOpacity={0.75}
              style={[
                styles.dayCell,
                !item.isCurrentMonth && styles.dayCellDisabled,
                item.hasActivityMatch && !isSelected && styles.dayCellHasMatch,
                item.hasEvents && !item.hasActivityMatch && !isSelected && styles.dayCellHasOther,
                isSelected && styles.dayCellSelected,
              ]}
            >
              <Text
                style={[
                  styles.dayNumber,
                  isCream ? styles.dayNumberCream : styles.dayNumberDark,
                  !item.isCurrentMonth && styles.dayNumberDisabled,
                  item.hasActivityMatch && !isSelected && styles.dayNumberMatched,
                  isSelected && styles.dayNumberSelected,
                ]}
              >
                {item.dayNumber}
              </Text>

              {/* High-visibility Session Badges */}
              {item.isCurrentMonth && (
                <View style={styles.badgeIndicatorContainer}>
                  {item.hasActivityMatch ? (
                    <View
                      style={[
                        styles.solidSessionBadge,
                        isSelected && styles.solidSessionBadgeSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.solidSessionText,
                          isSelected && styles.solidSessionTextSelected,
                        ]}
                      >
                        {item.activityEventCount}
                      </Text>
                    </View>
                  ) : item.hasEvents ? (
                    <View
                      style={[
                        styles.otherSessionDot,
                        isSelected && styles.otherSessionDotSelected,
                      ]}
                    />
                  ) : null}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 5. SELECTION STATUS BANNER (Prevents any confusion when tapping dates) */}
      <View style={styles.statusBanner}>
        {currentSelectedHasMatch ? (
          <View style={styles.statusSuccessRow}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={styles.statusSuccessText}>
              Sessions available on this date. View cards below.
            </Text>
          </View>
        ) : currentSelectedHasEvents ? (
          <View style={styles.statusInfoRow}>
            <Ionicons name="information-circle" size={16} color="#3B82F6" />
            <Text style={styles.statusInfoText}>
              Sessions available for other sports on this date.
            </Text>
          </View>
        ) : (
          <View style={styles.statusEmptyRow}>
            <Ionicons name="calendar-outline" size={16} color="#FF5500" />
            <Text style={styles.statusEmptyText}>
              No sessions on this day.{' '}
            </Text>
            {nextAvailableMatch && (
              <TouchableOpacity
                onPress={() => onSelectDate(nextAvailableMatch.dateStr)}
                style={styles.jumpBtn}
                activeOpacity={0.8}
              >
                <Text style={styles.jumpBtnText}>
                  Jump to {nextAvailableMatch.shortLabel} →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* 6. LEGEND BAR */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={styles.legendDotOrange} />
          <Text style={styles.legendText}>Your Activity Sessions</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDotBlue} />
          <Text style={styles.legendText}>Other Sports</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
  },
  containerDark: {
    backgroundColor: '#12141A',
    borderColor: '#262A37',
  },
  containerCream: {
    backgroundColor: '#FFFFFF',
    borderColor: '#08090C',
  },
  quickDatesSection: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickDatesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickDatesTitle: {
    fontSize: 11,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  titleDark: {
    color: '#FFF2DC',
  },
  titleCream: {
    color: '#08090C',
  },
  quickDatesSub: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  quickDatesScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  quickDatePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: 88,
  },
  quickPillDark: {
    backgroundColor: '#1A1D26',
    borderColor: '#2D3242',
  },
  quickPillCream: {
    backgroundColor: '#FFF8EE',
    borderColor: '#E5E7EB',
  },
  quickPillMatched: {
    borderColor: '#FF5500',
    backgroundColor: '#FFF2DC',
  },
  quickPillSelected: {
    backgroundColor: '#FF5500',
    borderColor: '#08090C',
  },
  quickPillTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  quickPillDay: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  quickPillDayMatched: {
    color: '#FF5500',
  },
  quickPillDaySelected: {
    color: '#08090C',
  },
  matchDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF5500',
  },
  quickPillTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  quickPillTagDefault: {
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  quickPillTagSelected: {
    backgroundColor: 'rgba(8,9,12,0.2)',
  },
  quickPillTagText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  quickPillTagTextDefault: {
    color: '#475569',
  },
  quickPillTagTextSelected: {
    color: '#08090C',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthTitleWrapper: {
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  monthTitleDark: {
    color: '#FFF2DC',
  },
  monthTitleCream: {
    color: '#08090C',
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDark: {
    backgroundColor: '#1E212B',
  },
  navBtnCream: {
    backgroundColor: '#F1F5F9',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    fontFamily: 'sans-serif-condensed',
  },
  weekendText: {
    color: '#FF5500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dayCell: {
    width: '13.5%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayCellDisabled: {
    opacity: 0.18,
  },
  dayCellHasMatch: {
    borderColor: '#FF5500',
    backgroundColor: '#FFF2DC',
  },
  dayCellHasOther: {
    borderColor: '#BAE6FD',
    backgroundColor: '#F0F9FF',
  },
  dayCellSelected: {
    backgroundColor: '#FF5500',
    borderColor: '#08090C',
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: 'sans-serif-condensed',
  },
  dayNumberDark: {
    color: '#FFF2DC',
  },
  dayNumberCream: {
    color: '#08090C',
  },
  dayNumberDisabled: {
    color: '#94A3B8',
  },
  dayNumberMatched: {
    color: '#FF5500',
    fontWeight: '900',
  },
  dayNumberSelected: {
    color: '#08090C',
    fontWeight: '900',
  },
  badgeIndicatorContainer: {
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  solidSessionBadge: {
    backgroundColor: '#FF5500',
    borderRadius: 6,
    paddingHorizontal: 4,
    minWidth: 14,
    height: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidSessionBadgeSelected: {
    backgroundColor: '#08090C',
  },
  solidSessionText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 10,
  },
  solidSessionTextSelected: {
    color: '#FFF2DC',
  },
  otherSessionDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#0284C7',
  },
  otherSessionDotSelected: {
    backgroundColor: '#08090C',
  },
  statusBanner: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusSuccessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusSuccessText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#047857',
  },
  statusInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusInfoText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  statusEmptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  statusEmptyText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  jumpBtn: {
    backgroundColor: '#FF5500',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  jumpBtnText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#08090C',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: '#F1F5F9',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDotOrange: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF5500',
  },
  legendDotBlue: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0284C7',
  },
  legendText: {
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
  },
});
