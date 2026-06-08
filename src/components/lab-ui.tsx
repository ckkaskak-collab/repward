import { router, usePathname } from 'expo-router';
import { PropsWithChildren, ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export function LabScreen({ children, showBottomNav = true }: PropsWithChildren<{ showBottomNav?: boolean }>) {
  const { activeProgram } = useAppState();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.appShell}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
        {showBottomNav && activeProgram ? <BottomNav /> : null}
      </View>
    </SafeAreaView>
  );
}

export function TopBar({ label, title, action }: { label?: string; title: string; action?: ReactNode }) {
  return (
    <View style={styles.topBar}>
      <View>
        {label ? <Text style={styles.kicker}>{label}</Text> : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      {action}
    </View>
  );
}

export function Panel({
  children,
  style,
  accent = false,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; accent?: boolean }>) {
  return <View style={[styles.panel, accent && styles.panelAccent, style]}>{children}</View>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'green' | 'blue' | 'amber' | 'red';
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, toneStyles[tone]]}>{value}</Text>
    </View>
  );
}

export function Badge({ children, tone = 'neutral' }: PropsWithChildren<{ tone?: keyof typeof badgeTones }>) {
  return (
    <View style={[styles.badge, badgeTones[tone]]}>
      <Text style={styles.badgeText}>{children}</Text>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  href,
  tone = 'green',
}: {
  label: string;
  onPress?: () => void;
  href?: string;
  tone?: 'green' | 'blue' | 'ghost';
}) {
  const content = (
    <View style={[styles.button, buttonTones[tone]]}>
      <Text style={[styles.buttonText, tone === 'ghost' && styles.ghostButtonText]}>{label}</Text>
    </View>
  );

  if (href) {
    return <Pressable onPress={() => router.push(href)}>{content}</Pressable>;
  }

  return <Pressable onPress={onPress}>{content}</Pressable>;
}

export function DataRow({ label, value, valueStyle }: { label: string; value: string; valueStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={styles.dataRow}>
      <Text style={styles.dataLabel}>{label}</Text>
      <Text style={[styles.dataValue, valueStyle]}>{value}</Text>
    </View>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const items = [
    { label: '今日', href: '/', active: pathname === '/' || pathname.startsWith('/workout') },
    { label: '计划', href: '/plan', active: pathname.startsWith('/plan') },
    { label: '历史', href: '/history', active: pathname.startsWith('/history') },
    { label: '设置', href: '/settings', active: pathname.startsWith('/settings') },
  ];

  return (
    <View style={styles.bottomNav}>
      {items.map((item) => (
        <Pressable key={item.href} onPress={() => router.push(item.href)} style={[styles.navItem, item.active && styles.navItemActive]}>
          <Text style={[styles.navText, item.active && styles.navTextActive]}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const toneStyles = StyleSheet.create({
  neutral: { color: labColors.text },
  green: { color: labColors.green },
  blue: { color: labColors.blue },
  amber: { color: labColors.amber },
  red: { color: labColors.red },
});

const badgeTones = StyleSheet.create({
  neutral: { borderColor: labColors.border, backgroundColor: labColors.surfaceElevated },
  green: { borderColor: 'rgba(184, 255, 61, 0.4)', backgroundColor: 'rgba(184, 255, 61, 0.08)' },
  blue: { borderColor: 'rgba(57, 217, 255, 0.35)', backgroundColor: 'rgba(57, 217, 255, 0.08)' },
  amber: { borderColor: 'rgba(255, 184, 77, 0.35)', backgroundColor: 'rgba(255, 184, 77, 0.08)' },
  red: { borderColor: 'rgba(255, 95, 109, 0.4)', backgroundColor: 'rgba(255, 95, 109, 0.08)' },
});

const buttonTones = StyleSheet.create({
  green: { backgroundColor: labColors.green },
  blue: { backgroundColor: labColors.blue },
  ghost: { backgroundColor: 'transparent', borderColor: labColors.border, borderWidth: 1 },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: labColors.background,
    alignItems: 'center',
  },
  appShell: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: labColors.background,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  screen: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 104,
    gap: 16,
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: labSpacing.md,
  },
  kicker: {
    color: labColors.green,
    fontSize: 12,
    letterSpacing: 0,
    textTransform: 'uppercase',
    fontWeight: '800',
  },
  title: {
    color: labColors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    marginTop: 4,
  },
  panel: {
    backgroundColor: labColors.surface,
    borderWidth: 1,
    borderColor: labColors.border,
    borderRadius: labRadius.md,
    padding: 18,
    gap: labSpacing.md,
  },
  panelAccent: {
    borderColor: 'rgba(184, 255, 61, 0.38)',
    backgroundColor: '#111710',
  },
  sectionTitle: {
    color: labColors.soft,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  metric: {
    flex: 1,
    minWidth: 104,
    padding: 12,
    borderRadius: labRadius.sm,
    backgroundColor: labColors.surfaceElevated,
    borderWidth: 1,
    borderColor: labColors.rail,
  },
  metricLabel: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  metricValue: {
    marginTop: 8,
    color: labColors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: labRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    color: labColors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  button: {
    minHeight: 52,
    borderRadius: labRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: labSpacing.lg,
  },
  buttonText: {
    color: labColors.black,
    fontSize: 15,
    fontWeight: '900',
  },
  ghostButtonText: {
    color: labColors.text,
  },
  dataRow: {
    minHeight: 34,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: labSpacing.md,
  },
  dataLabel: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  dataValue: {
    color: labColors.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },
  bottomNav: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: labRadius.md,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: 'rgba(17, 22, 28, 0.96)',
  },
  navItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: labRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navItemActive: {
    backgroundColor: labColors.green,
  },
  navText: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '900',
  },
  navTextActive: {
    color: labColors.black,
  },
});
