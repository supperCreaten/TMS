import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useState } from "react"
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { updatePasswordApi } from "../../api/profile"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { ProfileStackParamList } from "../../interface"
import { colors, spacing, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "ChangePassword">

export function ChangePasswordScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [saving, setSaving] = useState(false)

  const onSave = useCallback(async () => {
    if (!oldPassword) {
      showError("请输入旧密码")
      return
    }
    if (newPassword.length < 5 || newPassword.length > 20) {
      showError("新密码长度需为 5-20 位")
      return
    }
    if (newPassword !== confirmPassword) {
      showError("两次输入的新密码不一致")
      return
    }
    if (oldPassword === newPassword) {
      showError("新密码不能与旧密码相同")
      return
    }
    setSaving(true)
    try {
      await updatePasswordApi({ oldPassword, newPassword })
      showSuccess("密码已修改")
      navigation.goBack()
    } catch (err) {
      showError(err instanceof Error ? err.message : "修改失败")
    } finally {
      setSaving(false)
    }
  }, [confirmPassword, navigation, newPassword, oldPassword])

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
        <Text style={styles.navTitle}>修改密码</Text>
        <View style={styles.navRight} />
      </View>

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
            label="旧密码"
            icon="lock-closed-outline"
            required
            secureTextEntry
            secureToggle
            value={oldPassword}
            onChangeText={setOldPassword}
            placeholder="请输入旧密码"
          />
          <FormField
            label="新密码"
            icon="key-outline"
            required
            secureTextEntry
            secureToggle
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="5-20 位新密码"
          />
          <FormField
            label="确认新密码"
            icon="checkmark-circle-outline"
            required
            secureTextEntry
            secureToggle
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="再次输入新密码"
          />
          <PrimaryButton title="确认修改" onPress={() => void onSave()} loading={saving} style={styles.save} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  form: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  save: {
    marginTop: spacing.md,
  },
})
