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
        <DataRow label="进阶" value="根据表现决定加重量、加次数或维持" />
        <Text style={{ color: labColors.soft, fontSize: 13, lineHeight: 20, fontWeight: '700' }}>
          v0 只用本地规则生成建议，不接 AI，也不替你自动决定训练内容。
        </Text>
      </Panel>
    </LabScreen>
  );
}
