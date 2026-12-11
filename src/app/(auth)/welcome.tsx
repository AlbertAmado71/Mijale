import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Muted, Segmented } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { colors, radius, spacing } from '../../lib/theme';
import type { Lang, Role } from '../../lib/types';

export default function Welcome() {
  const { t, lang, setLang } = useApp();
  const [role, setRole] = useState<Role>('contractor');

  const RoleCard = ({ r, icon, title, desc }: { r: Role; icon: 'construct' | 'person'; title: string; desc: string }) => (
    <Pressable onPress={() => setRole(r)} style={[s.role, role === r && s.roleActive]}>
      <View style={[s.icon, role === r && { backgroundColor: colors.primary }]}>
        <Ionicons name={icon} size={26} color={role === r ? '#fff' : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.roleTitle}>{title}</Text>
        <Muted>{desc}</Muted>
      </View>
      {role === r && <Ionicons name="checkmark-circle" size={24} color={colors.primary} />}
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: spacing.xl }}>
        <View style={s.hero}>
          <Image source={require('../../../assets/icon.png')} style={s.mark} accessibilityIgnoresInvertColors />
          <Text style={s.logo}>
            Mi<Text style={{ color: colors.primary }}>Jale</Text>
          </Text>
          <Text style={s.tagline}>{t.appTagline}</Text>
        </View>

        <Text style={s.label}>{t.chooseLanguage}</Text>
        <Segmented<Lang>
          value={lang}
          onChange={(l) => void setLang(l)}
          options={[
            { value: 'es', label: 'Español' },
            { value: 'en', label: 'English' },
          ]}
        />

        <Text style={s.label}>{t.iAm}</Text>
        <RoleCard r="contractor" icon="construct" title={t.roleContractor} desc={t.roleContractorDesc} />
        <RoleCard r="worker" icon="person" title={t.roleWorker} desc={t.roleWorkerDesc} />

        <View style={{ flex: 1 }} />
        <Button
          title={t.continue}
          onPress={() => router.push({ pathname: '/sign-in', params: { role, mode: 'signup' } })}
        />
        <Button
          variant="ghost"
          title={t.haveAccount}
          onPress={() => router.push({ pathname: '/sign-in', params: { role, mode: 'signin' } })}
          style={{ marginTop: spacing.sm }}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xxl },
  mark: { width: 88, height: 88, borderRadius: 22, marginBottom: spacing.md },
  logo: { fontSize: 48, fontWeight: '900', color: colors.text, letterSpacing: -1 },
  tagline: { fontSize: 16, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
  label: { fontWeight: '700', color: colors.text, marginBottom: spacing.sm, fontSize: 15 },
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  roleActive: { borderColor: colors.primary, backgroundColor: '#FFF7ED' },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  roleTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
});
