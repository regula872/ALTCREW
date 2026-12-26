import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Linking, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { eventService, EventChatMessage } from '../../services/eventService';

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  isSelf: boolean;
  time: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [];

interface Screen07EventChatProps {
  onBack: () => void;
  eventId?: string;
  eventTitle?: string;
}

export const Screen07EventChat: React.FC<Screen07EventChatProps> = ({
  onBack,
  eventId = '',
  eventTitle = 'Community Event',
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');

  useEffect(() => {
    let isMounted = true;
    setMessages([]);
    if (!eventId) return () => { isMounted = false; };
    eventService
      .getEventChat(eventId)
      .then((list) => {
        if (isMounted) {
          setMessages(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (isMounted) setMessages([]);
      });
    return () => {
      isMounted = false;
    };
  }, [eventId]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (!eventId) {
      Alert.alert('Chat Unavailable', 'No active event was found for this chat.');
      return;
    }

    const optimisticMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender: 'You',
      text: trimmed,
      isSelf: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, optimisticMsg]);
    setInput('');

    try {
      const backendMsg = await eventService.postChatMessage(eventId, trimmed);
      if (backendMsg) {
        setMessages(prev =>
          prev.map(m => (m.id === optimisticMsg.id ? backendMsg : m))
        );
      } else {
        setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
        setInput(trimmed);
        Alert.alert('Message Not Sent', 'Unable to post your message. Make sure you are signed in and booked for this event.');
      }
    } catch (err: any) {
      setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
      setInput(trimmed);
      Alert.alert('Message Not Sent', err?.message || 'Unable to send message right now.');
    }
  };

  const openWhatsApp = () => {
    const inviteUrl = process.env.EXPO_PUBLIC_WHATSAPP_COMMUNITY_URL;
    if (inviteUrl) {
      Linking.openURL(inviteUrl).catch(() => Alert.alert('WhatsApp', 'Could not open WhatsApp group link.'));
    } else {
      Alert.alert('WhatsApp Community', 'Ask your host for the event WhatsApp invite link.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      style={styles.container}
    >
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={{ flex: 1, marginHorizontal: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{eventTitle}</Text>
          <Text style={styles.headerSub}>Verified attendees • closes 24h after event</Text>
        </View>

        <TouchableOpacity onPress={openWhatsApp} style={styles.whatsappBtn} activeOpacity={0.8}>
          <Ionicons name="logo-whatsapp" size={13} color="#25D366" />
          <Text style={styles.whatsappText}>WhatsApp</Text>
        </TouchableOpacity>
      </View>

      {/* Chat Messages */}
      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.messagesList, messages.length === 0 && { flex: 1, justifyContent: 'center' }]}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyChatBox}>
            <Ionicons name="chatbubbles-outline" size={38} color="#64748B" style={{ marginBottom: 10 }} />
            <Text style={styles.emptyChatTitle}>NO MESSAGES YET</Text>
            <Text style={styles.emptyChatSub}>
              Be the first to say hello, coordinate meeting spots, or ask pacing questions before the session.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          return (
            <View style={[styles.bubbleContainer, item.isSelf ? styles.selfContainer : styles.otherContainer]}>
              {!item.isSelf && (
                <Text style={styles.senderName}>{item.sender}</Text>
              )}
              <View style={[styles.bubble, item.isSelf ? styles.selfBubble : styles.otherBubble]}>
                <Text style={[styles.bubbleText, item.isSelf ? styles.selfBubbleText : styles.otherBubbleText]}>
                  {item.text}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {/* Message Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Message the group"
          placeholderTextColor="#64748B"
          style={styles.textInput}
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!input.trim()}
          style={[styles.sendBtn, input.trim() ? styles.sendBtnActive : styles.sendBtnDisabled]}
        >
          <Ionicons name="arrow-up" size={18} color={input.trim() ? '#FFFFFF' : '#64748B'} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#262A37',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E212B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E212B',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#323746',
  },
  whatsappText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 79, 23, 0.12)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 79, 23, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  pinnedText: {
    fontSize: 12,
    color: '#CBD5E1',
    flex: 1,
    lineHeight: 16,
  },
  messagesList: {
    padding: 16,
    gap: 12,
  },
  bubbleContainer: {
    maxWidth: '82%',
  },
  selfContainer: {
    alignSelf: 'flex-end',
  },
  otherContainer: {
    alignSelf: 'flex-start',
  },
  senderName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 4,
    marginLeft: 4,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
  },
  selfBubble: {
    backgroundColor: colors.primary, // Vibrant prototype orange bubble!
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    backgroundColor: '#1E212B',
    borderWidth: 1,
    borderColor: '#2D3242',
    borderBottomLeftRadius: 2,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  selfBubbleText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  otherBubbleText: {
    color: '#E2E8F0',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#262A37',
    backgroundColor: '#12141B',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#1A1C25',
    borderRadius: borderRadius.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 14,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnActive: {
    backgroundColor: colors.primary,
  },
  sendBtnDisabled: {
    backgroundColor: '#262A37',
  },
  emptyChatBox: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChatTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  emptyChatSub: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
});
