import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getRhythmLabel } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';
import { RhythmType } from '@/types/training';

export default function ReviewPlanScreen() {
  const { draft, saveDraftAsProgram } = useAppState();
  const dayNames = draft.dayNames.slice(0, draft.splitCount);
  const preview = buildPreview(dayNames, draft.rhythmType);
  const emptyDayNames = dayNames.filter((_, index) =>
    !(draft.exercisesByDay[`day-${index}`] ?? []).some((exercise) => exercise.name.trim().length > 0),
  );
  const canStartPlan = emptyDayNames.length === 0;

  function startPlan() {
    if (!canStartPlan) {
      return;
    }
    saveDraftAsProgram();
    router.replace('/');
  }

  return (
    <LabScreen showBottomNav={false}>
      <TopBar label="第 4 / 4 步" title="确认计划" action={<ActionButton label="上一步" href="/onboarding/exercises" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>计划概览</SectionTitle>
        <DataRow label="计划名称" value={draft.name || '我的增肌周期'} />
        <DataRow label="训练日数量" value={`${draft.splitCount} 天`} />
        <DataRow label="训练节奏" value={getRhythmLabel(draft.rhythmType)} />
        <DataRow label="循环安排" value={draft.deloadIntervalWeeks > 0 ? `推进 ${draft.deloadIntervalWeeks} 个循环，减载 1 个循环` : '暂不设置'} />
      </Panel>

      <Panel>
        <SectionTitle>训练日动作数</SectionTitle>
        {dayNames.map((dayName, index) => (
          <DataRow
            key={index}
            label={dayName || `Day ${String.fromCharCode(65 + index)}`}
            value={`${(draft.exercisesByDay[`day-${index}`] ?? []).filter((exercise) => exercise.name.trim()).length} 个动作`}
          />
        ))}
      </Panel>

      <Panel>
        <SectionTitle>滚动循环预览</SectionTitle>
        {preview.map((item, index) => (
          <DataRow key={`${item}-${index}`} label={`Day ${index + 1}`} value={item} />
        ))}
      </Panel>

      <View style={styles.actions}>
        {!canStartPlan ? (
          <Text style={styles.warning}>
            请先给 {emptyDayNames.join('、')} 添加至少 1 个动作，再开始执行计划。
          </Text>
        ) : null}
        {canStartPlan ? (
          <ActionButton label="开始执行计划" onPress={startPlan} />
        ) : (
          <ActionButton label="返回添加动作" href="/onboarding/exercises" tone="blue" />
        )}
      </View>
    </LabScreen>
  );
}

function buildPreview(dayNames: string[], rhythmType: RhythmType) {
  const trainDaysBeforeRest = rhythmType === 'train_3_rest_1' ? 3 : 2;
  let trainingCursor = 0;
  return Array.from({ length: 7 }, (_, index) => {
    const rhythmDay = index % (trainDaysBeforeRest + 1);
    if (rhythmDay === trainDaysBeforeRest) {
      return '休息';
    }
    const dayName = dayNames[trainingCursor % dayNames.length] || `Day ${String.fromCharCode(65 + (trainingCursor % dayNames.length))}`;
    trainingCursor += 1;
    return dayName;
  });
}

const styles = StyleSheet.create({
  actions: {
    gap: labSpacing.sm,
  },
  warning: {
    color: labColors.amber,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
});
