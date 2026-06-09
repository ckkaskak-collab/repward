import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState, WorkoutHistoryRecord } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function HistoryScreen() {
  const { activeProgram, workoutHistory, deleteWorkoutHistory, getTodayDate } = useAppState();
  const today = getTodayDate();
  const calendarWeeks = buildMonthCalendar(today);
  const trainedDateKeys = new Set(workoutHistory.map((record) => getHistoryDateKey(record, today.getFullYear())).filter(Boolean));
  const todayKey = getDateKey(today);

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
  const programStartedKey = getProgramStartedKey(activeProgram.startedDateKey, workoutHistory, todayKey, today.getFullYear());

  return (
    <LabScreen>
      <TopBar label="训练记录" title="训练日历" action={<ActionButton label="首页" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>{today.getFullYear()} 年 {today.getMonth() + 1} 月</SectionTitle>
        <View style={styles.weekRow}>
          {['日', '一', '二', '三', '四', '五', '六'].map((weekday) => (
            <Text key={weekday} style={styles.weekText}>{weekday}</Text>
          ))}
        </View>
        <View style={styles.calendarGrid}>
          {calendarWeeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={styles.calendarWeek}>
              {week.map((item, dayIndex) => {
                if (!item) {
                  return <View key={`empty-${weekIndex}-${dayIndex}`} style={styles.dayCellPlaceholder} />;
                }

                const key = getDateKey(item);
                const trained = trainedDateKeys.has(key);
                const beforeStart = key < programStartedKey;
                const past = key < todayKey;
                const status = beforeStart ? '无' : trained ? '练' : past ? '休' : key === todayKey ? '今' : '';
                const toneStyle = trained
                  ? styles.dayCellTrain
                  : beforeStart
                    ? styles.dayCellNone
                    : past
                      ? styles.dayCellRest
                      : key === todayKey
                        ? styles.dayCellToday
                        : null;
                const firstRecord = workoutHistory.find((record) => getHistoryDateKey(record, today.getFullYear()) === key);

                return (
                  <Pressable
                    key={key}
                    disabled={!firstRecord}
                    onPress={() => firstRecord && router.push(`/history/${firstRecord.id}`)}
                    style={[styles.dayCell, toneStyle]}
                  >
                    <Text style={[styles.dayNumber, beforeStart && styles.dayNumberMuted]}>{item.getDate()}</Text>
                    {status ? <Text style={[styles.dayStatus, trained && styles.dayStatusTrain]}>{status}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </Panel>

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

function buildMonthCalendar(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: firstDay.getDay() }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getHistoryDateKey(record: WorkoutHistoryRecord, fallbackYear: number) {
  if (record.dateKey) {
    return record.dateKey;
  }

  const parts = record.date.match(/\d+/g);
  if (!parts || parts.length < 2) {
    return null;
  }

  return `${fallbackYear}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
}

function getProgramStartedKey(startedDateKey: string | undefined, workoutHistory: WorkoutHistoryRecord[], todayKey: string, fallbackYear: number) {
  if (startedDateKey) {
    return startedDateKey;
  }

  const historyKeys = workoutHistory
    .map((record) => getHistoryDateKey(record, fallbackYear))
    .filter((key): key is string => Boolean(key))
    .sort();

  return historyKeys[0] ?? todayKey;
}

const styles = StyleSheet.create({
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  weekText: {
    flex: 1,
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  calendarGrid: {
    gap: 6,
  },
  calendarWeek: {
    flexDirection: 'row',
    gap: 6,
  },
  dayCellPlaceholder: {
    flex: 1,
    minHeight: 54,
  },
  dayCell: {
    flex: 1,
    minHeight: 54,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
  },
  dayCellTrain: {
    borderColor: 'rgba(167, 209, 41, 0.55)',
    backgroundColor: 'rgba(167, 209, 41, 0.16)',
  },
  dayCellRest: {
    backgroundColor: labColors.surfaceElevated,
  },
  dayCellNone: {
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderColor: labColors.rail,
  },
  dayCellToday: {
    borderColor: 'rgba(35, 124, 145, 0.32)',
    backgroundColor: 'rgba(35, 124, 145, 0.08)',
  },
  dayNumber: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  dayStatus: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  dayStatusTrain: {
    color: labColors.greenDeep,
  },
  dayNumberMuted: {
    color: labColors.muted,
  },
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
    borderColor: 'rgba(201, 77, 67, 0.32)',
    backgroundColor: 'rgba(201, 77, 67, 0.08)',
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
