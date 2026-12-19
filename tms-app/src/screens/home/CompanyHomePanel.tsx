import { Ionicons } from "@expo/vector-icons"
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs"
import { CompositeNavigationProp } from "@react-navigation/native"
import { NativeStackNavigationProp } from "@react-navigation/native-stack"
import { LinearGradient } from "expo-linear-gradient"
import { useCallback, useEffect, useMemo, useState } from "react"
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { departMyWaybill, queryMyWaybills } from "../../api/waybill"
import {
  getWaybillStatusColor,
  HomeStackParamList,
  MainTabParamList,
  WaybillItem,
  WaybillStatus,
} from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"
import { showSuccess } from "../../utils/toast"

type Props = {
  navigation: CompositeNavigationProp<
    NativeStackNavigationProp<HomeStackParamList, "HomeMain">,
    BottomTabNavigationProp<MainTabParamList, "Home">
  >
  userName?: string
  companyName?: string
}


function routeRegion(originText?: string[]) {
  if (!originText?.length) return "—"
  const [province, city] = originText
  return `${province} - ${city}`
}

function isSameDay(value?: string) {
  if (!value) return false
  const d = new Date(value.replace(/-/g, "/"))
  if (d.getTime() !== d.getTime()) return false
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

function activeStatusTitle(status?: string, statusText?: string) {
  if (status === WaybillStatus.PendingDepart) return "装货中"
  return statusText || "—"
}

/** 自有司机：调度任务工作台 */
export function CompanyHomePanel({ navigation, userName, companyName }: Props) {
  const [pendingCount, setPendingCount] = useState(0)
  const [transitCount, setTransitCount] = useState(0)
  const [signedTodayCount, setSignedTodayCount] = useState(0)
  const [currentTask, setCurrentTask] = useState<WaybillItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [departing, setDeparting] = useState(false)

  const fetchBoard = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true)
    try {
      setPendingCount(0)
      setTransitCount(0)
      setSignedTodayCount(0)
      setCurrentTask(null)
      const [pendingPage, transitPage, signedPage] = await Promise.all([
        queryMyWaybills({ pageNum: 1, pageSize: 20, waybillStatus: WaybillStatus.PendingDepart }),
        queryMyWaybills({ pageNum: 1, pageSize: 20, waybillStatus: WaybillStatus.InTransit }),
        queryMyWaybills({ pageNum: 1, pageSize: 50, waybillStatus: WaybillStatus.Signed }),
      ]).finally(() => {
        setLoading(false)
        setRefreshing(false)
      })
      const pendingRows = pendingPage?.rows ?? []
      const transitRows = transitPage?.rows ?? []
      const signedRows = signedPage?.rows ?? []

      setPendingCount(pendingRows.length)
      setTransitCount(transitRows.length)
      setSignedTodayCount(
        (signedRows ?? []).filter((row) => isSameDay(row?.actualReceiveTime ?? row?.createTime)).length,
      )

      const task = pendingRows?.[0] ?? transitRows?.[0] ?? null
      setCurrentTask(task)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void fetchBoard()
  }, [fetchBoard])

  const goWaybill = useCallback(() => {
    navigation.navigate("Waybill")
  }, [navigation])

  const goMessage = useCallback(() => {
    navigation.navigate("Message")
  }, [navigation])

  const onOpenTask = useCallback(() => {
    if (!currentTask) {
      goWaybill()
      return
    }
    goWaybill()
  }, [currentTask, goWaybill])

  const onDepart = useCallback(async () => {
    if (!currentTask || currentTask?.waybillId == null || departing) return
    setDeparting(true)
    await departMyWaybill(currentTask.waybillId).finally(() => {
      setDeparting(false)
    })
    showSuccess("已确认发车")
    await fetchBoard({ silent: true })
  }, [currentTask, departing, fetchBoard])

  const taskMeta = useMemo(() => {
    if (!currentTask) return null
    const order = currentTask?.order
    const statusColor = getWaybillStatusColor(currentTask?.waybillStatus)
    return {
      statusColor,
      statusTitle: activeStatusTitle(currentTask?.waybillStatus, currentTask?.waybillStatusText),
      origin: routeRegion(order?.originText),
      destination: routeRegion(order?.destinationText),
      cargo: currentTask?.cargoName ?? "—",
      plate: currentTask?.plateNo ?? "—",
      canDepart: currentTask?.waybillStatus === WaybillStatus.PendingDepart,
    }
  }, [currentTask])

  return (
    <View style={styles.root}>
      <View style={styles.fixed}>
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroLeft}>
              {companyName ? (
                <View style={styles.companyChip}>
                  <Ionicons name="business-outline" size={s(12)} color={colors.textInverse} />
                  <Text style={styles.company} numberOfLines={1}>
                    {companyName}
                  </Text>
                </View>
              ) : null}
              <Text style={styles.hello}>你好，{userName || "司机师傅"}</Text>
            </View>
            <Pressable
              onPress={goMessage}
              style={({ pressed }) => [styles.msgBtn, pressed && styles.pressed]}
              hitSlop={8}
            >
              <Ionicons name="notifications-outline" size={s(20)} color={colors.textInverse} />
            </Pressable>
          </View>

          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{pendingCount}</Text>
              <Text style={styles.statLabel}>待发车</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{transitCount}</Text>
              <Text style={styles.statLabel}>运输中</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{signedTodayCount}</Text>
              <Text style={styles.statLabel}>今日签收</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>当前任务</Text>
          </View>
          <Pressable
            onPress={goWaybill}
            hitSlop={8}
            style={({ pressed }) => [styles.moreChip, pressed && styles.pressed]}
          >
            <Text style={styles.sectionLink}>全部运单</Text>
            <Ionicons name="chevron-forward" size={s(13)} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              void fetchBoard({ silent: true })
            }}
            tintColor={colors.primary}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : taskMeta && currentTask ? (
          <Pressable onPress={onOpenTask} style={({ pressed }) => [styles.taskCard, pressed && styles.pressed]}>
            <View style={styles.taskTop}>
              <View style={[styles.statusPill, { backgroundColor: `${taskMeta.statusColor}1A` }]}>
                <Text style={[styles.statusText, { color: taskMeta.statusColor }]}>{taskMeta.statusTitle}</Text>
              </View>
              <Text style={styles.waybillNo} numberOfLines={1}>
                {currentTask.waybillNo || "—"}
              </Text>
            </View>

            <View style={styles.routeRow}>
              <Text style={styles.city} numberOfLines={1}>
                {taskMeta.origin}
              </Text>
              <View style={styles.routeMid}>
                <View style={styles.routeLine} />
                <Ionicons name="arrow-forward-circle" size={s(18)} color={colors.primary} />
                <View style={styles.routeLine} />
              </View>
              <Text style={[styles.city, styles.cityEnd]} numberOfLines={1}>
                {taskMeta.destination}
              </Text>
            </View>

            <Text style={styles.cargoLine} numberOfLines={1}>
              {taskMeta.cargo}
              <Text style={styles.metaSep}>{"  ·  "}</Text>
              车牌 {taskMeta.plate}
            </Text>

            {taskMeta.canDepart ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation?.()
                  void onDepart()
                }}
                disabled={departing}
                style={({ pressed }) => [styles.departBtn, (pressed || departing) && styles.pressed]}
              >
                {departing ? (
                  <ActivityIndicator color={colors.textInverse} />
                ) : (
                  <Text style={styles.departBtnText}>确认发车</Text>
                )}
              </Pressable>
            ) : (
              <View style={styles.taskFooter}>
                <Text style={styles.taskFooterText}>点击查看运单详情</Text>
                <Ionicons name="chevron-forward" size={s(16)} color={colors.textMuted} />
              </View>
            )}
          </Pressable>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="cube-outline" size={s(36)} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>暂无进行中任务</Text>
            <Text style={styles.emptyDesc}>等待调度派单后，任务会显示在这里</Text>
            <Pressable onPress={goWaybill} style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressed]}>
              <Text style={styles.emptyBtnText}>查看我的运单</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  fixed: {
    backgroundColor: colors.backgroundSoft,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroLeft: {
    flex: 1,
    minWidth: 0,
    paddingRight: spacing.md,
  },
  companyChip: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: s(4),
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: s(8),
  },
  company: {
    flexShrink: 1,
    fontSize: ms(12),
    color: colors.textInverse,
    fontWeight: "600",
  },
  hello: {
    fontSize: ms(22),
    fontWeight: "700",
    color: colors.textInverse,
    letterSpacing: 0.2,
  },
  msgBtn: {
    width: s(38),
    height: s(38),
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  statRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.22)",
  },
  stat: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: s(28),
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  statValue: {
    color: colors.textInverse,
    fontSize: ms(20),
    fontWeight: "700",
  },
  statLabel: {
    marginTop: s(2),
    color: "rgba(255,255,255,0.82)",
    fontSize: ms(11),
    fontWeight: "500",
  },
  sectionHeader: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(8),
  },
  sectionAccent: {
    width: s(3),
    height: s(14),
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  sectionTitle: {
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  moreChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(1),
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  sectionLink: {
    fontSize: ms(12),
    fontWeight: "600",
    color: colors.primary,
  },
  loadingBox: {
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    alignItems: "center",
  },
  taskCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: s(3) },
    elevation: 2,
  },
  taskTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  statusPill: {
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: ms(12),
    fontWeight: "700",
  },
  waybillNo: {
    flex: 1,
    textAlign: "right",
    fontSize: ms(12),
    color: colors.textMuted,
  },
  routeRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
  },
  city: {
    flex: 1,
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  cityEnd: {
    textAlign: "right",
  },
  routeMid: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: s(8),
    gap: s(4),
  },
  routeLine: {
    width: s(12),
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.border,
  },
  cargoLine: {
    marginTop: spacing.sm,
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  metaSep: {
    color: colors.textMuted,
  },
  departBtn: {
    marginTop: spacing.lg,
    height: s(44),
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  departBtnText: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.textInverse,
  },
  taskFooter: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: s(2),
  },
  taskFooterText: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  emptyCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: s(2) },
    elevation: 1,
  },
  emptyTitle: {
    marginTop: spacing.md,
    fontSize: ms(15),
    fontWeight: "600",
    color: colors.text,
  },
  emptyDesc: {
    marginTop: spacing.sm,
    fontSize: ms(13),
    color: colors.textMuted,
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    height: s(40),
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBtnText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.primary,
  },
})
