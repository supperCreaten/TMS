import { Ionicons } from "@expo/vector-icons"
import { useFocusEffect } from "@react-navigation/native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useState } from "react"
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getMyDriverProfile } from "../../api/driver"
import { getProfileApi } from "../../api/profile"
import { queryMyVehicles } from "../../api/vehicle"
import { DriverProfile, ProfileStackParamList, ProfileUser, VehicleItem } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, s, ms } from "../../theme"
import { resolvePublicUrl } from "../../utils/publicUrl"

type Props = NativeStackScreenProps<ProfileStackParamList, "PersonalCenter">

function display(value: unknown, suffix = "") {
  if (value == null || value === "") return "—"
  return `${value}${suffix}`
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  )
}

function VehicleCard({ item }: { item: VehicleItem }) {
  return (
    <View style={styles.vehicleCard}>
      <View style={styles.vehicleTop}>
        <View style={styles.plateWrap}>
          <Ionicons name="car-sport-outline" size={s(20)} color={colors.primary} />
          <Text style={styles.plate}>{display(item.plateNo)}</Text>
        </View>
        <View style={styles.statusChip}>
          <Text style={styles.statusText}>{item.statusText || display(item.status)}</Text>
        </View>
      </View>
      <View style={styles.metaGrid}>
        <Text style={styles.meta}>类型 {display(item.vehicleType)}</Text>
        <Text style={styles.meta}>车长 {display(item.vehicleLength)}</Text>
        <Text style={styles.meta}>品牌 {display(item.vehicleBrand)}</Text>
        <Text style={styles.meta}>颜色 {display(item.vehicleColor)}</Text>
        <Text style={styles.meta}>核载 {display(item.ratedWeight, " kg")}</Text>
        <Text style={styles.meta}>体积 {display(item.ratedVolume, " m³")}</Text>
      </View>
      {item.vehicleNo ? <Text style={styles.vehicleNo}>编号 {item.vehicleNo}</Text> : null}
    </View>
  )
}

