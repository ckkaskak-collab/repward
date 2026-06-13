import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable } from 'react-native';

import { ActionButton, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function PlanBasicsScreen() {
  const { draft, updateDraft } = useAppState();

  useEffect(() => {
    if (draft.deloadIntervalWeeks <= 0) {
      updateDraft({ deloadIntervalWeeks: 6, cycleLengthWeeks: 6 });
    }
  }, [draft.deloadIntervalWeeks, updateDraft]);

  return (
    <LabScreen showBottomNav={false}>
      <TopBar label="第 1 / 4 步" title="计划基础" action={<ActionButton label="取消" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>基础设置</SectionTitle>
        <Field label="计划名称" value={draft.name} onChangeText={(name) => updateDraft({ name })} />
        <SplitRow value={draft.splitCount} onChange={(splitCount) => updateDraft({ splitCount })} />
        <RhythmRow
          trainDays={draft.rhythmTrainDays ?? 2}
          restDays={draft.rhythmRestDays ?? 1}
          onChange={(patch) => updateDraft({ rhythmType: 'custom', ...patch })}
        />
        <DeloadRow
          value={draft.deloadIntervalWeeks > 0 ? draft.deloadIntervalWeeks : 6}
          onChange={(deloadIntervalWeeks) =>
            updateDraft({
              deloadIntervalWeeks,
              cycleLengthWeeks: deloadIntervalWeeks,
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

function SplitRow({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const options = [
    { value: 3, label: '三分化' },
    { value: 4, label: '四分化' },
    { value: 5, label: '五分化' },
  ];

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>分化类型</Text>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <Chip key={option.value} active={value === option.value} label={option.label} onPress={() => onChange(option.value)} />
        ))}
      </View>
    </View>
  );
}

function RhythmRow({
  trainDays,
  restDays,
  onChange,
}: {
  trainDays: number;
  restDays: number;
  onChange: (patch: { rhythmTrainDays?: number; rhythmRestDays?: number }) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>训练节奏</Text>
      <View style={styles.rhythmGrid}>
        <RhythmNumberField label="练" value={trainDays} onChange={(rhythmTrainDays) => onChange({ rhythmTrainDays })} />
        <RhythmNumberField label="休" value={restDays} onChange={(rhythmRestDays) => onChange({ rhythmRestDays })} />
      </View>
    </View>
  );
}

function RhythmNumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.rhythmField}>
      <Text style={styles.rhythmLabel}>{label}</Text>
      <TextInput
        value={String(value)}
        onChangeText={(text) => onChange(Math.max(1, Number(text) || 1))}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.rhythmValue}
      />
    </View>
  );
}

function DeloadRow({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const options = [
    { value: 4, label: '4 个循环 + 减载 1 个循环' },
    { value: 5, label: '5 个循环 + 减载 1 个循环' },
    { value: 6, label: '6 个循环 + 减载 1 个循环' },
  ];
  const selectedLabel = options.find((option) => option.value === value)?.label ?? options[2].label;

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>循环安排</Text>
      <Pressable onPress={() => setExpanded((current) => !current)} style={styles.selectButton}>
        <Text style={styles.selectIcon}>▼</Text>
        <Text style={styles.selectText}>{selectedLabel}</Text>
      </Pressable>
      {expanded ? (
        <View style={styles.selectMenu}>
          {options.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setExpanded(false);
              }}
              style={[styles.selectOption, value === option.value && styles.selectOptionActive]}
            >
              <Text style={[styles.selectOptionText, value === option.value && styles.selectOptionTextActive]}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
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
    borderColor: labColors.border,
    backgroundColor: labColors.rail,
  },
  chipText: {
    color: labColors.soft,
    fontSize: 13,
    fontWeight: '900',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  rhythmGrid: {
    flexDirection: 'row',
    gap: labSpacing.sm,
  },
  rhythmField: {
    flex: 1,
    gap: 8,
  },
  rhythmLabel: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  rhythmValue: {
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    color: labColors.text,
    paddingHorizontal: labSpacing.md,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '900',
  },
  selectButton: {
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    flexDirection: 'row',
    alignItems: 'center',
    gap: labSpacing.sm,
    paddingHorizontal: labSpacing.md,
  },
  selectIcon: {
    color: labColors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  selectText: {
    color: labColors.text,
    fontSize: 15,
    fontWeight: '900',
    flexShrink: 1,
  },
  selectMenu: {
    gap: 6,
  },
  selectOption: {
    minHeight: 42,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    justifyContent: 'center',
    paddingHorizontal: labSpacing.md,
  },
  selectOptionActive: {
    backgroundColor: labColors.rail,
  },
  selectOptionText: {
    color: labColors.soft,
    fontSize: 13,
    fontWeight: '900',
  },
  selectOptionTextActive: {
    color: '#FFFFFF',
  },
});
