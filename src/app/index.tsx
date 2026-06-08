import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getNextTrainingPreview, getPlanRhythmLabel, getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function HomeScreen() {
  const { activeProgram } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar title="周期控制台" />
        <Panel accent style={styles.emptyHero}>
          <View style={styles.scanLine} />
          <Text style={styles.emptyTitle}>你的增肌周期还没建立</Text>
          <Text style={styles.emptyCopy}>先创建一个属于你的训练分化。你决定练什么，系统负责滚动安排、记录表现、判断下次怎么进阶。</Text>
          <View style={styles.emptyActions}>
            <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
            <ActionButton label="查看示例计划" href="/example-plan" tone="ghost" />
            <ActionButton label="了解 RPE / 减载 / 进阶规则" href="/education" tone="ghost" />
          </View>
        </Panel>
      </LabScreen>
    );
  }

  const { plan, trainingDays, exercises } = activeProgram;
  const sessionType = getTodaySessionType(plan);
  const todayTemplate = getTrainingDayForRollingIndex(plan, trainingDays);
  const nextTemplate = getNextTrainingPreview(plan, trainingDays);
  const todayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === todayTemplate.id);
  const isCompleted = activeProgram.completedDayIndex === plan.currentDayIndex;
  const statusLabel = isCompleted ? '已完成' : sessionType === 'training' ? '训练日' : sessionType === 'deload' ? '减载日' : '休息日';
  const statusTone = isCompleted ? 'green' : sessionType === 'training' ? 'green' : sessionType === 'deload' ? 'amber' : 'blue';
  return (
    <LabScreen>
      <TopBar label="训练控制台" title="今日训练计划" action={<Badge tone={statusTone}>{statusLabel}</Badge>} />

      <Panel accent style={styles.hero}>
        <View style={styles.scanLine} />
        <Text style={styles.heroLabel}>当天训练计划</Text>
        <Text style={styles.heroTitle}>{todayTemplate.name}</Text>
        <Text style={styles.heroCopy}>
          {todayExercises.length} 个动作 · 当前第 {plan.currentWeek} 个循环
        </Text>
        <View style={styles.metricGrid}>
          <Metric label="循环" value={`${plan.currentWeek}/${plan.cycleLengthWeeks}`} tone="blue" />
          <Metric label="节奏" value={getPlanRhythmLabel(plan)} />
          <Metric label="减载" value={plan.deloadIntervalWeeks > 0 ? `第 ${plan.deloadIntervalWeeks + 1} 个循环` : '未设置'} tone="amber" />
        </View>
        {isCompleted ? (
          <View style={styles.completedButton}>
            <Text style={styles.completedButtonText}>已完成</Text>
          </View>
        ) : (
          <ActionButton label={sessionType === 'rest' ? '仍然训练' : '开始训练'} href="/workout/current" />
        )}
      </Panel>

      <Panel>
        <SectionTitle>今日动作</SectionTitle>
        {todayExercises.length > 0 ? todayExercises.map((exercise) => (
          <DataRow
            key={exercise.id}
            label={exercise.name}
            value={`${exercise.targetSets} 组 · ${exercise.repMin}-${exercise.repMax} 次 · ${exercise.startingWeight}kg`}
          />
        )) : <DataRow label="动作" value="还没有动作，请到计划页补充" />}
      </Panel>

      <Panel>
        <SectionTitle>下一练</SectionTitle>
        <Text style={styles.nextTitle}>{nextTemplate.name}</Text>
      </Panel>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  emptyHero: {
    minHeight: 318,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emptyTitle: {
    color: labColors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  emptyCopy: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
  emptyActions: {
    gap: labSpacing.sm,
  },
  hero: {
    overflow: 'hidden',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,
    backgroundColor: labColors.green,
    opacity: 0.75,
  },
  heroLabel: {
    color: labColors.green,
    fontSize: 12,
    fontWeight: '900',
  },
  heroTitle: {
    color: labColors.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  heroCopy: {
    color: labColors.soft,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  nextTitle: {
    color: labColors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  completedButton: {
    minHeight: 52,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(184, 255, 61, 0.4)',
    backgroundColor: 'rgba(184, 255, 61, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedButtonText: {
    color: labColors.green,
    fontSize: 15,
    fontWeight: '900',
  },
});
