import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';

export default function HistoryScreen() {
  const { activeProgram } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="训练记录" title="历史记录" />
        <Panel accent>
          <SectionTitle>暂无训练历史</SectionTitle>
          <Text style={styles.note}>创建计划并完成训练后，这里才会出现你的真实记录。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
        </Panel>
      </LabScreen>
    );
  }

  const records = [
    {
      id: 'empty',
      date: '等待首次训练',
      dayName: activeProgram.trainingDays[0]?.name ?? '今日训练',
      volume: 0,
      signal: '未开始',
      note: '完成一次今日训练后，训练总结会成为下一条历史记录的来源。',
    },
  ];

  return (
    <LabScreen>
      <TopBar label="训练记录" title="最近训练" action={<ActionButton label="首页" href="/" tone="ghost" />} />

      <Panel>
        <SectionTitle>本地训练记录</SectionTitle>
        {records.map((item) => (
          <View key={item.id} style={styles.historyItem}>
            <View style={styles.historyHeader}>
              <Text style={styles.date}>{item.date}</Text>
              <Badge tone="neutral">{item.signal}</Badge>
            </View>
            <DataRow label={item.dayName} value={item.volume > 0 ? `${item.volume} kg` : '暂无容量'} />
            <Text style={styles.note}>{item.note}</Text>
          </View>
        ))}
      </Panel>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  historyItem: {
    gap: labSpacing.sm,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: labColors.rail,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: labSpacing.md,
  },
  date: {
    color: labColors.green,
    fontSize: 13,
    fontWeight: '900',
  },
  note: {
    color: labColors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
});
