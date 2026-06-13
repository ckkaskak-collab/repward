import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { labColors, labSpacing } from '@/theme/lab';

const productTerms = [
  {
    label: '训练分化',
    value: '你自己定义 A/B/C/D 分别练什么，系统只负责按顺序安排。',
  },
  {
    label: '滚动节奏',
    value: '按练 2 休 1 或练 3 休 1 往前推进，不把训练绑死在周一到周日。',
  },
  {
    label: '今日训练',
    value: '根据当前计划、节奏和进度，告诉你今天是训练、休息还是减载。',
  },
  {
    label: '训练处方',
    value: '每个动作的目标组数、次数范围、建议重量、目标 RPE 和休息时间。',
  },
  {
    label: '进阶建议',
    value: '训练结束后，系统按本次记录判断下次加次数、加重量、维持或降负荷。',
  },
];

const coreTerms = [
  {
    label: 'RPE',
    value: '主观用力程度，10 代表极限，8 大约是还能多做 2 次。',
  },
  {
    label: '双进阶',
    value: '同一个重量下先把次数练到上限，再考虑小幅加重量。',
  },
  {
    label: '减载',
    value: '一段训练后主动降低重量或组数，让累积疲劳恢复。',
  },
  {
    label: '降负荷',
    value: '某个动作下次先降一个重量档位，不是整套计划退回。',
  },
];

export default function EducationScreen() {
  return (
    <LabScreen showBottomNav={false}>
      <TopBar title="训练概念说明" action={<ActionButton label="返回" href="/" tone="ghost" />} />
      <Panel accent>
        <SectionTitle>这个 App 在做什么</SectionTitle>
        <Text style={styles.intro}>
          你决定训练分化和动作内容，系统根据记录帮你滚动安排今天练什么，并在训练后给出下一次怎么进阶的建议。
        </Text>
        <Text style={styles.note}>
          v0 只用本地规则生成建议，不接 AI，也不替你自动决定训练内容。
        </Text>
      </Panel>
      <Panel>
        <SectionTitle>产品里的词</SectionTitle>
        {productTerms.map((term) => (
          <TermRow key={term.label} label={term.label} value={term.value} />
        ))}
      </Panel>
      <Panel>
        <SectionTitle>核心概念</SectionTitle>
        {coreTerms.map((term) => (
          <TermRow key={term.label} label={term.label} value={term.value} />
        ))}
      </Panel>
      <Panel>
        <SectionTitle>什么时候调整</SectionTitle>
        <DataRow label="加次数" value="未到次数上限，且 RPE 合理" />
        <DataRow label="加重量" value="所有工作组达到上限，RPE 合理，疲劳不高" />
        <DataRow label="维持" value="单次状态差、RPE 偏高或趋势不稳" />
        <DataRow label="降负荷" value="次数明显低于下限且 RPE 过高，或连续几次表现下降" />
      </Panel>
    </LabScreen>
  );
}

function TermRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.termRow}>
      <Text style={styles.termLabel}>{label}</Text>
      <Text style={styles.termValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    color: labColors.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '900',
  },
  note: {
    color: labColors.soft,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  termRow: {
    gap: 6,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(29, 37, 32, 0.08)',
  },
  termLabel: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '900',
  },
  termValue: {
    color: labColors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});
