import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getSuggestionLabel } from '@/domain/progression';
import { useAppState, WorkoutHistoryExercise } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';
import { SuggestionType } from '@/types/training';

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

  const isRecovery = record.isRecoveryLog;

  const getSleepLabel = (val?: string) => {
    if (val === 'poor') return '差 (睡眠质量差)';
    if (val === 'average') return '一般';
    return '好 (恢复良好)';
  };
  const getSorenessLabel = (val?: string) => {
    if (val === 'none') return '无酸痛';
    if (val === 'mild') return '轻微酸痛';
    return '酸痛明显';
  };
  const getFatigueLabel = (val?: string) => {
    if (val === 'low') return '低疲劳 (精力充沛)';
    if (val === 'medium') return '中等疲劳';
    return '疲劳偏高 (建议多休息)';
  };

  return (
    <LabScreen>
      <TopBar label="历史详情" title={isRecovery ? "恢复记录" : record.dayName} action={<ActionButton label="返回" onPress={() => router.back()} tone="ghost" />} />

      <Panel accent>
        <SectionTitle>{record.date}</SectionTitle>
        <DataRow label="记录类型" value={isRecovery ? "休息日恢复记录" : "训练日记录"} />
        <DataRow label="状态" value={isRecovery ? "已记录" : "已完成"} valueStyle={styles.doneValue} />
        {!isRecovery ? (
          <>
            <DataRow label="动作数量" value={`${record.completedExercises} 个`} />
            <DataRow label="总容量" value={`${record.totalVolume} kg`} />
          </>
        ) : null}
      </Panel>

      {isRecovery ? (
        <Panel>
          <SectionTitle>身体状态明细</SectionTitle>
          <DataRow label="睡眠质量" value={getSleepLabel(record.sleepQuality)} />
          <DataRow label="肌肉酸痛" value={getSorenessLabel(record.sorenessLevel)} />
          <DataRow label="中枢疲劳" value={getFatigueLabel(record.fatigueLevel)} />
        </Panel>
      ) : null}

      {!isRecovery && record.summary?.fatigueWarning ? (
        <Panel>
          <SectionTitle>疲劳提示</SectionTitle>
          <Text style={styles.warningText}>{record.summary.fatigueWarning}</Text>
        </Panel>
      ) : null}

      {!isRecovery && (record.exercises?.length ? (
        record.exercises.map((exercise, index) => {
          const suggestion = record.summary?.suggestions?.find(
            (s) => s.exerciseTemplateId === exercise.exerciseId
          );
          return (
            <HistoryExerciseCard
              key={`${exercise.exerciseName}-${index}`}
              exercise={exercise}
              suggestion={suggestion}
            />
          );
        })
      ) : (
        <Panel>
          <SectionTitle>训练内容</SectionTitle>
          <Text style={styles.note}>这条记录是在保存组明细前生成的，所以只能看到总容量和动作数量。</Text>
        </Panel>
      ))}
    </LabScreen>
  );
}

function HistoryExerciseCard({
  exercise,
  suggestion,
}: {
  exercise: WorkoutHistoryExercise;
  suggestion?: {
    suggestionType: SuggestionType;
    nextWeight: number;
    nextRepTarget: string;
    reason: string;
  };
}) {
  const volume = exercise.sets.reduce((sum, set) => sum + set.weight * set.reps, 0);

  return (
    <Panel style={styles.exercisePanel}>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseTitleBlock}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
            {exercise.pain ? <Badge tone="red">⚠️ 疼痛标记</Badge> : null}
          </View>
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

      {suggestion ? (
        <View style={[styles.suggestionBox, getCardStyle(suggestion.suggestionType)]}>
          <View style={styles.suggestionHeader}>
            <Text style={styles.suggestionTitle}>下次建议</Text>
            <Badge tone={getTone(suggestion.suggestionType)}>{getSuggestionLabel(suggestion.suggestionType)}</Badge>
          </View>
          <DataRow label="下次负荷" value={`${suggestion.nextWeight} kg`} />
          <DataRow label="次数目标" value={suggestion.nextRepTarget} />
          <Text style={styles.reasonText}>{suggestion.reason}</Text>
        </View>
      ) : null}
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
  suggestionBox: {
    marginTop: 8,
    gap: 6,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  suggestionTitle: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  reasonText: {
    color: labColors.soft,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  warningText: {
    color: labColors.amber,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  cardNeutral: {
    borderColor: labColors.border,
    backgroundColor: labColors.surface,
  },
  cardGreen: {
    borderColor: 'rgba(167, 209, 41, 0.4)',
    backgroundColor: 'rgba(167, 209, 41, 0.05)',
  },
  cardBlue: {
    borderColor: 'rgba(35, 124, 145, 0.2)',
    backgroundColor: 'rgba(35, 124, 145, 0.04)',
  },
  cardAmber: {
    borderColor: 'rgba(185, 109, 28, 0.2)',
    backgroundColor: 'rgba(185, 109, 28, 0.04)',
  },
  cardRed: {
    borderColor: 'rgba(201, 77, 67, 0.2)',
    backgroundColor: 'rgba(201, 77, 67, 0.04)',
  },
});

function getTone(type: SuggestionType) {
  if (type === 'add_weight') return 'green';
  if (type === 'add_reps') return 'blue';
  if (type === 'reduce_load' || type === 'review_pain') return 'red';
  if (type === 'deload') return 'amber';
  return 'amber';
}

function getCardStyle(type: SuggestionType) {
  if (type === 'add_weight') return styles.cardGreen;
  if (type === 'add_reps') return styles.cardBlue;
  if (type === 'reduce_load' || type === 'review_pain') return styles.cardRed;
  if (type === 'deload') return styles.cardAmber;
  return styles.cardNeutral;
}
