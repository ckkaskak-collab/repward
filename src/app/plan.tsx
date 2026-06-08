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
        <SectionTitle>训练节奏</SectionTitle>
        <View style={styles.chipRow}>
          <Chip
            active={plan.rhythmType === 'train_2_rest_1'}
            label="练 2 休 1"
            onPress={() => updatePlan({ rhythmType: 'train_2_rest_1', rhythmTrainDays: 2, rhythmRestDays: 1 })}
          />
          <Chip
            active={plan.rhythmType === 'train_3_rest_1'}
            label="练 3 休 1"
            onPress={() => updatePlan({ rhythmType: 'train_3_rest_1', rhythmTrainDays: 3, rhythmRestDays: 1 })}
          />
          <Chip
            active={plan.rhythmType === 'custom'}
            label="自定义"
            onPress={() => updatePlan({ rhythmType: 'custom', rhythmTrainDays: rhythm.trainDays, rhythmRestDays: rhythm.restDays })}
          />
        </View>
        {plan.rhythmType === 'custom' ? (
          <View style={styles.customRhythmRow}>
            <NumberField
              label="练"
              value={rhythm.trainDays}
              onChange={(rhythmTrainDays) => updatePlan({ rhythmType: 'custom', rhythmTrainDays })}
            />
            <NumberField
              label="休"
              value={rhythm.restDays}
              onChange={(rhythmRestDays) => updatePlan({ rhythmType: 'custom', rhythmRestDays })}
            />
          </View>
        ) : null}
      </Panel>

      <Panel>
        <SectionTitle>循环安排</SectionTitle>
        <View style={styles.chipRow}>
          {[4, 5, 6].map((count) => (
            <Chip
              key={count}
              active={plan.cycleLengthWeeks === count && plan.deloadIntervalWeeks === count}
              label={`${count} 循环 + 减载 1 循环`}
              onPress={() => updatePlan({ cycleLengthWeeks: count, deloadIntervalWeeks: count })}
            />
          ))}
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  chip: {
    minHeight: 42,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    justifyContent: 'center',
    paddingHorizontal: labSpacing.md,
  },
  chipActive: {
    borderColor: labColors.green,
    backgroundColor: 'rgba(184, 255, 61, 0.12)',
  },
  chipText: {
    color: labColors.soft,
    fontSize: 13,
    fontWeight: '900',
  },
  chipTextActive: {
    color: labColors.green,
  },
  customRhythmRow: {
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
});

function getSplitLabel(value: number) {
  if (value === 3) return '三分化';
  if (value === 4) return '四分化';
  return '五分化';
}

function Chip({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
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
