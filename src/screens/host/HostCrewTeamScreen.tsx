import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostRunningLine } from './HostUI';
import { AnimatedStepSlide } from '../../components/common/Motion';

export type TeamRole = 'owner' | 'co_host' | 'manager';

export interface TeamMemberItem {
  id: string;
  name: string;
  phone: string;
  role: TeamRole;
  status: 'accepted' | 'pending';
  crewIds: string[];
}

export interface HostCrewTeamScreenProps {
  crewName?: string;
  crews?: Array<{ id: string; name: string }>;
  ownerName?: string;
  ownerPhone?: string;
  onBack: () => void;
}

type TeamView = 'list' | 'add' | 'inviting' | 'edit';

const ROLE_OPTIONS: { id: TeamRole; title: string; subtitle: string }[] = [
  { id: 'co_host', title: 'Co-Host', subtitle: 'Check-in, roster & event help' },
  { id: 'manager', title: 'Manager', subtitle: 'Edit events, broadcasts & members' },
  { id: 'owner', title: 'Owner, like me', subtitle: 'Full access including payouts' },
];

export const HostCrewTeamScreen: React.FC<HostCrewTeamScreenProps> = ({
  crewName = 'Your Crew',
  crews = [],
  ownerName = 'You',
  ownerPhone = '',
  onBack,
}) => {
  const crewOptions = crews.length > 0 ? crews : [{ id: 'current', name: crewName }];

  const [view, setView] = useState<TeamView>('list');
  const [members, setMembers] = useState<TeamMemberItem[]>([
    {
      id: 'owner_self',
      name: ownerName || 'You',
      phone: ownerPhone || '+91 ••••• •••••',
      role: 'owner',
      status: 'accepted',
      crewIds: crewOptions.map((c) => c.id),
    },
  ]);

  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamRole>('co_host');
  const [selectedCrewIds, setSelectedCrewIds] = useState<string[]>([crewOptions[0].id]);
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);

  const cleanDigits = invitePhone.replace(/\D/g, '').slice(-10);
  const canSend = cleanDigits.length === 10 && selectedCrewIds.length > 0;

  const toggleCrewId = (id: string) => {
    setSelectedCrewIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleBack = () => {
    if (view !== 'list') {
      setView('list');
      return;
    }
    onBack();
  };

  const handleSendInvite = () => {
    if (!canSend) return;
    setView('inviting');
    setTimeout(() => {
      const next: TeamMemberItem = {
        id: `tm_${Date.now()}`,
        name: `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`,
        phone: `+91 ${cleanDigits}`,
        role: inviteRole,
        status: 'pending',
        crewIds: selectedCrewIds,
      };
      setMembers((prev) => [...prev, next]);
      setInvitePhone('');
      setView('list');
    }, 1100);
  };

  const roleLabel = (r: TeamRole) =>
    r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : 'Co-host';

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader
          onBack={view === 'inviting' ? undefined : handleBack}
          title={
            view === 'list'
              ? 'Team'
              : view === 'add'
              ? 'Add a person'
              : view === 'edit'
              ? editingMember?.name || 'Edit member'
              : ''
          }
        />

        <AnimatedStepSlide stepKey={view} style={styles.flexOne}>
          {view === 'list' && (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.heading}>Your team</Text>
              <Text style={styles.subtitle}>
                People helping run {crewName}.
              </Text>

              <View style={styles.groupCard}>
                {members.map((m, idx) => (
                  <React.Fragment key={m.id}>
                    {idx > 0 && <View style={styles.divider} />}
                    <TouchableOpacity
                      style={styles.memberRow}
                      activeOpacity={m.id === 'owner_self' ? 1 : 0.82}
                      onPress={() => {
                        if (m.id === 'owner_self') return;
                        setEditingMember(m);
                        setView('edit');
                      }}
                    >
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {(m.name || 'T').replace(/[^a-zA-Z0-9]/g, '').slice(0, 1).toUpperCase() || 'T'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.memberName}>{m.name}</Text>
                        <Text style={styles.memberMeta}>
                          {roleLabel(m.role)}
                          {m.status === 'pending' ? ' · Invite sent' : ''}
                        </Text>
                      </View>
                      {m.status === 'pending' ? (
                        <TouchableOpacity
                          style={styles.remindPill}
                          onPress={() => Alert.alert('Reminder sent', `We reminded ${m.phone}.`)}
                        >
                          <Text style={styles.remindText}>Remind</Text>
                        </TouchableOpacity>
                      ) : m.id !== 'owner_self' ? (
                        <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                      ) : null}
                    </TouchableOpacity>
                  </React.Fragment>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => setView('add')}
                activeOpacity={0.85}
                style={styles.addDashedBtn}
              >
                <Ionicons name="add" size={18} color={HOST_COLORS.paper} />
                <Text style={styles.addDashedText}>Add a person</Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {view === 'add' && (
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Phone number</Text>
              <View style={styles.phoneWrap}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={invitePhone}
                  onChangeText={setInvitePhone}
                  keyboardType="phone-pad"
                  placeholder="00000 00000"
                  placeholderTextColor={HOST_COLORS.greyDim}
                  maxLength={14}
                />
              </View>

              <Text style={styles.fieldLabel}>Role</Text>
              <View style={{ gap: 10 }}>
                {ROLE_OPTIONS.map((opt) => {
                  const active = inviteRole === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.roleCard, active && styles.roleCardActive]}
                      onPress={() => setInviteRole(opt.id)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.roleTitle, active && { color: HOST_COLORS.black }]}>
                          {opt.title}
                        </Text>
                        <Text
                          style={[styles.roleSub, active && { color: HOST_COLORS.greyOnPaper }]}
                        >
                          {opt.subtitle}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? HOST_COLORS.black : HOST_COLORS.greyDim}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>In which crews?</Text>
              <View style={styles.chipsWrap}>
                {crewOptions.map((c) => {
                  const active = selectedCrewIds.includes(c.id);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => toggleCrewId(c.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <HostPillButton
                label="Send invite"
                variant="paper"
                disabled={!canSend}
                onPress={handleSendInvite}
                style={{ marginTop: 26 }}
              />
            </ScrollView>
          )}

          {view === 'inviting' && (
            <View style={styles.centerStage}>
              <HostRunningLine width={160} style={{ marginBottom: 20 }} />
              <Text style={styles.heading}>Inviting +91 {cleanDigits}</Text>
              <Text style={styles.subtitle}>Sending their access link...</Text>
            </View>
          )}

          {view === 'edit' && editingMember && (
            <View style={styles.scrollContent}>
              <Text style={styles.fieldLabel}>Role</Text>
              <View style={{ gap: 10 }}>
                {ROLE_OPTIONS.map((opt) => {
                  const active = editingMember.role === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.roleCard, active && styles.roleCardActive]}
                      onPress={() => setEditingMember({ ...editingMember, role: opt.id })}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.roleTitle, active && { color: HOST_COLORS.black }]}>
                          {opt.title}
                        </Text>
                        <Text
                          style={[styles.roleSub, active && { color: HOST_COLORS.greyOnPaper }]}
                        >
                          {opt.subtitle}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? HOST_COLORS.black : HOST_COLORS.greyDim}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              <HostPillButton
                label="Save"
                variant="paper"
                onPress={() => {
                  setMembers((prev) =>
                    prev.map((m) => (m.id === editingMember.id ? editingMember : m))
                  );
                  setView('list');
                }}
                style={{ marginTop: 24 }}
              />
              <HostPillButton
                label={`Remove from ${crewName}`}
                variant="danger"
                onPress={() => {
                  setMembers((prev) => prev.filter((m) => m.id !== editingMember.id));
                  setView('list');
                }}
                style={{ marginTop: 10 }}
              />
            </View>
          )}
        </AnimatedStepSlide>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28 },
  heading: { fontFamily: HOST_FONTS.heading, fontSize: 32, color: HOST_COLORS.paper },
  subtitle: { fontFamily: HOST_FONTS.regular, fontSize: 13.5, color: HOST_COLORS.grey, marginTop: 4, marginBottom: 18 },
  groupCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: HOST_FONTS.extrabold, fontSize: 15, color: HOST_COLORS.black },
  memberName: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  memberMeta: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  remindPill: {
    backgroundColor: '#262629',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  remindText: { fontFamily: HOST_FONTS.bold, fontSize: 12, color: HOST_COLORS.paper },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  addDashedBtn: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.20)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  addDashedText: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  fieldLabel: { fontFamily: HOST_FONTS.semibold, fontSize: 12.5, color: HOST_COLORS.grey, marginTop: 16, marginBottom: 8 },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
  },
  prefix: { fontFamily: HOST_FONTS.bold, fontSize: 16, color: HOST_COLORS.grey },
  phoneInput: { flex: 1, fontFamily: HOST_FONTS.bold, fontSize: 16, color: HOST_COLORS.paper },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 18,
    padding: 15,
  },
  roleCardActive: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  roleTitle: { fontFamily: HOST_FONTS.bold, fontSize: 15, color: HOST_COLORS.paper },
  roleSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chipActive: { backgroundColor: HOST_COLORS.paper, borderColor: HOST_COLORS.paper },
  chipText: { fontFamily: HOST_FONTS.semibold, fontSize: 13.5, color: HOST_COLORS.paper },
  chipTextActive: { color: HOST_COLORS.black },
  centerStage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
});
