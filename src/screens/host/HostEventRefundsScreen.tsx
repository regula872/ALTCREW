import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton } from './HostUI';

export interface RefundRuleOption {
  id: string;
  title: string;
  subtitle: string;
}

export interface HostEventRefundsScreenProps {
  initialRule?: string;
  eventDate?: string;
  eventTime?: string;
  onBack: () => void;
  onSave?: (selectedRule: string) => void;
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatCutoffLabel = (eventDate?: string, eventTime?: string, daysBefore: number = 1): string => {
  const timeLabel = (eventTime || '6:00 AM').trim();
  if (!eventDate) {
    return `${daysBefore === 1 ? '24 hours' : `${daysBefore} days`} before start (${timeLabel})`;
  }
  const isoMatch = eventDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!isoMatch) {
    return `${daysBefore === 1 ? '24 hours' : `${daysBefore} days`} before start (${timeLabel})`;
  }
  const base = new Date(
    parseInt(isoMatch[1], 10),
    parseInt(isoMatch[2], 10) - 1,
    parseInt(isoMatch[3], 10)
  );
  if (Number.isNaN(base.getTime())) {
    return `${daysBefore === 1 ? '24 hours' : `${daysBefore} days`} before start`;
  }
  base.setDate(base.getDate() - daysBefore);
  return `Cut-off: ${WEEKDAYS_SHORT[base.getDay()]}, ${timeLabel}`;
};

export const REFUND_RULES: RefundRuleOption[] = [
  {
    id: 'full_1_day',
    title: 'Full refund till the day before',
    subtitle: '24 hours before event start',
  },
  {
    id: 'full_3_days',
    title: 'Full refund till 3 days before',
    subtitle: '72 hours before event start',
  },
  {
    id: 'no_refunds',
    title: 'No refunds',
    subtitle: 'People can still pass their ticket to a friend',
  },
];

export const HostEventRefundsScreen: React.FC<HostEventRefundsScreenProps> = ({
  initialRule = 'full_1_day',
  eventDate,
  eventTime,
  onBack,
  onSave,
}) => {
  const isPresetRule = (r?: string) =>
    r === 'full_1_day' || r === 'full_3_days' || r === 'no_refunds';

  const [selectedRule, setSelectedRule] = useState<string>(() =>
    initialRule && !isPresetRule(initialRule) ? 'custom' : initialRule || 'full_1_day'
  );
  const [customRuleText, setCustomRuleText] = useState<string>(() =>
    initialRule && !isPresetRule(initialRule) ? initialRule : ''
  );

  useEffect(() => {
    if (initialRule && !isPresetRule(initialRule)) {
      setSelectedRule('custom');
      setCustomRuleText(initialRule);
    } else {
      setSelectedRule(initialRule || 'full_1_day');
    }
  }, [initialRule]);

  const rules = useMemo<RefundRuleOption[]>(
    () => [
      {
        id: 'full_1_day',
        title: 'Full refund till the day before',
        subtitle: formatCutoffLabel(eventDate, eventTime, 1),
      },
      {
        id: 'full_3_days',
        title: 'Full refund till 3 days before',
        subtitle: formatCutoffLabel(eventDate, eventTime, 3),
      },
      REFUND_RULES[2],
      {
        id: 'custom',
        title: 'Custom refund & cancellation rule',
        subtitle: 'Write your own policy for guests',
      },
    ],
    [eventDate, eventTime]
  );

  const canSave = selectedRule !== 'custom' || customRuleText.trim().length > 0;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onBack={onBack} title="Refund rules" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Refund rules</Text>
          <Text style={styles.subtitle}>
            What happens if someone can&apos;t come. Shown clearly on checkout and cancellation.
          </Text>

          {rules.map((rule) => {
            const isSelected = selectedRule === rule.id;
            return (
              <TouchableOpacity
                key={rule.id}
                onPress={() => setSelectedRule(rule.id)}
                activeOpacity={0.86}
                style={[styles.ruleCard, isSelected && styles.ruleCardSelected]}
              >
                <View style={styles.ruleCopy}>
                  <Text style={[styles.ruleTitle, isSelected && styles.ruleTitleSelected]}>
                    {rule.title}
                  </Text>
                  <Text style={[styles.ruleSub, isSelected && styles.ruleSubSelected]}>
                    {rule.subtitle}
                  </Text>
                </View>

                <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                  {isSelected && <Ionicons name="checkmark" size={14} color={HOST_COLORS.paper} />}
                </View>
              </TouchableOpacity>
            );
          })}

          {selectedRule === 'custom' && (
            <View style={styles.customRuleWrap}>
              <Text style={styles.customRuleLabel}>Your refund &amp; cancellation policy</Text>
              <TextInput
                style={styles.customRuleInput}
                value={customRuleText}
                onChangeText={setCustomRuleText}
                placeholder="e.g. 50% refund up to 48 hours before start. No cancellations on event day."
                placeholderTextColor={HOST_COLORS.greyDim}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          )}

          <Text style={styles.footerCaption}>
            If you cancel the event, everyone gets a full refund automatically, whatever you pick here.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Save refund rules"
            variant="paper"
            disabled={!canSave}
            onPress={() => {
              const ruleToSave =
                selectedRule === 'custom'
                  ? customRuleText.trim()
                  : selectedRule;
              if (onSave) onSave(ruleToSave);
              else onBack();
            }}
          />
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 20,
  },
  ruleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
  },
  ruleCardSelected: {
    backgroundColor: HOST_COLORS.paper,
    borderColor: HOST_COLORS.paper,
  },
  ruleCopy: {
    flex: 1,
    paddingRight: 12,
  },
  ruleTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  ruleTitleSelected: {
    color: HOST_COLORS.black,
  },
  ruleSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 3,
  },
  ruleSubSelected: {
    color: HOST_COLORS.greyOnPaper,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: HOST_COLORS.greyDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    backgroundColor: HOST_COLORS.black,
    borderColor: HOST_COLORS.black,
  },
  customRuleWrap: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  customRuleLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 12.5,
    color: HOST_COLORS.paper,
    marginBottom: 8,
  },
  customRuleInput: {
    minHeight: 88,
    backgroundColor: '#121316',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
  },
  footerCaption: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: HOST_COLORS.greyDim,
    marginTop: 8,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
});
