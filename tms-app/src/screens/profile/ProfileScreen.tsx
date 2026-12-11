import { Ionicons } from '@expo/vector-icons';
import { useCallback } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../components/PrimaryButton/PrimaryButton';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing, typography, s, ms } from '../../theme';
import { showSuccess } from '../../utils/toast';

const MENUS = [
  { key: 'vehicle', label: '我的车辆', icon: 'car-outline' as const },
  { key: 'cert', label: '资质认证', icon: 'shield-checkmark-outline' as const },
  { key: 'wallet', label: '收款账户', icon: 'card-outline' as const },
  { key: 'setting', label: '设置', icon: 'settings-outline' as const },
] as const;

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const onLogout = useCallback(() => {
    const doLogout = () => {
      void (async () => {
        await logout();
        showSuccess('已退出登录');
      })();
    };

    // RN Web 的 Alert.alert 常无弹窗，确认回调不执行导致 /logout 发不出去
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('确认退出当前账号？')) {
        doLogout();
      }
      return;
    }

    Alert.alert('退出登录', '确认退出当前账号？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: doLogout,
      },
    ]);
  }, [logout]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={s(32)} color={colors.primary} />
        </View>
        <View style={styles.userMeta}>
          <Text style={styles.name}>{user?.name ?? '未登录用户'}</Text>
          <Text style={styles.phone}>{user?.account || user?.phone || '--'}</Text>
        </View>
      </View>

      <View style={styles.menuCard}>
        {MENUS.map((item, index) => (
          <Pressable
            key={item.key}
            style={[styles.menuItem, index < MENUS.length - 1 && styles.menuBorder]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name={item.icon} size={s(20)} color={colors.textSecondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={s(18)} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>

      <PrimaryButton title="退出登录" onPress={onLogout} style={styles.logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  avatar: {
    width: s(64),
    height: s(64),
    borderRadius: s(32),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMeta: {
    flex: 1,
  },
  name: {
    ...typography.title,
    fontSize: ms(20),
  },
  phone: {
    marginTop: s(4),
    color: colors.textSecondary,
    fontSize: ms(14),
  },
  menuCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  menuItem: {
    height: s(54),
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuLabel: {
    fontSize: ms(15),
    color: colors.text,
  },
  logout: {
    marginTop: spacing.xxxl,
  },
});
