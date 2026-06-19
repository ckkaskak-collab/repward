import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';

import { ActionButton, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getRhythmParts } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function PlanScreen() {
  const { activeProgram, cloudSyncStatus, syncNow, updatePlan } = useAppState();
  const [cycleMenuOpen, setCycleMenuOpen] = useState(false);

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
  const isFixedDeloadCycle = plan.deloadIntervalWeeks > 0 && plan.currentWeek % (plan.deloadIntervalWeeks + 1) === 0;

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
            open={cycleMenuOpen}
            onToggle={() => setCycleMenuOpen((current) => !current)}
            onChange={(count) => {
              updatePlan({ cycleLengthWeeks: count, deloadIntervalWeeks: count });
              setCycleMenuOpen(false);
            }}
          />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>减载管理</SectionTitle>
        {isFixedDeloadCycle ? (
          <View style={styles.deloadStatus}>
            <Text style={styles.deloadStatusText}>
              当前处于计划减载循环 (第 {plan.currentWeek} 循环)。本循环结束后将自动恢复正常训练。
            </Text>
          </View>
        ) : plan.status === 'deload' ? (
          <View style={styles.deloadStatus}>
            <Text style={[styles.deloadStatusText, { color: labColors.amber }]}>
              ⚠️ 当前处于手动减载状态。所有训练将调整为减载模式。
            </Text>
            <ActionButton
              label="结束手动减载"
              onPress={() => updatePlan({ status: 'active' })}
              tone="blue"
            />
          </View>
        ) : (
          <View style={styles.deloadStatus}>
            <Text style={styles.deloadStatusText}>
              当前处于正常训练状态。你可以手动开启减载，或者等待固定减载循环。
            </Text>
            <ActionButton
              label="开启手动减载"
              onPress={() => updatePlan({ status: 'deload' })}
              tone="ghost"
            />
          </View>
        )}
      </Panel>

      <Panel>
        <SectionTitle>训练日</SectionTitle>
        {trainingDays.map((day) => {
          const dayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === day.id);
          return (
            <View key={day.id} style={styles.dayRow}>
              <View style={styles.dayCopy}>
                <DataRow label="名称" value={day.name} />
                <DataRow label="动作数量" value={`${dayExercises.length} 个`} />
              </View>
              <ActionButton label="编辑" href={`/plan/day/${day.id}`} tone="ghost" />
            </View>
          );
        })}
      </Panel>

      <Panel>
        <SectionTitle>保存修改</SectionTitle>
        <Text style={styles.emptyText}>
          {cloudSyncStatus === 'dirty' ? '本机有尚未同步的计划修改。' : '可手动确认当前计划已保存到账号。'}
        </Text>
        <ActionButton label="保存并同步" onPress={syncNow} tone="blue" />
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
    gap: labSpacing.sm,
  },
  selectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: labSpacing.md,
  },
  selectLabel: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  selectButton: {
    minHeight: 44,
    flex: 1,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: labSpacing.md,
    gap: labSpacing.sm,
  },
  caret: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  selectButtonText: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
    flex: 1,
  },
  menu: {
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    overflow: 'hidden',
  },
  menuItem: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: labSpacing.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  menuItemActive: {
    backgroundColor: '#D1FA31',
  },
  menuItemText: {
    color: '#1B2E5B',
    fontSize: 13,
    fontWeight: '800',
  },
  menuItemTextActive: {
    color: '#000000',
    fontWeight: '900',
  },
  deloadStatus: {
    gap: labSpacing.sm,
  },
  deloadStatusText: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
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

function CycleSelect({
  value,
  open,
  onToggle,
  onChange,
}: {
  value: number;
  open: boolean;
  onToggle: () => void;
  onChange: (value: number) => void;
}) {
  const options = [4, 5, 6];
  const currentValue = options.includes(value) ? value : 6;

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={onToggle} style={styles.selectButton}>
        <Text style={styles.caret}>{open ? '▲' : '▼'}</Text>
        <Text style={styles.selectButtonText}>{currentValue} 循环 + 减载 1 循环</Text>
      </Pressable>
      {open ? (
        <View style={styles.menu}>
          {options.map((option) => (
            <Pressable key={option} onPress={() => onChange(option)} style={[styles.menuItem, option === currentValue && styles.menuItemActive]}>
              <Text style={[styles.menuItemText, option === currentValue && styles.menuItemTextActive]}>
                {option} 循环 + 减载 1 循环
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
