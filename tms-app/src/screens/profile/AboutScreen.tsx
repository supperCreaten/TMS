import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ProfileStackParamList } from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"
import { showInfo } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "About">

const APP_NAME = "TMS 司机端"
const APP_VERSION = "1.0.0"

const DOCS = [
  {
    key: "privacy",
    label: "隐私政策",
    icon: "shield-outline" as const,
    body: "我们仅在提供运输服务所必需的范围内收集、使用您的账号、手机号、证件与位置等相关信息，并采取合理措施保护您的信息安全。未经授权，不会向第三方出售您的个人信息。",
  },
  {
    key: "terms",
    label: "用户协议",
    icon: "document-text-outline" as const,
    body: "使用本应用即表示您同意遵守平台运单规则、安全驾驶要求及账号使用规范。请勿将账号出借他人，因违规操作造成的损失由使用者自行承担。",
  },
] as const

export function AboutScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [openKey, setOpenKey] = useState<string | null>(null)

  const onCheckUpdate = useCallback(() => {
    showInfo("当前已是最新版本")
  }, [])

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
        <Text style={styles.navTitle}>关于我们</Text>
        <View style={styles.navRight} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Ionicons name="bus-outline" size={s(36)} color={colors.primary} />
          </View>
          <Text style={styles.appName}>{APP_NAME}</Text>
          <Text style={styles.version}>Version {APP_VERSION}</Text>
          <Text style={styles.desc}>
            面向司机的运输协同工具，支持货源大厅、运单执行、资质认证与消息通知，助力高效完成运输任务。
          </Text>
        </View>

        <View style={styles.card}>
          {DOCS.map((item, index) => {
            const open = openKey === item.key
            return (
              <View key={item.key} style={index < DOCS.length - 1 ? styles.border : null}>
                <Pressable
                  onPress={() => setOpenKey(open ? null : item.key)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressedBg]}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons name={item.icon} size={s(20)} color={colors.textSecondary} />
                    <Text style={styles.rowLabel}>{item.label}</Text>
                  </View>
                  <Ionicons
                    name={open ? "chevron-up" : "chevron-down"}
                    size={s(18)}
                    color={colors.textMuted}
                  />
                </Pressable>
                {open ? <Text style={styles.docBody}>{item.body}</Text> : null}
              </View>
            )
          })}
        </View>

        <View style={[styles.card, styles.updateCard]}>
          <Pressable
            onPress={onCheckUpdate}
            style={({ pressed }) => [styles.row, pressed && styles.pressedBg]}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="cloud-download-outline" size={s(20)} color={colors.textSecondary} />
              <Text style={styles.rowLabel}>检查更新</Text>
            </View>
            <Text style={styles.hint}>v{APP_VERSION}</Text>
          </Pressable>
        </View>

        <Text style={styles.copyright}>© {new Date().getFullYear()} TMS Logistics</Text>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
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
  pressedBg: {
    backgroundColor: colors.backgroundSoft,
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
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  hero: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  logo: {
    width: s(72),
    height: s(72),
    borderRadius: s(20),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: ms(20),
    fontWeight: "700",
    color: colors.text,
  },
  version: {
    marginTop: spacing.sm,
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  desc: {
    marginTop: spacing.lg,
    fontSize: ms(13),
    lineHeight: ms(20),
    color: colors.textSecondary,
    textAlign: "center",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  updateCard: {
    marginTop: spacing.lg,
  },
  border: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  row: {
    minHeight: s(54),
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  rowLabel: {
    fontSize: ms(15),
    color: colors.text,
  },
  hint: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  docBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    fontSize: ms(13),
    lineHeight: ms(20),
    color: colors.textSecondary,
  },
  copyright: {
    marginTop: spacing.xxl,
    textAlign: "center",
    fontSize: ms(12),
    color: colors.textMuted,
  },
})
