import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';
import { ExerciseTemplate } from '@/types/training';

export default function TrainingDayEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeProgram, addExerciseToDay, deleteExercise, updateExercise, updateTrainingDay } = useAppState();
  const day = activeProgram?.trainingDays.find((item) => item.id === id);
  const exercises =
    activeProgram && day
      ? activeProgram.exercises
          .filter((exercise) => exercise.trainingDayTemplateId === day.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
      : [];

  if (!activeProgram || !day) {
    return (
      <LabScreen>
        <TopBar label="训练日编辑" title="还没有计划" />
        <Panel accent>
          <SectionTitle>先创建计划</SectionTitle>
          <DataRow label="状态" value="没有可编辑的训练日" />
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
        </Panel>
      </LabScreen>
    );
  }

  return (
    <LabScreen>
      <TopBar label="训练日编辑" title={day.name || '未命名训练日'} action={<ActionButton label="计划" href="/plan" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>训练日信息</SectionTitle>
        <EditField label="训练日名称" value={day.name} onChangeText={(name) => updateTrainingDay(day.id, { name })} />
        <DataRow label="动作数量" value={`${exercises.length} 个`} />
      </Panel>

      <Panel>
        <SectionTitle>动作列表</SectionTitle>
        {exercises.length === 0 ? <Text style={styles.emptyText}>这个训练日还没有动作</Text> : null}
        {exercises.map((exercise, index) => (
          <ExerciseEditor
            key={exercise.id}
            index={index}
            exercise={exercise}
            onDelete={() => deleteExercise(exercise.id)}
            onChange={(patch) => updateExercise(exercise.id, patch)}
          />
        ))}
        <ActionButton label="添加动作" onPress={() => addExerciseToDay(day.id)} tone="ghost" />
      </Panel>
    </LabScreen>
  );
}

function ExerciseEditor({
  exercise,
  index,
  onChange,
  onDelete,
}: {
  exercise: ExerciseTemplate;
  index: number;
  onChange: (patch: Partial<ExerciseTemplate>) => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseName}>{index + 1}. {exercise.name || '未命名动作'}</Text>
        <Pressable onPress={onDelete} style={styles.deleteButton}>
          <Text style={styles.deleteButtonText}>删除</Text>
        </Pressable>
      </View>
      <EditField label="动作名" value={exercise.name} onChangeText={(name) => onChange({ name })} />
      <View style={styles.inputGrid}>
        <NumberField label="组数" value={exercise.targetSets} onChange={(targetSets) => onChange({ targetSets })} />
        <NumberField label="次数下限" value={exercise.repMin} onChange={(repMin) => onChange({ repMin })} />
        <NumberField label="次数上限" value={exercise.repMax} onChange={(repMax) => onChange({ repMax })} />
        <LoadField label="初始负荷" exercise={exercise} onChange={onChange} />
        <NumberField label="目标 RPE" value={exercise.targetRpe} onChange={(targetRpe) => onChange({ targetRpe })} />
        <NumberField label="休息秒数" value={exercise.restSeconds} onChange={(restSeconds) => onChange({ restSeconds })} />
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

function EditField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} style={styles.input} />
    </View>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.field}>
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
  exercise: ExerciseTemplate;
  onChange: (patch: Partial<ExerciseTemplate>) => void;
}) {
  const value = exercise.startingWeightLabel ?? String(exercise.startingWeight);

  return (
    <View style={styles.field}>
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
  exerciseCard: {
    gap: labSpacing.md,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: labColors.rail,
  },
  exerciseName: {
    color: labColors.text,
    fontSize: 16,
    fontWeight: '900',
    flex: 1,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: labSpacing.sm,
  },
  deleteButton: {
    minHeight: 34,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 95, 109, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: labSpacing.sm,
  },
  deleteButtonText: {
    color: labColors.red,
    fontSize: 12,
    fontWeight: '900',
  },
  inputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  field: {
    minWidth: 126,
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
  emptyText: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  unitSelectorField: {
    minWidth: 126,
    flex: 1,
    gap: 6,
  },
  unitTabs: {
    flexDirection: 'row',
    height: 44,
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
