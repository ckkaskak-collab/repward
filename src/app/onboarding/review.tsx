import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getRhythmLabel } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labSpacing } from '@/theme/lab';
import { RhythmType } from '@/types/training';

export default function ReviewPlanScreen() {
  const { draft, saveDraftAsProgram } = useAppState();
  const dayNames = draft.dayNames.slice(0, draft.splitCount);
  const preview = buildPreview(dayNames, draft.rhythmType);

  function startPlan() {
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
        <ActionButton label="开始执行计划" onPress={startPlan} />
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
});
