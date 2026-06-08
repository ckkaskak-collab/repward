import { Text } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { labColors } from '@/theme/lab';

export default function EducationScreen() {
  return (
    <LabScreen showBottomNav={false}>
      <TopBar title="训练概念说明" action={<ActionButton label="返回" href="/" tone="ghost" />} />
      <Panel accent>
        <SectionTitle>核心概念</SectionTitle>
        <DataRow label="RPE" value="主观用力程度，10 代表极限" />
        <DataRow label="减载" value="降低重量或组数，让疲劳恢复" />
        <DataRow label="双进阶" value="先把次数练满，再考虑加重量" />
        <Text style={{ color: labColors.soft, fontSize: 13, lineHeight: 20, fontWeight: '700' }}>
          v0 只用本地规则生成建议，不接 AI，也不替你自动决定训练内容。
        </Text>
      </Panel>
      <Panel>
        <SectionTitle>什么时候调整</SectionTitle>
        <DataRow label="加次数" value="未到次数上限，且 RPE 合理" />
        <DataRow label="加重量" value="所有工作组达到上限，RPE 合理，疲劳不高" />
        <DataRow label="维持" value="单次状态差、RPE 偏高或趋势不稳" />
        <DataRow label="降负荷" value="连续下降，或明显低于下限且 RPE 过高" />
      </Panel>
    </LabScreen>
  );
}
