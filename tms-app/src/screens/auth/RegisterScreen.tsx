import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { LinearGradient } from "expo-linear-gradient"
import { useCallback, useState } from "react"
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { CheckboxRow } from "../../components/CheckboxRow/CheckboxRow"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { SegmentedSelect } from "../../components/SegmentedSelect/SegmentedSelect"
import { AuthStackParamList } from "../../interface"
import { useAuthStore } from "../../store/authStore"
import { colors, spacing, typography, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<AuthStackParamList, "Register">

const SEX_OPTIONS = [
  { label: "男", value: "男" },
  { label: "女", value: "女" },
] as const

export function RegisterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const register = useAuthStore((s) => s.register)
  const registering = useAuthStore((s) => s.registering)
  const [phone, setPhone] = useState("")
  const [idCard, setIdCard] = useState("")
  const [email, setEmail] = useState("")
  const [sex, setSex] = useState<"男" | "女">("男")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [agreed, setAgreed] = useState(true)

  const onRegister = useCallback(async () => {
    if (!agreed) {
      showError("请先阅读并同意《隐私政策》")
      return
    }
    const phoneValue = phone.trim()
    const idCardValue = idCard.trim().toUpperCase()
    const emailValue = email.trim()

    if (!/^1\d{10}$/.test(phoneValue)) {
      showError("请输入正确的手机号码")
      return
    }
    if (!/(^\d{15}$)|(^\d{17}[\dX]$)/.test(idCardValue)) {
      showError("请输入正确的身份证号")
      return
    }
    if (emailValue && !/^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(emailValue)) {
      showError("请输入正确的邮箱")
      return
    }
    if (password.length < 5 || password.length > 20) {
      showError("密码长度需在 5-20 位")
      return
    }
    if (password !== confirmPassword) {
      showError("两次输入的密码不一致")
      return
    }
    await register({
      phone: phoneValue,
      idCard: idCardValue,
      email: emailValue || undefined,
      sex,
      password,
    })
    showSuccess("注册成功，请登录")
    navigation.navigate("Login")
  }, [agreed, confirmPassword, email, idCard, navigation, password, phone, register, sex])

  return (
    <LinearGradient colors={[colors.backgroundGradientTop, colors.backgroundGradientBottom]} style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Pressable
            style={styles.back}
            onPress={() => {
              navigation.goBack()
            }}
            hitSlop={12}
          >
            <Ionicons name="chevron-back" size={s(22)} color={colors.text} />
            <Text style={styles.backText}>返回登录</Text>
          </Pressable>
          <Text style={styles.title}>注册账号</Text>
        </View>

        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <FormField
              label="手机号"
              required
              hint="将作为登录账号"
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
              icon="card-outline"
              placeholder="请输入身份证号"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={18}
              value={idCard}
              onChangeText={setIdCard}
            />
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
              onChange={(value) => setSex(value as "男" | "女")}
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
              title="注册"
              onPress={() => {
                void onRegister()
              }}
              loading={registering}
            />
            <CheckboxRow checked={agreed} onToggle={() => setAgreed((v) => !v)}>
              我已阅读并同意
              <Text style={styles.policy}>《隐私政策》</Text>
            </CheckboxRow>
          </View>
        </>
      </KeyboardAvoidingView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    overflow: "hidden",
    ...(Platform.OS === "web" ? ({ height: "100%", maxWidth: "100%" } as object) : null),
  },
  flex: {
    flex: 1,
    width: "100%",
    minHeight: 0,
    minWidth: 0,
    overflow: "hidden",
  },
  header: {
    flexShrink: 0,
    width: "100%",
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.md,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.lg,
    alignSelf: "flex-start",
  },
  backText: {
    fontSize: ms(14),
    color: colors.text,
  },
  title: {
    ...typography.title,
    fontSize: ms(26),
  },
  scroll: {
    flex: 1,
    width: "100%",
    minHeight: 0,
    minWidth: 0,
  },
  form: {
    width: "100%",
    maxWidth: "100%",
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
    flexGrow: 1,
  },
  footer: {
    flexShrink: 0,
    width: "100%",
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: "rgba(247, 249, 255, 0.96)",
  },
  policy: {
    color: colors.link,
  },
})
