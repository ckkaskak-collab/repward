import { PropsWithChildren, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export function AuthGate({ children }: PropsWithChildren) {
  const {
    authReady,
    authUser,
    cloudSyncMessage,
    cloudSyncStatus,
    isBackendConfigured,
    syncConflict,
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    useCloudSnapshot,
    useLocalSnapshot,
  } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function runAuthAction(action: 'sign-in' | 'sign-up' | 'resend-confirmation') {
    if (busy) return;

    setBusy(true);
    const result =
      action === 'sign-in'
        ? await signInWithEmail(email.trim(), password)
        : action === 'sign-up'
          ? await signUpWithEmail(email.trim(), password)
          : await resendConfirmationEmail(email.trim());
    setBusy(false);
    setMessage(result.message);

    if (!result.ok) {
      if (Platform.OS === 'web') {
        alert(result.message);
      } else {
        Alert.alert('操作失败', result.message);
      }
    }
  }

  if (!authReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={labColors.green} />
      </View>
    );
  }

  if (authUser) {
    if (syncConflict) {
      return (
        <LabScreen showBottomNav={false}>
          <TopBar title="同步冲突" />

          <Panel accent>
            <SectionTitle>请选择保留哪一份数据</SectionTitle>
            <Text style={styles.copy}>手机和电脑都修改过数据。系统不会自动覆盖，请确认哪一份作为新的云端版本。</Text>
          </Panel>

          <Panel>
            <SectionTitle>这台设备</SectionTitle>
            <DataRow label="计划" value={syncConflict.local.planName} />
            <DataRow label="历史记录" value={`${syncConflict.local.historyCount} 条`} />
            <DataRow label="本机修改" value={formatSyncTime(syncConflict.local.updatedAt)} />
            <ActionButton
              label={busy ? '处理中...' : '使用这台设备的数据'}
              onPress={() => runConflictAction(useLocalSnapshot)}
            />
          </Panel>

          <Panel>
            <SectionTitle>云端数据</SectionTitle>
            <DataRow label="计划" value={syncConflict.cloud.planName} />
            <DataRow label="历史记录" value={`${syncConflict.cloud.historyCount} 条`} />
            <DataRow label="云端更新" value={formatSyncTime(syncConflict.cloud.updatedAt)} />
            <ActionButton
              label={busy ? '处理中...' : '使用云端数据'}
              onPress={() => runConflictAction(useCloudSnapshot)}
              tone="blue"
            />
          </Panel>
        </LabScreen>
      );
    }
    return <>{children}</>;
  }

  async function runConflictAction(action: () => Promise<{ ok: boolean; message: string }>) {
    if (busy) return;
    setBusy(true);
    const result = await action();
    setBusy(false);
    setMessage(result.message);
    if (!result.ok) {
      if (Platform.OS === 'web') {
        alert(result.message);
      } else {
        Alert.alert('同步失败', result.message);
      }
    }
  }

  return (
    <LabScreen showBottomNav={false}>
      <TopBar title="登录" />

      <Panel accent style={styles.hero}>
        <Text style={styles.kicker}>TRAINING LAB</Text>
        <Text style={styles.title}>进入周期控制台</Text>
        <Text style={styles.copy}>登录后继续创建计划、记录训练和同步你的周期数据。</Text>
      </Panel>

      <Panel>
        <SectionTitle>账号</SectionTitle>
        <DataRow label="后端" value={isBackendConfigured ? 'Supabase 已配置' : '未配置'} />
        <DataRow label="状态" value={getSyncStatusLabel(cloudSyncStatus)} />
        <Text style={styles.note}>{message || cloudSyncMessage}</Text>

        <View style={styles.form}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="邮箱"
            placeholderTextColor={labColors.muted}
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
            placeholder="密码"
            placeholderTextColor={labColors.muted}
            style={styles.input}
          />
          <ActionButton label={busy ? '处理中...' : '登录'} onPress={() => runAuthAction('sign-in')} />
          <View style={styles.secondaryActions}>
            <View style={styles.secondaryButton}>
              <ActionButton label="注册" onPress={() => runAuthAction('sign-up')} tone="ghost" />
            </View>
            <View style={styles.secondaryButton}>
              <ActionButton label="重发确认邮件" onPress={() => runAuthAction('resend-confirmation')} tone="ghost" />
            </View>
          </View>
        </View>
      </Panel>
    </LabScreen>
  );
}

function getSyncStatusLabel(status: string) {
  if (status === 'disabled') return '未配置';
  if (status === 'signed_out') return '待登录';
  if (status === 'ready') return '已就绪';
  if (status === 'dirty') return '待同步';
  if (status === 'syncing') return '同步中';
  if (status === 'synced') return '已同步';
  if (status === 'conflict') return '需要选择';
  return '异常';
}

function formatSyncTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN');
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: labColors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hero: {
    minHeight: 190,
    justifyContent: 'center',
    gap: 12,
  },
  kicker: {
    color: '#1B2E5B',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: '#1B2E5B',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  copy: {
    color: '#47546D',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  form: {
    gap: labSpacing.sm,
  },
  input: {
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    color: labColors.text,
    paddingHorizontal: labSpacing.md,
    fontSize: 14,
    fontWeight: '800',
  },
  note: {
    color: labColors.soft,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: labSpacing.sm,
  },
  secondaryButton: {
    flex: 1,
  },
});
