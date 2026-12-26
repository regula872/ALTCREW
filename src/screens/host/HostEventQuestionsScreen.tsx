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
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export type QuestionType = 'short_answer' | 'pick_one' | 'yes_no' | 'phone_number';

export interface HostQuestionItem {
  id: string;
  title: string;
  type: QuestionType;
  required?: boolean;
  options?: string[];
}

export interface HostEventQuestionsScreenProps {
  initialQuestions?: HostQuestionItem[];
  onBack: () => void;
  onSave?: (questions: HostQuestionItem[]) => void;
}

const TYPE_LABEL_MAP: Record<QuestionType, string> = {
  short_answer: 'Short answer',
  pick_one: 'Pick one',
  yes_no: 'Yes or no',
  phone_number: 'Phone number',
};

export const HostEventQuestionsScreen: React.FC<HostEventQuestionsScreenProps> = ({
  initialQuestions = [],
  onBack,
  onSave,
}) => {
  const [questions, setQuestions] = useState<HostQuestionItem[]>(initialQuestions || []);
  const [editingQuestion, setEditingQuestion] = useState<HostQuestionItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<QuestionType>('short_answer');
  const [formRequired, setFormRequired] = useState(false);
  const [formOptionsStr, setFormOptionsStr] = useState('');

  const initialKey = JSON.stringify(initialQuestions || []);
  const syncedKeyRef = useRef(initialKey);

  useEffect(() => {
    if (syncedKeyRef.current !== initialKey) {
      syncedKeyRef.current = initialKey;
      setQuestions(initialQuestions || []);
    }
  }, [initialKey, initialQuestions]);

  const openAddType = (type: QuestionType) => {
    if (questions.length >= 5) {
      Alert.alert('Limit reached', 'You can add up to 5 questions per event.');
      return;
    }
    setIsNew(true);
    setFormType(type);
    setFormTitle('');
    setFormRequired(type === 'pick_one');
    setFormOptionsStr(type === 'pick_one' ? 'Option A, Option B, Option C' : '');
    setEditingQuestion({
      id: `q_${Date.now()}`,
      title: '',
      type,
      required: false,
    });
  };

  const openEditQuestion = (q: HostQuestionItem) => {
    setIsNew(false);
    setFormType(q.type);
    setFormTitle(q.title);
    setFormRequired(Boolean(q.required));
    setFormOptionsStr((q.options || []).join(', '));
    setEditingQuestion(q);
  };

  const handleSaveModal = () => {
    if (!editingQuestion) return;
    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      Alert.alert('Question required', 'Enter the question prompt your guests will see.');
      return;
    }
    const parsedOptions =
      formType === 'pick_one'
        ? formOptionsStr
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    if (formType === 'pick_one' && (!parsedOptions || parsedOptions.length < 2)) {
      Alert.alert('Options required', 'Add at least 2 comma-separated choices (for example, S, M, L).');
      return;
    }

    const updated: HostQuestionItem = {
      ...editingQuestion,
      title: cleanTitle,
      type: formType,
      required: formRequired,
      options: parsedOptions && parsedOptions.length > 0 ? parsedOptions : undefined,
    };

    if (isNew) {
      setQuestions((prev) => [...prev, updated]);
    } else {
      setQuestions((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    }
    setEditingQuestion(null);
  };

  const handleDelete = () => {
    if (!editingQuestion) return;
    setQuestions((prev) => prev.filter((it) => it.id !== editingQuestion.id));
    setEditingQuestion(null);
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
          <Text style={styles.heading}>Ask your guests</Text>
          <Text style={styles.subtitle}>
            They answer when they book. Keep it to what you really need.
          </Text>

          {/* Questions List */}
          {questions.length === 0 ? (
            <View style={styles.questionCard}>
              <Text style={styles.cardTitle}>No questions yet</Text>
              <Text style={styles.cardMeta}>Pick a question type below to add one.</Text>
            </View>
          ) : (
            questions.map((q) => (
            <View key={q.id} style={styles.questionCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitle}>{q.title}</Text>
                  <Text style={styles.cardMeta}>
                    {TYPE_LABEL_MAP[q.type]}. {q.required ? 'Must answer' : 'Optional'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => openEditQuestion(q)}
                  activeOpacity={0.8}
                  style={styles.dotsBtn}
                >
                  <Ionicons name="ellipsis-horizontal" size={16} color="#111214" />
                </TouchableOpacity>
              </View>

              {q.options && q.options.length > 0 && (
                <View style={styles.optionsWrap}>
                  {q.options.map((opt, idx) => (
                    <View key={`${q.id}-${opt}-${idx}`} style={styles.optionPill}>
                      <Text style={styles.optionPillText}>{opt}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))
          )}

          <Text style={styles.sectionLabel}>Add a question</Text>

          <View style={styles.typeChipsWrap}>
            {(['short_answer', 'pick_one', 'yes_no', 'phone_number'] as QuestionType[]).map(
              (typeKey) => (
                <TouchableOpacity
                  key={typeKey}
                  onPress={() => openAddType(typeKey)}
                  activeOpacity={0.84}
                  style={styles.typeChip}
                >
                  <Text style={styles.typeChipText}>{TYPE_LABEL_MAP[typeKey]}</Text>
                </TouchableOpacity>
              )
            )}
          </View>

          <Text style={styles.limitCaption}>
            Up to 5. More than that and people stop booking.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (onSave) onSave(questions);
              else onBack();
            }}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Save questions</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Edit/Add Modal */}
      <Modal
        visible={Boolean(editingQuestion)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingQuestion(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setEditingQuestion(null)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>
                {isNew ? `Add ${TYPE_LABEL_MAP[formType].toLowerCase()}` : 'Edit question'}
              </Text>
              <TouchableOpacity
                onPress={() => setEditingQuestion(null)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Question prompt</Text>
            <TextInput
              style={styles.modalInput}
              value={formTitle}
              onChangeText={setFormTitle}
              placeholder="e.g. T-shirt size"
              placeholderTextColor="#9A9994"
            />

            {formType === 'pick_one' && (
              <>
                <Text style={styles.modalLabel}>Options (comma separated)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={formOptionsStr}
                  onChangeText={setFormOptionsStr}
                  placeholder="S, M, L, XL"
                  placeholderTextColor="#9A9994"
                />
              </>
            )}

            <View style={styles.requiredSwitchRow}>
              <Text style={styles.requiredLabel}>Must answer</Text>
              <Switch
                value={formRequired}
                onValueChange={setFormRequired}
                trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <TouchableOpacity onPress={handleSaveModal} activeOpacity={0.88} style={styles.modalSaveBtn}>
              <Text style={styles.blackPillText}>Save</Text>
            </TouchableOpacity>

            {!isNew && (
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Delete question</Text>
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
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardCopy: {
    flex: 1,
    paddingRight: 10,
  },
  cardTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  cardMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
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
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  optionPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E3DB',
    backgroundColor: '#FFFFFF',
  },
  optionPillText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#111214',
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    marginTop: 14,
    marginBottom: 10,
  },
  typeChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  typeChipText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#111214',
  },
  limitCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 12,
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
    marginBottom: 12,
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
  requiredSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  requiredLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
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
