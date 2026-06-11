import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { DraftExercise, useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function ExercisesScreen() {
  const { draft, addDraftExercise, updateDraftExercise } = useAppState();
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const dayNames = draft.dayNames.slice(0, draft.splitCount);
  const exercises = draft.exercisesByDay[`day-${activeDayIndex}`] ?? [];
  const canContinue = dayNames.every((_, index) =>
    (draft.exercisesByDay[`day-${index}`] ?? []).some((exercise) => exercise.name.trim().length > 0),
  );

  function goNext() {
    if (!canContinue) {
      setShowWarning(true);
      return;
    }
    router.push('/onboarding/review');
  }

  return (
    <LabScreen showBottomNav={false}>
      <TopBar label="第 3 / 4 步" title="添加动作" action={<ActionButton label="上一步" href="/onboarding/training-days" tone="ghost" />} />

      <Panel accent>
        <View style={styles.tabs}>
          {dayNames.map((dayName, index) => (
            <Pressable key={index} onPress={() => setActiveDayIndex(index)} style={[styles.tab, activeDayIndex === index && styles.tabActive]}>
              <Text style={[styles.tabText, activeDayIndex === index && styles.tabTextActive]}>{dayName || `Day ${String.fromCharCode(65 + index)}`}</Text>
            </Pressable>
          ))}
        </View>

        <SectionTitle>动作列表</SectionTitle>
        {exercises.length === 0 ? <Text style={styles.emptyText}>这个训练日还没有动作</Text> : null}
        {exercises.map((exercise, index) => (
          <ExerciseEditor
            key={index}
            exercise={exercise}
            onChange={(patch) => updateDraftExercise(activeDayIndex, index, patch)}
          />
        ))}
        <ActionButton label="添加动作" onPress={() => addDraftExercise(activeDayIndex)} tone="ghost" />
      </Panel>

      {showWarning ? <Text style={styles.warning}>每个训练日至少添加 1 个动作，才可以继续。</Text> : null}
      <ActionButton label="下一步：确认计划" onPress={goNext} />
    </LabScreen>
  );
}

function ExerciseEditor({ exercise, onChange }: { exercise: DraftExercise; onChange: (patch: Partial<DraftExercise>) => void }) {
  return (
    <View style={styles.exerciseBox}>
      <Field label="动作名" value={exercise.name} onChangeText={(name) => onChange({ name })} placeholder="例如：杠铃卧推" />
      <View style={styles.grid}>
        <NumberField label="组数" value={exercise.targetSets} onChange={(targetSets) => onChange({ targetSets })} />
        <NumberField label="次数下限" value={exercise.repMin} onChange={(repMin) => onChange({ repMin })} />
        <NumberField label="次数上限" value={exercise.repMax} onChange={(repMax) => onChange({ repMax })} />
        <LoadField label="初始负荷" exercise={exercise} onChange={onChange} />
        <NumberField label="目标 RPE" value={exercise.targetRpe} onChange={(targetRpe) => onChange({ targetRpe })} />
        <NumberField label="休息时间" value={exercise.restSeconds} onChange={(restSeconds) => onChange({ restSeconds })} />
        <NumberField label="进阶步长" value={exercise.weightIncrement ?? 2.5} onChange={(weightIncrement) => onChange({ weightIncrement })} />
        <View style={styles.unitSelectorField}>
          <Text style={styles.fieldLabel}>负重单位</Text>
          <View style={styles.unitTabs}>
            {(['kg', 'lbs', 'plate'] as const).map((unit) => (
              <Pressable
                key={unit}
                onPress={() => onChange({ weightUnit: unit })}
                style={[styles.unitTab, (exercise.weightUnit ?? 'kg') === unit && styles.unitTabActive]}
              >
                <Text style={[styles.unitTabText, (exercise.weightUnit ?? 'kg') === unit && styles.unitTabTextActive]}>
                  {unit === 'plate' ? '片' : unit}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={labColors.muted} style={styles.input} />
    </View>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.numberField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={String(value)}
        onChangeText={(text) => onChange(Number(text) || 0)}
        keyboardType="decimal-pad"
        selectTextOnFocus
        style={styles.input}
      />
    </View>
  );
}

function LoadField({
  label,
  exercise,
  onChange,
}: {
  label: string;
  exercise: DraftExercise;
  onChange: (patch: Partial<DraftExercise>) => void;
}) {
  const value = exercise.startingWeightLabel ?? String(exercise.startingWeight);

  return (
    <View style={styles.numberField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(text) => {
          const trimmed = text.trim();
          const numericValue = Number(trimmed);
          onChange({
            startingWeight: Number.isFinite(numericValue) && trimmed.length > 0 ? numericValue : 0,
            startingWeightLabel: Number.isFinite(numericValue) && trimmed.length > 0 ? undefined : text,
          });
        }}
        placeholder="例如：72.5 或 自重"
        placeholderTextColor={labColors.muted}
        selectTextOnFocus
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  tab: {
    minHeight: 38,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    justifyContent: 'center',
    paddingHorizontal: labSpacing.md,
  },
  tabActive: {
    borderColor: labColors.green,
    backgroundColor: 'rgba(184, 255, 61, 0.12)',
  },
  tabText: {
    color: labColors.soft,
    fontSize: 12,
    fontWeight: '900',
  },
  tabTextActive: {
    color: labColors.green,
  },
  emptyText: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  exerciseBox: {
    gap: labSpacing.md,
    padding: labSpacing.md,
    borderRadius: labRadius.md,
    borderWidth: 1,
    borderColor: labColors.rail,
    backgroundColor: labColors.surface,
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  input: {
    minHeight: 46,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    color: labColors.text,
    paddingHorizontal: labSpacing.md,
    fontSize: 14,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  numberField: {
    minWidth: 118,
    flex: 1,
    gap: 8,
  },
  warning: {
    color: labColors.amber,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  unitSelectorField: {
    minWidth: 118,
    flex: 1,
    gap: 8,
  },
  unitTabs: {
    flexDirection: 'row',
    height: 46,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    overflow: 'hidden',
    padding: 3,
    gap: 3,
  },
  unitTab: {
    flex: 1,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unitTabActive: {
    backgroundColor: labColors.greenDeep,
  },
  unitTabText: {
    color: labColors.soft,
    fontSize: 12,
    fontWeight: '800',
  },
  unitTabTextActive: {
    color: labColors.text,
    fontWeight: '900',
  },
});
