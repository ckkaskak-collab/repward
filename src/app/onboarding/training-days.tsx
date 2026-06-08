import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function TrainingDaysScreen() {
  const { draft, updateDayName } = useAppState();
  const dayNames = draft.dayNames.slice(0, draft.splitCount);

  return (
    <LabScreen showBottomNav={false}>
      <TopBar label="第 2 / 4 步" title="命名训练日" action={<ActionButton label="上一步" href="/onboarding/plan-basics" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>训练日名称</SectionTitle>
        {dayNames.map((dayName, index) => (
          <View key={index} style={styles.field}>
            <Text style={styles.fieldLabel}>Day {String.fromCharCode(65 + index)}</Text>
            <TextInput
              value={dayName}
              onChangeText={(name) => updateDayName(index, name)}
              placeholder="例如：胸 + 三头"
              placeholderTextColor={labColors.muted}
              style={styles.input}
            />
          </View>
        ))}
      </Panel>

      <ActionButton label="下一步：添加动作" href="/onboarding/exercises" />
    </LabScreen>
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
});
