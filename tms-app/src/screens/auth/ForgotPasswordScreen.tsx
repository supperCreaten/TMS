import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { LinearGradient } from "expo-linear-gradient"
import { useCallback, useState } from "react"
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { forgotPasswordApi } from "../../api/auth"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { AuthStackParamList } from "../../interface"
import { colors, spacing, typography, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">

export function ForgotPasswordScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [account, setAccount] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = useCallback(async () => {
    const accountValue = account.trim()
    if (!accountValue) {
      showError("请输入登录账号")
      return
    }
    if (password.length < 6 || password.length > 20) {
      showError("新密码长度需为 6-20 位")
      return
    }
    if (password !== confirmPassword) {
      showError("两次输入的密码不一致")
      return
    }

    setSubmitting(true)
    try {
      await forgotPasswordApi(accountValue, password)
      showSuccess("密码修改成功，请使用新密码登录")
      navigation.navigate("Login")
    } finally {
      setSubmitting(false)
    }
  }, [account, confirmPassword, navigation, password])

  return (
    <LinearGradient colors={[colors.backgroundGradientTop, colors.backgroundGradientBottom]} style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Pressable style={styles.back} onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={s(22)} color={colors.text} />
            <Text style={styles.backText}>返回登录</Text>
          </Pressable>
          <Text style={styles.title}>忘记密码</Text>
          <Text style={styles.subtitle}>输入账号并设置新密码</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <FormField
            label="登录账号"
            required
            icon="person-outline"
            placeholder="请输入登录账号"
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FormField
            label="新密码"
            required
            hint="6-20位"
            icon="lock-closed-outline"
            placeholder="请输入新密码"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            secureToggle
            autoComplete="password-new"
            textContentType="newPassword"
          />
          <FormField
            label="确认密码"
            required
            icon="lock-closed-outline"
            placeholder="请再次输入新密码"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            secureToggle
            autoComplete="password-new"
            textContentType="newPassword"
          />

          <PrimaryButton
            title="确认修改"
            loading={submitting}
            onPress={() => {
              void onSubmit()
            }}
            style={styles.submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.md,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2),
    marginBottom: spacing.md,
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
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  form: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  submit: {
    marginTop: spacing.sm,
  },
})
