import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { LinearGradient } from "expo-linear-gradient"
import { useCallback, useState } from "react"
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { CheckboxRow } from "../../components/CheckboxRow/CheckboxRow"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { AuthStackParamList } from "../../interface"
import { useAuthStore } from "../../store/authStore"
import { colors, spacing, typography, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<AuthStackParamList, "Login">

export function LoginScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const login = useAuthStore((s) => s.login)
  const loggingIn = useAuthStore((s) => s.loggingIn)

  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [agreed, setAgreed] = useState(true)

  const onLogin = useCallback(async () => {
    if (!agreed) {
      showError("请先阅读并同意《隐私政策》")
      return
    }
    const phoneValue = phone.trim()
    if (!/^1\d{10}$/.test(phoneValue)) {
      showError("请输入正确的手机号码")
      return
    }
    if (!password) {
      showError("请输入登录密码")
      return
    }
    await login(phoneValue, password)
    showSuccess("登录成功")
  }, [agreed, login, password, phone])

  return (
    <LinearGradient colors={[colors.backgroundGradientTop, colors.backgroundGradientBottom]} style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Text style={styles.title}>登录</Text>
          <Text style={styles.subtitle}>请输入手机号及密码登录</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
        >
          <FormField
            label="手机号"
            required
            icon="call-outline"
            placeholder="请输入手机号"
            keyboardType="phone-pad"
            maxLength={11}
            value={phone}
            onChangeText={setPhone}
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
            <Pressable hitSlop={8} onPress={() => navigation.navigate("Register")}>
              <Text style={styles.linkPrimary}>注册账号</Text>
            </Pressable>
            <Pressable hitSlop={8} onPress={() => navigation.navigate("ForgotPassword")}>
              <Text style={styles.linkMuted}>忘记密码</Text>
            </Pressable>
          </View>

          <PrimaryButton
            title="登录"
            onPress={() => {
              void onLogin()
            }}
            loading={loggingIn}
          />

          <CheckboxRow checked={agreed} onToggle={() => setAgreed((v) => !v)}>
            我已阅读并同意
            <Text style={styles.policy}>《隐私政策》</Text>
          </CheckboxRow>
        </ScrollView>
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
  title: {
    ...typography.title,
    fontSize: ms(28),
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: spacing.sm,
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
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  links: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  linkPrimary: {
    fontSize: ms(14),
    color: colors.primary,
    fontWeight: "600",
  },
  linkMuted: {
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  policy: {
    color: colors.link,
  },
})
