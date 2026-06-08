import { StyleSheet, Text, TextInput, View, Pressable } from 'react-native';

import { ActionButton, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';
import { RhythmType } from '@/types/training';

export default function PlanBasicsScreen() {
  const { draft, updateDraft } = useAppState();

  return (
    <LabScreen showBottomNav={false}>
      <TopBar label="第 1 / 4 步" title="计划基础" action={<ActionButton label="取消" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>基础设置</SectionTitle>
        <Field label="计划名称" value={draft.name} onChangeText={(name) => updateDraft({ name })} />
        <OptionRow label="训练日数量" options={[3, 4, 5]} value={draft.splitCount} onChange={(splitCount) => updateDraft({ splitCount })} suffix="天" />
        <RhythmRow value={draft.rhythmType} onChange={(rhythmType) => updateDraft({ rhythmType })} />
        <DeloadRow
          value={draft.deloadIntervalWeeks}
          onChange={(deloadIntervalWeeks) =>
            updateDraft({
              deloadIntervalWeeks,
              cycleLengthWeeks: deloadIntervalWeeks > 0 ? deloadIntervalWeeks : draft.cycleLengthWeeks,
            })
          }
        />
      </Panel>

      <ActionButton label="下一步：命名训练日" href="/onboarding/training-days" />
    </LabScreen>
  );
}

function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} style={styles.input} />
    </View>
  );
}

function OptionRow({
  label,
  options,
  value,
  onChange,
  suffix,
}: {
  label: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
  suffix: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <Chip key={option} active={value === option} label={`${option} ${suffix}`} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}

function RhythmRow({ value, onChange }: { value: RhythmType; onChange: (value: RhythmType) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>训练节奏</Text>
      <View style={styles.chipRow}>
        <Chip active={value === 'train_2_rest_1'} label="练 2 休 1" onPress={() => onChange('train_2_rest_1')} />
        <Chip active={value === 'train_3_rest_1'} label="练 3 休 1" onPress={() => onChange('train_3_rest_1')} />
      </View>
    </View>
  );
}

function DeloadRow({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>循环安排</Text>
      <View style={styles.chipRow}>
        <Chip active={value === 4} label="4 个循环 + 减载 1 个循环" onPress={() => onChange(4)} />
        <Chip active={value === 6} label="6 个循环 + 减载 1 个循环" onPress={() => onChange(6)} />
        <Chip active={value === 0} label="暂不设置" onPress={() => onChange(0)} />
      </View>
    </View>
  );
}

function Chip({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 8,
  },
  fieldLabel: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  input: {
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    color: labColors.text,
    paddingHorizontal: labSpacing.md,
    fontSize: 15,
    fontWeight: '800',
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
});
