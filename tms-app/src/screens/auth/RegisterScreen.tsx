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
import { SegmentedSelect } from '../../components/SegmentedSelect/SegmentedSelect';
import { ApiError, AuthStackParamList, DriverRegisterType } from '../../interface';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing, typography, s, ms } from '../../theme';
import { showError, showSuccess } from '../../utils/toast';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const SEX_OPTIONS = [
  { label: '男', value: '男' },
  { label: '女', value: '女' },
] as const;

const DRIVER_TYPES: Array<{
  type: DriverRegisterType;
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    type: 'social',
    title: '社会司机',
    desc: '个人接单，注册后创建司机档案',
    icon: 'bicycle-outline',
  },
  {
    type: 'company',
    title: '公司司机',
    desc: '公司已建档，用手机号绑定开通账号',
    icon: 'business-outline',
  },
];

export function RegisterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const register = useAuthStore((s) => s.register);
  const registering = useAuthStore((s) => s.registering);

  const [driverType, setDriverType] = useState<DriverRegisterType | null>(null);
  const [account, setAccount] = useState('');
  const [phone, setPhone] = useState('');
  const [idCard, setIdCard] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [sex, setSex] = useState<'男' | '女'>('男');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(true);

  const onRegister = useCallback(async () => {
    if (!driverType) {
      showError('请选择注册身份');
      return;
    }
    if (!agreed) {
      showError('请先阅读并同意《隐私政策》');
      return;
    }
    const accountValue = account.trim();
    const phoneValue = phone.trim();
    const idCardValue = idCard.trim().toUpperCase();
    const companyNameValue = companyName.trim();
    const emailValue = email.trim();

    if (accountValue.length < 2 || accountValue.length > 20) {
      showError('登录账号长度需在 2-20 位');
      return;
    }
    if (!/^1\d{10}$/.test(phoneValue)) {
      showError('请输入正确的手机号码');
      return;
    }
    if (!/(^\d{15}$)|(^\d{17}[\dX]$)/.test(idCardValue)) {
      showError('请输入正确的身份证号');
      return;
    }
    if (driverType === 'company' && !companyNameValue) {
      showError('请填写物流公司名称');
      return;
    }
    if (emailValue && !/^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(emailValue)) {
      showError('请输入正确的邮箱');
      return;
    }
    if (password.length < 5 || password.length > 20) {
      showError('密码长度需在 5-20 位');
      return;
    }
    if (password !== confirmPassword) {
      showError('两次输入的密码不一致');
      return;
    }
    try {
      await register({
        account: accountValue,
        phone: phoneValue,
        idCard: idCardValue,
        email: emailValue || undefined,
        sex,
        password,
        driverType,
        companyName: driverType === 'company' ? companyNameValue : undefined,
      });
      showSuccess(
        driverType === 'company' ? '账号开通成功，请登录' : '注册成功，请登录',
      );
      navigation.navigate('Login');
    } catch (error) {
      // 业务码 500 时 http 拦截器已 toast，避免重复提示
      if (error instanceof ApiError && error.code === 500) {
        return;
      }
      const message = error instanceof ApiError ? error.message : '请稍后重试';
      showError(message);
    }
  }, [
    account,
    agreed,
    companyName,
    confirmPassword,
    driverType,
    email,
    idCard,
    navigation,
    password,
    phone,
    register,
    sex,
  ]);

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
          <Pressable
            style={styles.back}
            onPress={() => {
              if (driverType) {
                setDriverType(null);
                return;
              }
              navigation.goBack();
            }}
            hitSlop={12}
          >
            <Ionicons name="chevron-back" size={s(22)} color={colors.text} />
            <Text style={styles.backText}>{driverType ? '重选身份' : '返回登录'}</Text>
          </Pressable>
          <Text style={styles.title}>{driverType ? '注册账号' : '选择身份'}</Text>
          <Text style={styles.subtitle}>
            {driverType === 'social'
              ? '社会司机：创建登录账号并生成司机档案'
              : driverType === 'company'
                ? '公司司机：须在后台「司机管理」已有档案，且手机号、公司名称一致'
                : '请先选择你的司机身份'}
          </Text>
        </View>

        {!driverType ? (
          <View style={styles.typeList}>
            {DRIVER_TYPES.map((item) => (
              <Pressable
                key={item.type}
                style={styles.typeCard}
                onPress={() => setDriverType(item.type)}
              >
                <View style={styles.typeIcon}>
                  <Ionicons name={item.icon} size={s(26)} color={colors.primary} />
                </View>
                <View style={styles.typeText}>
                  <Text style={styles.typeTitle}>{item.title}</Text>
                  <Text style={styles.typeDesc}>{item.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={s(18)} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <FormField
                label="登录账号"
                required
                hint="2-20位"
                icon="person-outline"
                placeholder="请输入登录账号"
                value={account}
                onChangeText={setAccount}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
              />
              <FormField
                label="手机号"
                required
                hint={driverType === 'company' ? '需与公司档案一致' : undefined}
                icon="call-outline"
                placeholder="请输入手机号码"
                keyboardType="phone-pad"
                maxLength={11}
                value={phone}
                onChangeText={setPhone}
              />
              <FormField
                label="身份证号"
                required
                hint={driverType === 'company' ? '需与公司档案一致' : undefined}
                icon="card-outline"
                placeholder="请输入身份证号"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={18}
                value={idCard}
                onChangeText={setIdCard}
              />
              {driverType === 'company' ? (
                <FormField
                  label="物流公司"
                  required
                  hint="须与司机管理中的公司一致"
                  icon="business-outline"
                  placeholder="请输入物流公司名称"
                  value={companyName}
                  onChangeText={setCompanyName}
                  maxLength={100}
                />
              ) : null}
              <FormField
                label="邮箱"
                icon="mail-outline"
                placeholder="选填，请输入邮箱"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              <SegmentedSelect
                label="性别"
                required
                value={sex}
                options={[...SEX_OPTIONS]}
                onChange={(value) => setSex(value as '男' | '女')}
              />
              <FormField
                label="登录密码"
                required
                hint="5-20位"
                icon="lock-closed-outline"
                placeholder="请设置登录密码"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                secureToggle
              />
              <FormField
                label="确认密码"
                required
                icon="shield-checkmark-outline"
                placeholder="请再次输入密码"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                secureToggle
              />
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
              <PrimaryButton
                title={driverType === 'company' ? '开通账号' : '注册'}
                onPress={() => {
                  void onRegister();
                }}
                loading={registering}
              />
              <CheckboxRow checked={agreed} onToggle={() => setAgreed((v) => !v)}>
                我已阅读并同意
                <Text style={styles.policy}>《隐私政策》</Text>
              </CheckboxRow>
            </View>
          </>
        )}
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
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: ms(14),
    color: colors.text,
  },
  title: {
    ...typography.title,
    fontSize: ms(26),
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  typeList: {
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  typeIcon: {
    width: s(48),
    height: s(48),
    borderRadius: s(16),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: {
    flex: 1,
    gap: s(4),
  },
  typeTitle: {
    fontSize: ms(16),
    fontWeight: '700',
    color: colors.text,
  },
  typeDesc: {
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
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
    paddingBottom: spacing.xl,
    gap: spacing.lg,
    flexGrow: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  badgeText: {
    fontSize: ms(12),
    color: colors.primary,
    fontWeight: '600',
  },
  footer: {
    flexShrink: 0,
    width: '100%',
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(247, 249, 255, 0.96)',
  },
  policy: {
    color: colors.link,
  },
});
