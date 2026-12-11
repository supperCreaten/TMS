import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckboxRow } from '../../components/CheckboxRow/CheckboxRow';
import { FormField } from '../../components/FormField/FormField';
import { PrimaryButton } from '../../components/PrimaryButton/PrimaryButton';
import { ApiError, AuthStackParamList } from '../../interface';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing, typography, s, ms } from '../../theme';
import { showError } from '../../utils/toast';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const login = useAuthStore((s) => s.login);
  const loggingIn = useAuthStore((s) => s.loggingIn);

  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(true);

  const onLogin = useCallback(async () => {
    if (!agreed) {
      showError('请先阅读并同意《隐私政策》');
      return;
    }
    const value = account.trim();
    if (!value) {
      showError('请输入登录账号');
      return;
    }
    if (!password) {
      showError('请输入登录密码');
      return;
    }
    try {
      await login(value, password);
    } catch (error) {
      if (error instanceof ApiError && error.code === 500) {
        return;
      }
      const message = error instanceof ApiError ? error.message : '请稍后重试';
      showError(message);
    }
  }, [account, agreed, login, password]);

  return (
    <LinearGradient
      colors={[colors.backgroundGradientTop, colors.backgroundGradientBottom]}
      style={styles.root}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Text style={styles.title}>登录</Text>
          <Text style={styles.subtitle}>请输入账号及密码登录</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.form,
            { paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
        >
          <FormField
            label="登录账号"
            required
            icon="person-outline"
            placeholder="请输入手机号 / 账号"
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FormField
            label="登录密码"
            required
            icon="lock-closed-outline"
            placeholder="请输入登录密码"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            secureToggle
            autoComplete="password"
            textContentType="password"
          />

          <View style={styles.links}>
            <Pressable hitSlop={8} onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkPrimary}>注册账号</Text>
            </Pressable>
            <Pressable hitSlop={8}>
              <Text style={styles.linkMuted}>忘记密码</Text>
            </Pressable>
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              title="登录"
              onPress={() => {
                void onLogin();
              }}
              loading={loggingIn}
            />
            <CheckboxRow checked={agreed} onToggle={() => setAgreed((v) => !v)}>
              我已阅读并同意
              <Text style={styles.policy}>《隐私政策》</Text>
            </CheckboxRow>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>第三方登录</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.socialRow}>
            <Pressable style={styles.socialBtn} accessibilityLabel="微信登录">
              <Ionicons name="logo-wechat" size={s(24)} color={colors.primary} />
            </Pressable>
            <Pressable style={styles.socialBtn} accessibilityLabel="Apple 登录">
              <Ionicons name="logo-apple" size={s(24)} color={colors.primary} />
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ height: '100%', maxWidth: '100%' } as object) : null),
  },
  flex: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    minWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexShrink: 0,
    width: '100%',
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: ms(26),
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  scroll: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    minWidth: 0,
  },
  form: {
    width: '100%',
    maxWidth: '100%',
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  links: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkPrimary: {
    fontSize: ms(13),
    color: colors.link,
  },
  linkMuted: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  actions: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  policy: {
    color: colors.link,
  },
  dividerRow: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  socialBtn: {
    width: s(48),
    height: s(48),
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
