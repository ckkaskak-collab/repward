import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';

export default function HistoryScreen() {
  const { activeProgram, workoutHistory, deleteWorkoutHistory } = useAppState();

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

  return (
    <LabScreen>
      <TopBar label="训练记录" title="最近训练" action={<ActionButton label="首页" href="/" tone="ghost" />} />

      <Panel>
        <SectionTitle>本地训练记录</SectionTitle>
        {workoutHistory.length === 0 ? (
          <Text style={styles.note}>还没有训练记录。完成一次训练后，这里会显示训练日、动作数量和总容量。</Text>
        ) : null}
        {workoutHistory.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => router.push(`/history/${item.id}`)}
            style={styles.historyItem}
          >
            <View style={styles.historyHeader}>
              <Text style={styles.date}>{item.date}</Text>
              <View style={styles.itemActions}>
                <Badge tone="green">已完成</Badge>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    deleteWorkoutHistory(item.id);
                  }}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteText}>删除</Text>
                </Pressable>
              </View>
            </View>
            <DataRow label={item.dayName} value={`${item.completedExercises} 个动作`} />
            <DataRow label="总容量" value={`${item.totalVolume} kg`} />
            <Text style={styles.linkHint}>查看训练内容</Text>
          </Pressable>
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
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteButton: {
    minHeight: 32,
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 95, 109, 0.45)',
    backgroundColor: 'rgba(255, 95, 109, 0.08)',
    paddingHorizontal: 10,
  },
  deleteText: {
    color: labColors.red,
    fontSize: 12,
    fontWeight: '900',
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
  linkHint: {
    color: labColors.blue,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
  },
});