export function PersonalCenterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const sessionUser = useAuthStore((s) => s.user)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<ProfileUser | null>(null)
  const [driver, setDriver] = useState<DriverProfile | null>(null)
  const [vehicles, setVehicles] = useState<VehicleItem[]>([])
  const [vehicleError, setVehicleError] = useState<string | null>(null)

  const load = useCallback(async (silent?: boolean) => {
    if (!silent) setLoading(true)
    setError(null)
    setVehicleError(null)
    try {
      const [profileRes, vehicleRes, driverRes] = await Promise.all([
        getProfileApi(),
        queryMyVehicles({ pageNum: 1, pageSize: 50 }).catch((err: unknown) => {
          setVehicleError(err instanceof Error ? err.message : "车辆加载失败")
          return { rows: [] as VehicleItem[] }
        }),
        getMyDriverProfile().catch(() => null),
      ])
      setProfile(profileRes ?? null)
      setVehicles(vehicleRes?.rows ?? [])
      setDriver(driverRes)
    } catch (err) {
      setProfile(null)
      setVehicles([])
      setDriver(null)
      setError(err instanceof Error ? err.message : "加载失败，请重试")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load(true)
    }, [load]),
  )

  const avatarUrl = resolvePublicUrl(profile?.avatar || profile?.fullAvatar || sessionUser?.avatar)
  const name = profile?.userName || sessionUser?.name || "—"
  const account = profile?.account || sessionUser?.account || "—"
  const driverType = profile?.driverType || sessionUser?.driverType
  const driverLabel = isCompanyDriver(driverType) ? "公司司机" : "社会司机"
  const companyName = profile?.companyName || sessionUser?.companyName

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
        <Text style={styles.navTitle}>个人中心</Text>
        <View style={styles.navRight} />
      </View>

      {loading && !profile ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error && !profile ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={styles.fixed}>
            <View style={styles.hero}>
              <View style={styles.avatar}>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
                ) : (
                  <Ionicons name="person" size={s(32)} color={colors.primary} />
                )}
              </View>
              <View style={styles.heroMeta}>
                <Text style={styles.heroName}>{name}</Text>
                <Text style={styles.heroAccount}>{account}</Text>
                <View style={styles.badgeRow}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{driverLabel}</Text>
                  </View>
                  {companyName ? (
                    <Text style={styles.company} numberOfLines={1}>
                      {companyName}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {driver && !isCompanyDriver(driver.driverType) ? (
              <Pressable
                onPress={() => navigation.navigate("Cert")}
                style={({ pressed }) => [styles.certBanner, pressed && styles.pressed]}
              >
                <View style={styles.certBannerBody}>
                  <Text style={styles.certBannerTitle}>
                    资质认证：{driver.certStatusText || driver.certStatus || "未提交"}
                  </Text>
                  <Text style={styles.certBannerDesc} numberOfLines={2}>
                    {driver.certStatus === "approved"
                      ? "已通过，可正常抢单"
                      : driver.certStatus === "pending"
                        ? "审核中，通过前暂不可抢单"
                        : driver.certStatus === "rejected"
                          ? `已驳回：${driver.certRejectReason || "请修改后重新提交"}`
                          : "点击前往完善证件与车辆并提交审核"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={s(18)} color={colors.primary} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true)
                  void load(true)
                }}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>基本资料</Text>
              <Pressable
                onPress={() => navigation.navigate("EditProfile")}
                hitSlop={8}
                style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}
              >
                <Text style={styles.editText}>编辑</Text>
                <Ionicons name="chevron-forward" size={s(14)} color={colors.primary} />
              </Pressable>
            </View>
            <View style={styles.card}>
              <InfoRow label="账号" value={display(account)} />
              <InfoRow label="手机号" value={display(profile?.phone || sessionUser?.phone)} />
              <InfoRow label="邮箱" value={display(profile?.email || sessionUser?.email)} />
              <InfoRow label="性别" value={display(profile?.sex || sessionUser?.sex)} />
              <InfoRow label="所属公司" value={display(companyName)} />
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>我的车辆</Text>
              <Text style={styles.sectionCount}>
                {vehicles.length > 0 ? `${vehicles.length} 辆` : ""}
              </Text>
            </View>

            {vehicleError ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{vehicleError}</Text>
                <Pressable style={styles.retryBtn} onPress={() => void load(true)}>
                  <Text style={styles.retryText}>重新加载</Text>
                </Pressable>
              </View>
            ) : vehicles.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="car-outline" size={s(36)} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>暂无绑定车辆</Text>
                <Text style={styles.emptyDesc}>
                  {driver?.driverType === "social"
                    ? "请在资质认证中填写车辆信息"
                    : "请联系调度为您绑定车辆"}
                </Text>
              </View>
            ) : (
              <View style={styles.vehicleList}>
                {vehicles.map((item) => (
                  <VehicleCard key={`${item.vehicleId}`} item={item} />
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  body: {
    flex: 1,
  },
  fixed: {
    backgroundColor: colors.backgroundSoft,
  },
  scroll: {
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
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  hero: {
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
  heroMeta: {
    flex: 1,
  },
  heroName: {
    fontSize: ms(20),
    fontWeight: "700",
    color: colors.text,
  },
  heroAccount: {
    marginTop: s(4),
    fontSize: ms(14),
    color: colors.textSecondary,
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
  certBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  certBannerBody: {
    flex: 1,
    gap: s(4),
  },
  certBannerTitle: {
    fontSize: ms(14),
    fontWeight: "700",
    color: colors.text,
  },
  certBannerDesc: {
    fontSize: ms(12),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
  sectionHeader: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  sectionCount: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2),
  },
  editText: {
    fontSize: ms(13),
    color: colors.primary,
    fontWeight: "600",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  infoLabel: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  infoValue: {
    flex: 1,
    textAlign: "right",
    fontSize: ms(13),
    color: colors.text,
  },
  vehicleList: {
    gap: spacing.md,
  },
  vehicleCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  vehicleTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  plateWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  plate: {
    fontSize: ms(18),
    fontWeight: "700",
    color: colors.text,
  },
  statusChip: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: s(2),
  },
  statusText: {
    color: colors.primary,
    fontSize: ms(12),
    fontWeight: "600",
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  meta: {
    width: "48%",
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  vehicleNo: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  emptyDesc: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  stateWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: ms(14),
    textAlign: "center",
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
    fontSize: ms(13),
  },
})
