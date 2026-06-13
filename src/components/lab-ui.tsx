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
import { labColors, labSpacing } from '@/theme/lab';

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
    <View style={[styles.metric, metricTones[tone]]}>
      <Text style={[styles.metricLabel, metricTextTones[tone]]}>{label}</Text>
      <Text style={[styles.metricValue, metricTextTones[tone]]}>{value}</Text>
    </View>
  );
}

export function Badge({ children, tone = 'neutral' }: PropsWithChildren<{ tone?: keyof typeof badgeTones }>) {
  return (
    <View style={[styles.badge, badgeTones[tone]]}>
      <Text style={[styles.badgeText, badgeTextTones[tone]]}>{children}</Text>
    </View>
  );
}

export function BentoGrid({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.bentoGrid, style]}>{children}</View>;
}

export function BentoCard({
  children,
  style,
  size = 'small',
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; size?: 'small' | 'large' | 'wide' }>) {
  const cardStyle = size === 'large' ? styles.bentoCardLarge : (size === 'wide' ? styles.bentoCardWide : styles.bentoCardSmall);
  return (
    <View style={[styles.bentoCard, cardStyle, style]}>
      {children}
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
  const renderContent = (pressed: boolean) => (
    <View style={[
      styles.button,
      buttonTones[tone],
      pressed && styles.buttonPressed
    ]}>
      <Text style={[
        styles.buttonText,
        tone === 'blue' && styles.blueButtonText,
        tone === 'ghost' && styles.ghostButtonText
      ]}>{label}</Text>
    </View>
  );

  const pressStyle = ({ pressed }: { pressed: boolean }) => [
    {
      transform: [
        { translateX: pressed ? 2 : 0 },
        { translateY: pressed ? 2 : 0 }
      ]
    }
  ];

  if (href) {
    return (
      <Pressable
        onPress={() => router.push(href)}
        style={pressStyle}
      >
        {({ pressed }) => renderContent(pressed)}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={pressStyle}
    >
      {({ pressed }) => renderContent(pressed)}
    </Pressable>
  );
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

const metricTones = StyleSheet.create({
  neutral: { backgroundColor: '#FFFFFF' },
  green: { backgroundColor: '#D1FA31' },
  blue: { backgroundColor: '#A2E8B9' },
  amber: { backgroundColor: '#FFD485' },
  red: { backgroundColor: '#FFA09E' },
});

const metricTextTones = StyleSheet.create({
  neutral: { color: '#1B2E5B' },
  green: { color: '#000000' },
  blue: { color: '#1B2E5B' },
  amber: { color: '#1B2E5B' },
  red: { color: '#1B2E5B' },
});

const badgeTones = StyleSheet.create({
  neutral: { borderColor: '#000000', backgroundColor: '#FFFFFF' },
  green: { borderColor: '#000000', backgroundColor: '#D1FA31' },
  blue: { borderColor: '#000000', backgroundColor: '#A2E8B9' },
  amber: { borderColor: '#000000', backgroundColor: '#FFD485' },
  red: { borderColor: '#000000', backgroundColor: '#FFA09E' },
});

const badgeTextTones = StyleSheet.create({
  neutral: { color: '#1B2E5B' },
  green: { color: '#000000' },
  blue: { color: '#1B2E5B' },
  amber: { color: '#1B2E5B' },
  red: { color: '#1B2E5B' },
});

const buttonTones = StyleSheet.create({
  green: { backgroundColor: labColors.green, borderColor: '#000000' },
  blue: { backgroundColor: labColors.rail, borderColor: '#000000' },
  ghost: { backgroundColor: '#FFFFFF', borderColor: '#000000' },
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
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 110,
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
    color: labColors.muted,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: '900',
  },
  title: {
    color: labColors.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    marginTop: 4,
  },
  panel: {
    backgroundColor: labColors.surface,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 16,
    gap: labSpacing.md,
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 4, height: 4 },
    shadowRadius: 0,
    elevation: 4,
  },
  panelAccent: {
    backgroundColor: '#D1FA31',
  },
  sectionTitle: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metric: {
    flex: 1,
    minWidth: 104,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
  },
  metricLabel: {
    color: labColors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  metricValue: {
    marginTop: 6,
    color: labColors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '900',
  },
  button: {
    minHeight: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: labSpacing.lg,
    borderWidth: 2.5,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 3, height: 3 },
    shadowRadius: 0,
    elevation: 3,
  },
  buttonText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '900',
  },
  blueButtonText: {
    color: '#FFFFFF',
  },
  ghostButtonText: {
    color: '#000000',
  },
  dataRow: {
    minHeight: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: labSpacing.md,
  },
  dataLabel: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  dataValue: {
    color: labColors.text,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    flexShrink: 1,
  },
  bottomNav: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 16,
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#1B2E5B',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 3, height: 3 },
    shadowRadius: 0,
    elevation: 5,
  },
  navItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navItemActive: {
    backgroundColor: '#D1FA31',
  },
  navText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  navTextActive: {
    color: '#000000',
  },
  buttonPressed: {
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    width: '100%',
  },
  bentoCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 16,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 3, height: 3 },
    shadowRadius: 0,
    elevation: 3,
  },
  bentoCardSmall: {
    flex: 1,
    minWidth: '45%',
    height: 100,
  },
  bentoCardLarge: {
    width: '100%',
    minHeight: 120,
  },
  bentoCardWide: {
    width: '100%',
    height: 100,
  },
});
