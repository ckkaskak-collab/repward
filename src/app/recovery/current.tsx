import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius } from '@/theme/lab';

export default function RecoveryCurrentScreen() {
  const { activeProgram, addWorkoutHistory, syncWorkoutToBackend, markCurrentWorkoutCompleted } = useAppState();

  const [sleep, setSleep] = useState<'poor' | 'average' | 'good'>('average');
  const [soreness, setSoreness] = useState<'none' | 'mild' | 'obvious'>('none');
  const [fatigue, setFatigue] = useState<'low' | 'medium' | 'high'>('low');

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="恢复记录" title="没有激活的计划" />
        <Panel accent>
          <Text style={styles.errorText}>请先在首页创建计划。</Text>
          <ActionButton label="回到首页" href="/" />
        </Panel>
      </LabScreen>
    );
  }

  const handleSave = () => {
    const historyRecord = {
      id: `history-${Date.now()}`,
      planId: activeProgram.plan.id,
      dayName: '恢复记录',
      completedExercises: 0,
      totalVolume: 0,
      isRecoveryLog: true,
      sleepQuality: sleep,
      sorenessLevel: soreness,
      fatigueLevel: fatigue,
    };
    addWorkoutHistory(historyRecord);
    syncWorkoutToBackend(historyRecord, 'rest');

    markCurrentWorkoutCompleted('rest');
    router.replace('/');
  };

  return (
    <LabScreen>
      <TopBar
        label="恢复记录"
        title="记录恢复状态"
        action={<ActionButton label="返回" onPress={() => router.back()} tone="ghost" />}
      />

      <Panel>
        <SectionTitle>睡眠质量</SectionTitle>
        <View style={styles.optionRow}>
          <SelectorButton
            label="差"
            active={sleep === 'poor'}
            onPress={() => setSleep('poor')}
            tone="red"
          />
          <SelectorButton
            label="一般"
            active={sleep === 'average'}
            onPress={() => setSleep('average')}
            tone="amber"
          />
          <SelectorButton
            label="好"
            active={sleep === 'good'}
            onPress={() => setSleep('good')}
            tone="green"
          />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>肌肉酸痛感</SectionTitle>
        <View style={styles.optionRow}>
          <SelectorButton
            label="无酸痛"
            active={soreness === 'none'}
            onPress={() => setSoreness('none')}
            tone="green"
          />
          <SelectorButton
            label="轻微"
            active={soreness === 'mild'}
            onPress={() => setSoreness('mild')}
            tone="amber"
          />
          <SelectorButton
            label="明显"
            active={soreness === 'obvious'}
            onPress={() => setSoreness('obvious')}
            tone="red"
          />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>身体疲劳度 (中枢/精神)</SectionTitle>
        <View style={styles.optionRow}>
          <SelectorButton
            label="低疲劳"
            active={fatigue === 'low'}
            onPress={() => setFatigue('low')}
            tone="green"
          />
          <SelectorButton
            label="中等"
            active={fatigue === 'medium'}
            onPress={() => setFatigue('medium')}
            tone="amber"
          />
          <SelectorButton
            label="疲劳偏高"
            active={fatigue === 'high'}
            onPress={() => setFatigue('high')}
            tone="red"
          />
        </View>
      </Panel>

      <ActionButton label="保存并锁定记录" onPress={handleSave} />
    </LabScreen>
  );
}

function SelectorButton({
  label,
  active,
  onPress,
  tone = 'green',
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  tone?: 'green' | 'amber' | 'red';
}) {
  const getActiveStyle = () => {
    if (tone === 'green') return styles.activeGreen;
    if (tone === 'amber') return styles.activeAmber;
    return styles.activeRed;
  };

  const getTextStyle = () => {
    if (tone === 'green') return styles.textGreen;
    if (tone === 'amber') return styles.textAmber;
    return styles.textRed;
  };

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.selectorBtn,
        active && styles.selectorBtnActive,
        active && getActiveStyle(),
      ]}
    >
      <Text style={[styles.selectorBtnText, active && getTextStyle()]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  selectorBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  selectorBtnActive: {
    borderWidth: 1.5,
  },
  activeGreen: {
    borderColor: 'rgba(167, 209, 41, 0.8)',
    backgroundColor: 'rgba(167, 209, 41, 0.12)',
  },
  activeAmber: {
    borderColor: 'rgba(185, 109, 28, 0.8)',
    backgroundColor: 'rgba(185, 109, 28, 0.1)',
  },
  activeRed: {
    borderColor: 'rgba(201, 77, 67, 0.8)',
    backgroundColor: 'rgba(201, 77, 67, 0.1)',
  },
  selectorBtnText: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  textGreen: {
    color: labColors.greenDeep,
    fontWeight: '900',
  },
  textAmber: {
    color: labColors.amber,
    fontWeight: '900',
  },
  textRed: {
    color: labColors.red,
    fontWeight: '900',
  },
  errorText: {
    color: labColors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
});
