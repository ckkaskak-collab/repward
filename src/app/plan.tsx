import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getPlanRhythmLabel, getRhythmParts } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function PlanScreen() {
  const { activeProgram, updatePlan } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="计划管理" title="还没有计划" />
        <Panel accent>
          <SectionTitle>创建你的训练分化</SectionTitle>
          <Text style={styles.emptyText}>计划页会在创建后展示训练日、节奏、循环安排和动作参数。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
          <ActionButton label="查看示例计划" href="/example-plan" tone="ghost" />
        </Panel>
      </LabScreen>
    );
  }

  const { plan, trainingDays, exercises } = activeProgram;
  const rhythm = getRhythmParts(plan);

  return (
    <LabScreen>
      <TopBar label="计划管理" title="当前周期" action={<ActionButton label="首页" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>{plan.name}</SectionTitle>
        <View style={styles.metrics}>
          <Metric label="推进循环" value={`${plan.cycleLengthWeeks} 个`} tone="blue" />
          <Metric label="当前循环" value={`第 ${plan.currentWeek} 个`} tone="green" />
          <Metric label="分化" value={getSplitLabel(plan.splitCount)} />
        </View>
        <DataRow label="训练节奏" value={getPlanRhythmLabel(plan)} />
        <DataRow label="循环安排" value={plan.deloadIntervalWeeks > 0 ? `推进 ${plan.cycleLengthWeeks} 个循环，减载 1 个循环` : '持续滚动，暂不设置减载'} />
      </Panel>

      <Panel>
        <SectionTitle>节奏与循环</SectionTitle>
        <View style={styles.compactRow}>
          <NumberField
            label="练"
            value={rhythm.trainDays}
            onChange={(rhythmTrainDays) => updatePlan({ rhythmType: 'custom', rhythmTrainDays, rhythmRestDays: rhythm.restDays })}
          />
          <NumberField
            label="休"
            value={rhythm.restDays}
            onChange={(rhythmRestDays) => updatePlan({ rhythmType: 'custom', rhythmTrainDays: rhythm.trainDays, rhythmRestDays })}
          />
        </View>
        <View style={styles.selectRow}>
          <Text style={styles.selectLabel}>循环安排</Text>
          <CycleSelect
            value={plan.cycleLengthWeeks}
            onChange={(count) => updatePlan({ cycleLengthWeeks: count, deloadIntervalWeeks: count })}
          />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>自定义分化</SectionTitle>
        {trainingDays.map((day) => {
          const dayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === day.id);
          return (
            <View key={day.id} style={styles.dayRow}>
              <View style={styles.dayCopy}>
                <DataRow label={day.name} value={day.muscleGroups.join(' / ')} />
                <DataRow label="动作数量" value={`${dayExercises.length} 个`} />
              </View>
              <ActionButton label="编辑" href={`/plan/day/${day.id}`} tone="ghost" />
            </View>
          );
        })}
      </Panel>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  dayRow: {
    gap: labSpacing.sm,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dayCopy: {
    gap: 2,
  },
  emptyText: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  compactRow: {
    flexDirection: 'row',
    gap: labSpacing.sm,
  },
  numberField: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  input: {
    minHeight: 44,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    color: labColors.text,
    paddingHorizontal: labSpacing.sm,
    fontWeight: '900',
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: labSpacing.md,
  },
  selectLabel: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  selectButton: {
    minHeight: 44,
    minWidth: 168,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    justifyContent: 'center',
    paddingHorizontal: labSpacing.md,
  },
  selectButtonText: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
});

function getSplitLabel(value: number) {
  if (value === 3) return '三分化';
  if (value === 4) return '四分化';
  return '五分化';
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.numberField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={String(value)}
        onChangeText={(text) => onChange(Math.max(1, Number(text) || 1))}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.input}
      />
    </View>
  );
}

function CycleSelect({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const options = [4, 5, 6];
  const currentIndex = Math.max(0, options.indexOf(value));
  const currentValue = options[currentIndex] ?? 6;

  return (
    <Pressable
      onPress={() => onChange(options[(currentIndex + 1) % options.length])}
      style={styles.selectButton}
    >
      <Text style={styles.selectButtonText}>{currentValue} 循环 + 减载 1 循环</Text>
    </Pressable>
  );
}
