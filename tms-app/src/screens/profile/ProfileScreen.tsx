import { Ionicons } from "@expo/vector-icons"
import { useFocusEffect } from "@react-navigation/native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useState } from "react"
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getMyDriverProfile } from "../../api/driver"
import { queryMyWaybills } from "../../api/waybill"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { DriverProfile, ProfileStackParamList, WaybillStatus } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, typography, s, ms } from "../../theme"
import { resolvePublicUrl } from "../../utils/publicUrl"
import { showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "ProfileHome">

type WaybillStats = {
  pendingDepart: number
  inTransit: number
  signed: number
}

const EMPTY_STATS: WaybillStats = { pendingDepart: 0, inTransit: 0, signed: 0 }

const MENUS = [
  { key: "center", label: "个人中心", icon: "person-circle-outline" as const, route: "PersonalCenter" as const },
  { key: "cert", label: "资质认证", icon: "shield-checkmark-outline" as const, route: "Cert" as const },
  { key: "setting", label: "设置", icon: "settings-outline" as const, route: "Settings" as const },
  { key: "help", label: "帮助与反馈", icon: "help-circle-outline" as const, route: "Help" as const },
  { key: "about", label: "关于我们", icon: "information-circle-outline" as const, route: "About" as const },
] as const

function maskPhone(phone?: string) {
  const value = (phone || "").trim()
  if (!/^1\d{10}$/.test(value)) return value || "—"
  return `${value.slice(0, 3)}****${value.slice(7)}`
}

function driverTypeLabel(driverType?: string | null) {
  return isCompanyDriver(driverType) ? "公司司机" : "社会司机"
}

function certMeta(status?: string | null) {
  switch (status) {
    case "approved":
      return { text: "已认证", color: colors.success, bg: "#DCFCE7" }
    case "pending":
      return { text: "审核中", color: colors.warning, bg: "#FEF3C7" }
    case "rejected":
      return { text: "已驳回", color: colors.danger, bg: "#FEE2E2" }
    default:
      return { text: "未认证", color: colors.textSecondary, bg: colors.borderLight }
  }
}

function totalOf(result: Awaited<ReturnType<typeof queryMyWaybills>>) {
  if (typeof result?.total === "number") return result?.total ?? 0
  return result?.rows?.length ?? 0
}

export function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const avatarUrl = resolvePublicUrl(user?.avatar)

  const [driver, setDriver] = useState<DriverProfile | null>(null)
  const [stats, setStats] = useState<WaybillStats>(EMPTY_STATS)

  const load = useCallback(async () => {
    const [driverRes, pendingRes, transitRes, signedRes] = await Promise.allSettled([
      getMyDriverProfile(),
      queryMyWaybills({ pageNum: 1, pageSize: 1, waybillStatus: WaybillStatus.PendingDepart }),
      queryMyWaybills({ pageNum: 1, pageSize: 1, waybillStatus: WaybillStatus.InTransit }),
      queryMyWaybills({ pageNum: 1, pageSize: 1, waybillStatus: WaybillStatus.Signed }),
    ])

    if (driverRes.status === "fulfilled") {
      setDriver(driverRes.value ?? null)
    }

    setStats({
      pendingDepart: pendingRes.status === "fulfilled" ? totalOf(pendingRes.value) : 0,
      inTransit: transitRes.status === "fulfilled" ? totalOf(transitRes.value) : 0,
      signed: signedRes.status === "fulfilled" ? totalOf(signedRes.value) : 0,
    })
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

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

  const goWaybill = useCallback(() => {
    navigation.getParent()?.navigate("Waybill")
  }, [navigation])

  const cert = certMeta(driver?.certStatus)
  const companyName = driver?.companyName || user?.companyName
  const displayPhone = maskPhone(user?.phone || driver?.phone)

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}
    >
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
          {companyName ? (
            <Text style={styles.company} numberOfLines={1}>
              {companyName}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.menuCard}>
        {MENUS.map((item, index) => (
          <Pressable
            key={item.key}
            onPress={() => navigation.navigate(item.route)}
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
            <View style={styles.menuRight}>
              {item.key === "cert" ? (
                <Text style={[styles.menuHint, { color: cert.color }]}>{cert.text}</Text>
              ) : null}
              <Ionicons name="chevron-forward" size={s(18)} color={colors.textMuted} />
            </View>
          </Pressable>
        ))}
      </View>

      <PrimaryButton title="退出登录" onPress={onLogout} style={styles.logout} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  scrollContent: {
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
    minWidth: 0,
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
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  badge: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: s(2),
  },
  badgeText: {
    fontSize: ms(11),
    fontWeight: "600",
  },
  company: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: ms(12),
  },
  statsCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: s(4),
  },
  statValue: {
    fontSize: ms(22),
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: ms(12),
    color: colors.textSecondary,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: s(28),
    backgroundColor: colors.border,
  },
  menuCard: {
    marginTop: spacing.lg,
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
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  menuHint: {
    fontSize: ms(12),
  },
  logout: {
    marginTop: spacing.xl,
  },
})
