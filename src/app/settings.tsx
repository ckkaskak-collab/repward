import { StyleSheet, Text } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors } from '@/theme/lab';

export default function SettingsScreen() {
  const { activeProgram, clearProgram } = useAppState();

  return (
    <LabScreen>
      <TopBar label="偏好设置" title="设置" />

      <Panel accent>
        <SectionTitle>本地原型状态</SectionTitle>
        <DataRow label="后端" value="未接入" />
        <DataRow label="AI" value="未接入" />
        <DataRow label="当前计划" value={activeProgram ? activeProgram.plan.name : '未创建'} />
        <Text style={styles.note}>当前版本只做本地原型存储；Web 端可通过 localStorage 保留数据，真机可靠持久化尚未接入。</Text>
      </Panel>

      {activeProgram ? (
        <Panel>
          <SectionTitle>重置</SectionTitle>
          <Text style={styles.note}>清除当前本地计划，用于重新体验创建流程。</Text>
          <ActionButton label="清除本地计划" onPress={clearProgram} tone="ghost" />
        </Panel>
      ) : null}
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  note: {
    color: labColors.soft,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
});
