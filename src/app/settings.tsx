import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, Platform, Pressable, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function SettingsScreen() {
  const {
    activeProgram,
    advancePlan,
    resetProgramProgress,
    clearProgram,
    deleteActivePlanOnly,
    authEmail,
    isBackendConfigured,
    cloudSyncStatus,
    cloudSyncMessage,
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    signOutFromBackend,
  } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  function handleAdvance() {
    advancePlan();
    if (Platform.OS === 'web') {
      alert('已模拟进入计划中的新一天，当天的训练完成锁已被解除。');
    } else {
      Alert.alert('推进成功', '已模拟进入计划中的新一天，当天的训练完成锁已被解除。');
    }
  }

  function handleResetProgress() {
    const doReset = () => {
      resetProgramProgress();
      if (Platform.OS === 'web') {
        alert('计划进度已重置，所有历史日历已清空，计划模板已保留。');
      } else {
        Alert.alert('重置成功', '计划进度已重置，所有历史日历已清空，计划模板已保留。');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        '确认重置计划进度？\n这会清空您的历史训练日历，并将计划重置回第一天。您的动作和计划模板将被保留，无需重新创建。'
      );
      if (confirmed) {
        doReset();
      }
    } else {
      Alert.alert(
        '确认重置计划进度',
        '这会清空您的历史训练日历，并将计划重置回第一天。您的动作和计划模板将被保留，无需重新创建。',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '确认重置',
            style: 'destructive',
            onPress: doReset,
          },
        ]
      );
    }
  }

  function handleChangeSplit() {
    const doChange = () => {
      deleteActivePlanOnly();
      if (Platform.OS === 'web') {
        alert('当前计划已注销（已保留您过往的所有训练记录和历史日历），您现在可以重新创建计划并选择新的分化。');
      } else {
        Alert.alert('注销成功', '当前计划已注销（已保留您过往的所有训练记录和历史日历），您现在可以重新创建计划并选择新的分化。');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        '确认更换训练分化？\n\n这会注销当前的计划和动作模板，并重新进入创建计划流程（可重新选择 3/4/5 分化并配置新动作）。\n\n您的过往训练记录和日历将被【完整保留】，不会被删除。'
      );
      if (confirmed) {
        doChange();
      }
    } else {
      Alert.alert(
        '确认更换训练分化',
        '这会注销当前的计划和动作模板，并重新进入创建计划流程（可重新选择 3/4/5 分化并配置新动作）。\n\n您的过往训练记录和日历将被【完整保留】，不会被删除。',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '确认更换',
            onPress: doChange,
          },
        ]
      );
    }
  }

  function handleClearAllData() {
    const doDelete = () => {
      clearProgram();
      router.replace('/');
      if (Platform.OS === 'web') {
        alert('所有数据（包含计划模板和历史记录）已被彻底清空，App 已恢复至初始状态。');
      } else {
        Alert.alert('重置成功', '所有数据（包含计划模板和历史记录）已被彻底清空，App 已恢复至初始状态。');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        '确认彻底重置所有数据？\n\n警告：这会彻底删除您当前的周期计划、自定义动作模板以及所有历史训练日历与记录。此操作不可逆，将清空您所有的训练历史。'
      );
      if (confirmed) {
        doDelete();
      }
    } else {
      Alert.alert(
        '确认彻底重置所有数据',
        '警告：这会彻底删除您当前的周期计划、自定义动作模板以及所有历史训练日历与记录。此操作不可逆，将清空您所有的训练历史。',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '确认彻底重置',
            style: 'destructive',
            onPress: doDelete,
          },
        ]
      );
    }
  }

  async function runAuthAction(action: 'sign-in' | 'sign-up' | 'resend-confirmation' | 'sign-out') {
    if (authBusy) return;

    setAuthBusy(true);
    const result =
      action === 'sign-in'
        ? await signInWithEmail(email.trim(), password)
        : action === 'sign-up'
          ? await signUpWithEmail(email.trim(), password)
          : action === 'resend-confirmation'
            ? await resendConfirmationEmail(email.trim())
          : await signOutFromBackend();
    setAuthBusy(false);

    if (!result.ok) {
      if (Platform.OS === 'web') {
        alert(result.message);
      } else {
        Alert.alert('操作失败', result.message);
      }
    }
  }

  return (
    <LabScreen>
      <TopBar label="偏好设置" title="设置" />

      <Panel accent>
        <SectionTitle>云端同步</SectionTitle>
        <DataRow label="后端" value={isBackendConfigured ? 'Supabase 已配置' : '未配置'} />
        <DataRow label="账号" value={authEmail ?? '未登录'} />
        <DataRow label="同步" value={getSyncStatusLabel(cloudSyncStatus)} />
        <Text style={styles.note}>{cloudSyncMessage}</Text>

        {authEmail ? (
          <ActionButton label={authBusy ? '处理中...' : '退出登录'} onPress={() => runAuthAction('sign-out')} tone="ghost" />
        ) : (
          <View style={styles.authForm}>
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
            <View style={styles.authButtons}>
              <View style={styles.authButton}>
                <ActionButton label={authBusy ? '处理中...' : '登录'} onPress={() => runAuthAction('sign-in')} />
              </View>
              <View style={styles.authButton}>
                <ActionButton label="注册" onPress={() => runAuthAction('sign-up')} tone="ghost" />
              </View>
            </View>
            <ActionButton label="重发确认邮件" onPress={() => runAuthAction('resend-confirmation')} tone="ghost" />
          </View>
        )}
      </Panel>

      <Panel accent>
        <SectionTitle>本地原型状态</SectionTitle>
        <DataRow label="后端" value={isBackendConfigured ? 'Supabase' : '未接入'} />
        <DataRow label="AI" value="未接入" />
        <DataRow label="当前计划" value={activeProgram ? activeProgram.plan.name : '未创建'} />
        <Text style={styles.note}>当前版本只做本地原型存储；数据会可靠保存在设备本地存储中（AsyncStorage），重新启动后不会丢失。</Text>
      </Panel>

      {activeProgram ? (
        <>
          <Panel>
            <SectionTitle>数据管理</SectionTitle>
            
            <Text style={styles.note}>
              1. **重置当前计划（清空历史）**：
              清空历史训练记录，并将计划重置回第 1 循环第 1 天。这会【保留】您现有的动作模板和分化结构，无需重新创建。
            </Text>
            <ActionButton label="重置当前计划并清空历史" onPress={handleResetProgress} tone="ghost" />

            <View style={styles.divider} />

            <Text style={styles.note}>
              2. **更换训练分化（保留历史）**：
              注销当前计划模板并返回创建计划流程（可重新选择 3/4/5 分化并配置新动作）。这会【保留】您过往所有的训练记录与日历。
            </Text>
            <ActionButton label="更换训练分化 (保留历史)" onPress={handleChangeSplit} tone="blue" />

            <View style={styles.divider} />

            <Text style={styles.note}>
              3. **彻底重置所有数据**：
              删除当前周期计划、动作模板，并彻底清空所有的训练历史记录与日历，恢复至 App 初始状态。
            </Text>
            <Pressable
              onPress={handleClearAllData}
              style={({ pressed }) => [
                styles.buttonDestructive,
                { transform: [{ scale: pressed ? 0.98 : 1 }] },
              ]}
            >
              <Text style={styles.buttonDestructiveText}>彻底重置所有数据并删除计划</Text>
            </Pressable>
          </Panel>

          <Panel>
            <SectionTitle>调试工具</SectionTitle>
            <Text style={styles.note}>模拟时间流逝并进入下一天。这会清除当天的“已完成”状态，并将周期计划向前推一天，以便直接开始下一练或休息日。</Text>
            <ActionButton label="模拟推进到下一天" onPress={handleAdvance} tone="ghost" />
          </Panel>
        </>
      ) : null}
    </LabScreen>
  );
}

function getSyncStatusLabel(status: string) {
  if (status === 'disabled') return '未配置';
  if (status === 'signed_out') return '待登录';
  if (status === 'ready') return '已就绪';
  if (status === 'syncing') return '同步中';
  if (status === 'synced') return '已同步';
  return '异常';
}

const styles = StyleSheet.create({
  authForm: {
    gap: labSpacing.sm,
  },
  authButtons: {
    flexDirection: 'row',
    gap: labSpacing.sm,
  },
  authButton: {
    flex: 1,
  },
  input: {
    minHeight: 46,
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
  buttonDestructive: {
    minHeight: 50,
    borderRadius: labRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: labSpacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(201, 77, 67, 0.35)',
    backgroundColor: 'rgba(201, 77, 67, 0.08)',
  },
  buttonDestructiveText: {
    color: labColors.red,
    fontSize: 15,
    fontWeight: '900',
  },
  divider: {
    height: 1,
    backgroundColor: labColors.border,
    marginVertical: 6,
    opacity: 0.5,
  },
});
