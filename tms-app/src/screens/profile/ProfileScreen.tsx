import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback } from "react"
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { ProfileStackParamList } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, typography, s, ms } from "../../theme"
import { resolvePublicUrl } from "../../utils/publicUrl"
import { showInfo, showSuccess } from "../../utils/toast"

const MENUS = [
  { key: "center", label: "个人中心", icon: "person-circle-outline" as const, route: "PersonalCenter" as const },
  { key: "cert", label: "资质认证", icon: "shield-checkmark-outline" as const, route: "Cert" as const },
  { key: "wallet", label: "收款账户", icon: "card-outline" as const, route: null },
  { key: "setting", label: "设置", icon: "settings-outline" as const, route: "Settings" as const },
] as const

type Props = NativeStackScreenProps<ProfileStackParamList, "ProfileHome">

export function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const avatarUrl = resolvePublicUrl(user?.avatar)
  const driverLabel = isCompanyDriver(user?.driverType) ? "公司司机" : "社会司机"

  const onLogout = useCallback(() => {
    const doLogout = () => {
      void (async () => {
        await logout()
        showSuccess("已退出登录")
      })()
    }

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("确认退出当前账号？")) {
        doLogout()
      }
      return
    }

    Alert.alert("退出登录", "确认退出当前账号？", [
      { text: "取消", style: "cancel" },
      { text: "退出", style: "destructive", onPress: doLogout },
    ])
  }, [logout])

  const onMenu = useCallback(
    (key: (typeof MENUS)[number]["key"], route: (typeof MENUS)[number]["route"]) => {
      if (key === "wallet") {
        showInfo("收款账户即将开放")
        return
      }
      if (route) navigation.navigate(route)
    },
    [navigation],
  )

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
          ) : (
            <Ionicons name="person" size={s(32)} color={colors.primary} />
          )}
        </View>
        <View style={styles.userMeta}>
          <Text style={styles.name}>{user?.name ?? "未登录用户"}</Text>
          <Text style={styles.phone}>{user?.account || user?.phone || "--"}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{driverLabel}</Text>
            </View>
            {user?.companyName ? (
              <Text style={styles.company} numberOfLines={1}>
                {user.companyName}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.menuCard}>
        {MENUS.map((item, index) => (
          <Pressable
            key={item.key}
            onPress={() => onMenu(item.key, item.route)}
            style={({ pressed }) => [
              styles.menuItem,
              index < MENUS.length - 1 && styles.menuBorder,
              pressed && styles.menuPressed,
            ]}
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
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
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
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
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
  badgeRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  badge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: s(2),
  },
  badgeText: {
    color: colors.primary,
    fontSize: ms(11),
    fontWeight: "600",
  },
  company: {
    flex: 1,
    color: colors.textMuted,
    fontSize: ms(12),
  },
  menuCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  menuItem: {
    height: s(54),
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuPressed: {
    backgroundColor: colors.backgroundSoft,
  },
  menuBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  menuLabel: {
    fontSize: ms(15),
    color: colors.text,
  },
  logout: {
    marginTop: spacing.xxxl,
  },
})
