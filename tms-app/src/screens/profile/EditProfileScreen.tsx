import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useState } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getProfileApi, updateProfileApi } from "../../api/profile"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { ProfileStackParamList } from "../../interface"
import { useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "EditProfile">

const SEX_OPTIONS = ["男", "女"] as const

export function EditProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const refreshUser = useAuthStore((s) => s.refreshUser)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [account, setAccount] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [sex, setSex] = useState<string>("男")
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getProfileApi()
      setAccount(data?.account || "")
      setPhone(data?.phone || "")
      setEmail(data?.email || "")
      setSex(data?.sex === "女" ? "女" : "男")
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const onSave = useCallback(async () => {
    const phoneTrim = phone.trim()
    const emailTrim = email.trim()
    if (!/^1\d{10}$/.test(phoneTrim)) {
      showError("请输入正确的手机号")
      return
    }
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      showError("请输入正确的邮箱")
      return
    }
    setSaving(true)
    try {
      await updateProfileApi({ phone: phoneTrim, email: emailTrim, sex })
      await refreshUser()
      showSuccess("资料已更新")
      navigation.goBack()
    } catch (err) {
      showError(err instanceof Error ? err.message : "保存失败")
    } finally {
      setSaving(false)
    }
  }, [email, navigation, phone, refreshUser, sex])

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.navBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={s(24)} color={colors.text} />
        </Pressable>
        <Text style={styles.navTitle}>基本资料</Text>
        <View style={styles.navRight} />
      </View>

      {loading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + spacing.xxxl }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <FormField
              label="账号"
              icon="person-outline"
              value={account}
              editable={false}
              hint="不可修改"
            />
            <FormField
              label="手机号"
              icon="call-outline"
              required
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={11}
              placeholder="请输入手机号"
            />
            <FormField
              label="邮箱"
              icon="mail-outline"
              required
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="请输入邮箱"
            />
            <View style={styles.sexBlock}>
              <Text style={styles.sexLabel}>
                性别 <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.sexRow}>
                {SEX_OPTIONS.map((option) => {
                  const active = sex === option
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setSex(option)}
                      style={[styles.sexChip, active && styles.sexChipActive]}
                    >
                      <Text style={[styles.sexText, active && styles.sexTextActive]}>{option}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
            <PrimaryButton title="保存" onPress={() => void onSave()} loading={saving} style={styles.save} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  flex: {
    flex: 1,
  },
  navBar: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: s(40),
    height: s(40),
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: ms(17),
    fontWeight: "600",
    color: colors.text,
  },
  navRight: {
    width: s(40),
  },
  stateWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: ms(14),
  },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
  },
  retryText: {
    color: colors.primary,
    fontWeight: "600",
  },
  form: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  sexBlock: {
    gap: spacing.sm,
  },
  sexLabel: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.text,
  },
  required: {
    color: colors.danger,
  },
  sexRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  sexChip: {
    minWidth: s(72),
    height: s(40),
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  sexChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  sexText: {
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  sexTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
  save: {
    marginTop: spacing.md,
  },
})
