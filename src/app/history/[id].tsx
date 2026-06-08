import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState, WorkoutHistoryExercise } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workoutHistory } = useAppState();
  const record = workoutHistory.find((item) => item.id === id);

  if (!record) {
    return (
      <LabScreen>
        <TopBar label="训练记录" title="未找到记录" action={<ActionButton label="返回" onPress={() => router.back()} tone="ghost" />} />
        <Panel>
          <Text style={styles.note}>这条训练记录不存在，可能已经被清空。</Text>
        </Panel>
      </LabScreen>
    );
  }

  return (
    <LabScreen>
      <TopBar label="训练记录" title={record.dayName} action={<ActionButton label="返回" onPress={() => router.back()} tone="ghost" />} />

      <Panel accent>
        <SectionTitle>{record.date}</SectionTitle>
        <DataRow label="状态" value="已完成" valueStyle={styles.doneValue} />
        <DataRow label="动作数量" value={`${record.completedExercises} 个`} />
        <DataRow label="总容量" value={`${record.totalVolume} kg`} />
      </Panel>

      {record.exercises?.length ? (
        record.exercises.map((exercise, index) => <HistoryExerciseCard key={`${exercise.exerciseName}-${index}`} exercise={exercise} />)
      ) : (
        <Panel>
          <SectionTitle>训练内容</SectionTitle>
          <Text style={styles.note}>这条记录是在保存组明细前生成的，所以只能看到总容量和动作数量。</Text>
        </Panel>
      )}
    </LabScreen>
  );
}

function HistoryExerciseCard({ exercise }: { exercise: WorkoutHistoryExercise }) {
  const volume = exercise.sets.reduce((sum, set) => sum + set.weight * set.reps, 0);

  return (
    <Panel style={styles.exercisePanel}>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseTitleBlock}>
          <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
          <Text style={styles.exerciseMeta}>{exercise.sets.length} 组完成</Text>
        </View>
        <Badge tone="blue">{Math.round(volume)}kg</Badge>
      </View>

      <View style={styles.setHeader}>
        <Text style={[styles.setHeaderText, styles.setIndexColumn]}>组</Text>
        <Text style={styles.setHeaderText}>重量</Text>
        <Text style={styles.setHeaderText}>次数</Text>
        <Text style={styles.setHeaderText}>强度</Text>
      </View>
      {exercise.sets.map((set) => (
        <View key={set.setIndex} style={styles.setRow}>
          <Text style={[styles.setIndex, styles.setIndexColumn]}>{set.setIndex}</Text>
          <ReadOnlyCell value={`${set.weight}`} />
          <ReadOnlyCell value={`${set.reps}`} />
          <ReadOnlyCell value={`${set.rpe}`} />
        </View>
      ))}
    </Panel>
  );
}

function ReadOnlyCell({ value }: { value: string }) {
  return (
    <View style={styles.readOnlyCell}>
      <Text style={styles.readOnlyText}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  doneValue: {
    color: labColors.green,
  },
  note: {
    color: labColors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  exercisePanel: {
    gap: labSpacing.md,
    overflow: 'hidden',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: labSpacing.md,
    alignItems: 'flex-start',
    width: '100%',
  },
  exerciseTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  exerciseName: {
    color: labColors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  exerciseMeta: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  setHeaderText: {
    flex: 1,
    minWidth: 0,
    color: labColors.muted,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  setIndex: {
    color: labColors.green,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  setIndexColumn: {
    width: 34,
    flexGrow: 0,
    flexShrink: 0,
  },
  readOnlyCell: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  readOnlyText: {
    color: labColors.text,
    fontSize: 17,
    fontWeight: '900',
  },
});
