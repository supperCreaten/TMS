import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { memo, useCallback, useEffect, useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  Linking,
  ListRenderItem,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { arriveMyWaybill, departMyWaybill, getMyRelatedOrderDetail, queryMyWaybills } from "../../api/waybill"
import { ListLoadFooter } from "../../components/ListLoadFooter/ListLoadFooter"
import {
  getWaybillFilterStatuses,
  getWaybillStatusColor,
  getWaybillStatusLabel,
  WAYBILL_FILTER_TABS,
  WaybillFilterValue,
  WaybillItem,
  WaybillOrderInfo,
  WaybillStackParamList,
  WaybillStatus,
} from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, typography, s, ms } from "../../theme"
import { showSuccess } from "../../utils/toast"

const PAGE_SIZE = 20

type Props = NativeStackScreenProps<WaybillStackParamList, "WaybillList">

function display(value: unknown, suffix = "") {
  if (value == null || value === "") return "—"
  return `${value}${suffix}`
}

function maskPhone(phone?: string) {
  if (!phone) return "—"
  const digits = phone.replace(/\s/g, "")
  if (digits.length < 7) return digits
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`
}

function openMap(address?: string) {
  if (!address) return
  const q = encodeURIComponent(address)
  const url = Platform.OS === "ios" ? `http://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`
  void Linking.openURL(url).catch(() => {
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`)
  })
}

function callPhone(phone?: string) {
  if (!phone) return
  void Linking.openURL(`tel:${phone}`)
}

function activeStatusTitle(status?: string, statusText?: string) {
  // 待发车在司机端展示为「装货中」（业务文案，非状态枚举映射）
  if (status === WaybillStatus.PendingDepart) return "装货中"
  return statusText || "—"
}

function activeGuide(status?: string) {
  if (status === WaybillStatus.PendingDepart) {
    return "装货完成后按照运单指定地点出发"
  }
  if (status === WaybillStatus.InTransit) {
    return "请按路线安全送达卸货点"
  }
  if (status === WaybillStatus.PendingConfirm) {
    return "已送达，等待客户确认收货"
  }
  if (status === WaybillStatus.Exception) {
    return "运单异常，请及时联系调度处理"
  }
  return "请按运单要求执行运输任务"
}

/** 路线：浙江 - 杭州 */
function routeRegion(originText?: string[]) {
  if (!originText?.length) return "-"
  const [province, city] = originText
  return `${province} - ${city}`
}

function formatCargoWeight(weight?: number | string) {
  if (weight == null || weight === "") return "—"
  const n = +weight
  if (n !== n || Math.abs(n) === Infinity) return `${weight}`
  if (n >= 1000) {
    const tons = n / 1000
    return `${Math.floor(tons) === tons ? tons : tons.toFixed(1)}吨`
  }
  return `${n} kg`
}

function formatTimeLine(value?: string, suffix = "") {
  if (!value) return "—"
  const d = new Date(value.replace(/-/g, "/"))
  if (d.getTime() !== d.getTime()) return `${value}${suffix ? ` ${suffix}` : ""}`
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hh = `${d.getHours()}`.padStart(2, "0")
  const mm = `${d.getMinutes()}`.padStart(2, "0")
  const period = d.getHours() < 12 ? "上午" : "下午"
  return `${month}月${day}日${period} ${hh}:${mm}${suffix ? ` ${suffix}` : ""}`
}

/** 里程展示：260 km / — */
function formatMileage(value?: number | string) {
  if (value == null || value === "") return "—"
  const n = +value
  if (n !== n || Math.abs(n) === Infinity) return `${value} km`
  return `${Math.floor(n) === n ? n : +n.toFixed(1)} km`
}

/** 按 orderId 补齐路线等订单展示字段 */
async function enrichWaybillsWithOrders(rows: WaybillItem[]): Promise<WaybillItem[]> {
  const ids = [...new Set((rows ?? []).map((r) => r?.orderId).filter((id) => id != null))]
  if (ids.length === 0) return rows
  const entries = await Promise.all(
    ids.map(async (id) => {
      try {
        const order = await getMyRelatedOrderDetail(id!)
        return [String(id), order ?? null] as const
      } catch {
        return [String(id), null] as const
      }
    }),
  )
  const map = new Map(entries.filter(([, info]) => info != null) as Array<[string, WaybillOrderInfo]>)
  return (rows ?? []).map((row) => {
    if (row?.orderId == null) return row
    const order = map.get(String(row?.orderId))
    return order ? { ...row, order } : row
  })
}

const WaybillCard = memo(function WaybillCard({
  item,
  onPress,
}: {
  item: WaybillItem
  onPress: (item: WaybillItem) => void
}) {
  const statusColor = getWaybillStatusColor(item.waybillStatus)
  const statusLabel = getWaybillStatusLabel(item.waybillStatus, item.waybillStatusText)

  return (
    <Pressable onPress={() => onPress(item)} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.cardHeader}>
        <Text style={styles.waybillNo} numberOfLines={1}>
          {display(item.waybillNo)}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <Text style={styles.cargoName} numberOfLines={1}>
        {display(item.cargoName)}
      </Text>

      <View style={styles.metaRow}>
        <Text style={styles.meta}>数量 {display(item.cargoQuantity)}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.meta}>重量 {display(item.cargoWeight, " kg")}</Text>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Ionicons name="car-outline" size={s(14)} color={colors.textMuted} />
          <Text style={styles.footerText}>{display(item.plateNo)}</Text>
        </View>
        <View style={styles.footerItem}>
          <Ionicons name="time-outline" size={s(14)} color={colors.textMuted} />
          <Text style={styles.footerText}>{display(item.transportLimitHours, " 小时")}</Text>
        </View>
      </View>

      <Text style={styles.createTime}>创建于 {display(item.createTime)}</Text>
    </Pressable>
  )
})

const ActiveWaybillCard = memo(function ActiveWaybillCard({
  item,
  actionLoading,
  onPress,
  onDepart,
  onArrive,
}: {
  item: WaybillItem
  actionLoading: boolean
  onPress: (item: WaybillItem) => void
  onDepart: (item: WaybillItem) => void
  onArrive: (item: WaybillItem) => void
}) {
  const status = item.waybillStatus
  const statusColor = getWaybillStatusColor(status)
  const statusTitle = activeStatusTitle(status, item.waybillStatusText)
  const canDepart = status === WaybillStatus.PendingDepart
  const canArrive = status === WaybillStatus.InTransit
  const order = item.order
  const origin = routeRegion(order?.originText)
  const destination = routeRegion(order?.destinationText)
  const senderAddress = order?.senderAddress
  const receiverAddress = order?.receiverAddress
  const senderName = order?.senderName || order?.customerName
  const senderPhone = order?.senderPhone
  const driverType = useAuthStore((s) => s.user?.driverType)
  const showQuote = !isCompanyDriver(driverType)
  const quoteValue = order?.grabQuote ?? order?.customerQuote
  const quote =
    showQuote && quoteValue != null && quoteValue !== "" ? `${quoteValue} 元/趟` : null
  const mileageText = formatMileage(order?.estimatedMileage)

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.activeCard, pressed && styles.cardPressed]}
    >
      <View style={[styles.activeBanner, { backgroundColor: `${statusColor}14` }]}>
        <View style={styles.activeBannerTop}>
          <Text style={[styles.activeStatus, { color: statusColor }]}>{statusTitle}</Text>
        </View>
        <Text style={styles.activeGuide}>{activeGuide(status)}</Text>
      </View>

      <View style={styles.activeBody}>
        <View style={styles.routeHeader}>
          <View style={styles.routeMain}>
            <View style={styles.routeCities}>
              <Text style={styles.cityText} numberOfLines={1}>
                {display(origin)}
              </Text>
              <Text style={styles.routeArrow}>——&gt;</Text>
              <Text style={styles.cityText} numberOfLines={1}>
                {display(destination)}
              </Text>
            </View>
            {quote ? <Text style={styles.quoteText}>{quote}</Text> : null}
          </View>
          <Text style={styles.mileageLine}>
            预计运输里程：
            <Text style={styles.mileageValue}>{mileageText}</Text>
          </Text>
        </View>

        <View style={styles.timeBlock}>
          <Text style={styles.timeLine}>{formatTimeLine(item.createTime, "装货")}</Text>
          <Text style={styles.timeLine}>{formatTimeLine(order?.expectArriveTime, "送达")}</Text>
        </View>

        <Text style={styles.cargoLine} numberOfLines={1}>
          {display(item.cargoName)}
          <Text style={styles.cargoSep}>{"  |  "}</Text>
          {formatCargoWeight(item.cargoWeight)}
        </Text>

        {canDepart ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              onDepart(item)
            }}
            disabled={actionLoading}
            style={({ pressed }) => [styles.departBtn, (pressed || actionLoading) && styles.departBtnPressed]}
          >
            {actionLoading ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={styles.departBtnText}>确认发车</Text>
            )}
          </Pressable>
        ) : canArrive ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              onArrive(item)
            }}
            disabled={actionLoading}
            style={({ pressed }) => [styles.departBtn, (pressed || actionLoading) && styles.departBtnPressed]}
          >
            {actionLoading ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={styles.departBtnText}>确认送达</Text>
            )}
          </Pressable>
        ) : null}

        <View style={styles.addressBlock}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              openMap(senderAddress)
            }}
            disabled={!senderAddress}
            style={styles.addressItem}
          >
            <View style={styles.timelineCol}>
              <View style={[styles.addressMark, styles.addressMarkLoad]}>
                <Text style={styles.addressMarkText}>装</Text>
              </View>
              <View style={styles.timelineDash} />
            </View>
            <View style={styles.addressContent}>
              <Text style={styles.addressTitle} numberOfLines={2}>
                {display(senderAddress)}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              openMap(receiverAddress)
            }}
            disabled={!receiverAddress}
            style={styles.addressItem}
          >
            <View style={styles.timelineCol}>
              <View style={[styles.addressMark, styles.addressMarkUnload]}>
                <Text style={styles.addressMarkText}>卸</Text>
              </View>
            </View>
            <View style={styles.addressContent}>
              <Text style={styles.addressTitle} numberOfLines={2}>
                {display(receiverAddress)}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* 距卸货地 / 导航 / 预估里程 / 查看路线 */}
        <View style={styles.navStatsRow}>
          <View style={styles.navStatBlock}>
            <Text style={styles.navStatValue}>{mileageText}</Text>
            <Text style={styles.navStatLabel}>距卸货地约</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              openMap(receiverAddress)
            }}
            disabled={!receiverAddress}
            style={({ pressed }) => [styles.navAction, pressed && styles.navActionPressed]}
          >
            <Ionicons name="navigate" size={s(16)} color={colors.primary} />
            <Text style={styles.navActionTextPrimary}>去卸货地</Text>
          </Pressable>
          <View style={styles.navStatDivider} />
          <View style={styles.navStatBlock}>
            <Text style={styles.navStatValue}>{mileageText}</Text>
            <Text style={styles.navStatLabel}>预估运输里程</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.()
              openMap(receiverAddress)
            }}
            disabled={!receiverAddress}
            style={({ pressed }) => [styles.navAction, pressed && styles.navActionPressed]}
          >
            <Ionicons name="map-outline" size={s(16)} color={colors.warning} />
            <Text style={styles.navActionTextWarn}>查看路线</Text>
          </Pressable>
        </View>

        <View style={styles.ownerRow}>
          <View style={styles.ownerInfo}>
            <Ionicons name="person-circle-outline" size={s(36)} color={colors.textMuted} />
            <View style={styles.ownerTextWrap}>
              <Text style={styles.ownerSectionLabel}>货主信息</Text>
              <Text style={styles.ownerName} numberOfLines={1}>
                {display(senderName)}
                {senderPhone ? `  ${maskPhone(senderPhone)}` : ""}
              </Text>
            </View>
          </View>
          {senderPhone ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.()
                callPhone(senderPhone)
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.callBtn, pressed && styles.callBtnPressed]}
            >
              <Ionicons name="call" size={s(18)} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  )
})

export function WaybillScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [filter, setFilter] = useState<WaybillFilterValue>("active")
  const [sourceData, setSourceData] = useState<WaybillItem[]>([])
  const [total, setTotal] = useState(0)
  const [pageNum, setPageNum] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [departingId, setDepartingId] = useState<string | null>(null)
  const loadingMoreRef = useRef(false)

  const resolveHasMore = (loaded: number, pageTotal: number | undefined, pageRows: number) => {
    if (pageTotal != null) return loaded < pageTotal
    return pageRows >= PAGE_SIZE
  }

  const fetchList = useCallback(
    async (options?: { silent?: boolean; page?: number; append?: boolean }) => {
      const page = options?.page ?? 1
      const append = options?.append === true
      if (append) {
        if (loadingMoreRef.current) return
        loadingMoreRef.current = true
        setLoadingMore(true)
      } else if (!options?.silent) {
        setLoading(true)
      }
      setError(null)
      try {
        const result = await queryMyWaybills({
          pageNum: page,
          pageSize: PAGE_SIZE,
          waybillStatuses: getWaybillFilterStatuses(filter),
        })
        const rows = await enrichWaybillsWithOrders(result?.rows ?? [])
        const pageTotal = result?.total ?? 0
        setTotal(pageTotal)
        setPageNum(page)
        setSourceData((prev) => {
          const next = append ? [...prev, ...rows] : rows
          setHasMore(resolveHasMore(next.length, pageTotal, rows.length))
          return next
        })
      } catch (err) {
        if (!append) {
          setSourceData([])
          setTotal(0)
          setHasMore(false)
        }
        setError(err instanceof Error ? err.message : "加载失败，请重试")
      } finally {
        setLoading(false)
        setRefreshing(false)
        setLoadingMore(false)
        loadingMoreRef.current = false
      }
    },
    [filter],
  )

  useEffect(() => {
    setSourceData([])
    setPageNum(1)
    setHasMore(true)
    void fetchList({ page: 1 })
  }, [fetchList])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void fetchList({ silent: true, page: 1 })
  }, [fetchList])

  const onEndReached = useCallback(() => {
    if (!hasMore || loading || loadingMore || refreshing || sourceData.length === 0) return
    void fetchList({ silent: true, page: pageNum + 1, append: true })
  }, [fetchList, hasMore, loading, loadingMore, pageNum, refreshing, sourceData.length])

  const onPressCard = useCallback(
    (item: WaybillItem) => {
      navigation.navigate("WaybillDetail", {
        waybillId: item.waybillId,
        waybillNo: item.waybillNo,
      })
    },
    [navigation],
  )

  const onDepart = useCallback(
    async (item: WaybillItem) => {
      const id = `${item.waybillId}`
      if (departingId) return
      setDepartingId(id)
      try {
        await departMyWaybill(item.waybillId)
        showSuccess("已确认发车")
        await fetchList({ silent: true, page: 1 })
      } finally {
        setDepartingId(null)
      }
    },
    [departingId, fetchList],
  )

  const onArrive = useCallback(
    async (item: WaybillItem) => {
      const id = `${item.waybillId}`
      if (departingId) return
      setDepartingId(id)
      try {
        await arriveMyWaybill(item.waybillId)
        showSuccess("已确认送达，等待客户确认")
        await fetchList({ silent: true, page: 1 })
      } finally {
        setDepartingId(null)
      }
    },
    [departingId, fetchList],
  )

  const renderItem: ListRenderItem<WaybillItem> = useCallback(
    ({ item }) =>
      filter === "active" ? (
        <ActiveWaybillCard
          item={item}
          actionLoading={departingId === `${item.waybillId}`}
          onPress={onPressCard}
          onDepart={onDepart}
          onArrive={onArrive}
        />
      ) : (
        <WaybillCard item={item} onPress={onPressCard} />
      ),
    [filter, departingId, onPressCard, onDepart, onArrive],
  )

  const keyExtractor = useCallback((item: WaybillItem) => `${item.waybillId}`, [])

  const ListEmpty = (
    <View style={styles.emptyWrap}>
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : error ? (
        <>
          <Text style={styles.emptyTitle}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void fetchList()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Ionicons name="document-text-outline" size={s(40)} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{filter === "active" ? "暂无进行中的运单" : "暂无历史运单"}</Text>
          <Text style={styles.emptyDesc}>
            {filter === "active" ? "接单后会显示在这里" : "已完成或已取消的运单会显示在这里"}
          </Text>
        </>
      )}
    </View>
  )

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>我的运单</Text>
        <Text style={styles.count}>{loading ? "加载中" : `共 ${total} 单`}</Text>
      </View>

      <View style={styles.segment}>
        {WAYBILL_FILTER_TABS.map((item) => {
          const active = item.value === filter
          return (
            <Pressable
              key={item.value}
              onPress={() => setFilter(item.value)}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>

      <FlatList
        style={styles.listFlex}
        data={loading && sourceData.length === 0 ? [] : sourceData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={
          <ListLoadFooter loadingMore={loadingMore} hasMore={hasMore} listLength={sourceData.length} />
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  title: {
    ...typography.title,
    fontSize: ms(24),
  },
  count: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  segment: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    padding: s(4),
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  segmentItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: s(10),
    borderRadius: radius.sm,
  },
  segmentItemActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: ms(14),
    color: colors.textSecondary,
    fontWeight: "500",
  },
  segmentTextActive: {
    color: colors.textInverse,
    fontWeight: "700",
  },
  listFlex: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxxl * 2,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: ms(15),
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  emptyDesc: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  retryBtn: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  retryText: {
    color: colors.textInverse,
    fontSize: ms(14),
    fontWeight: "600",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  waybillNo: {
    flex: 1,
    fontSize: ms(13),
    color: colors.textMuted,
  },
  statusPill: {
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: ms(12),
    fontWeight: "600",
  },
  cargoName: {
    marginTop: spacing.md,
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  metaRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
  },
  meta: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  metaDot: {
    marginHorizontal: s(6),
    color: colors.textMuted,
  },
  cardFooter: {
    marginTop: spacing.md,
    flexDirection: "row",
    gap: spacing.lg,
  },
  footerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4),
  },
  footerText: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  createTime: {
    marginTop: spacing.sm,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  activeCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  activeBanner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  activeBannerTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  activeStatus: {
    fontSize: ms(22),
    fontWeight: "700",
  },
  activeGuide: {
    marginTop: s(6),
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
  activeBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.md,
  },
  routeHeader: {
    marginBottom: spacing.sm,
  },
  routeMain: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  routeCities: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  cityText: {
    flexShrink: 1,
    fontSize: ms(17),
    fontWeight: "700",
    color: colors.text,
  },
  routeArrow: {
    marginHorizontal: s(6),
    fontSize: ms(12),
    color: colors.textMuted,
    letterSpacing: ms(-1),
  },
  quoteText: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.danger,
  },
  mileageLine: {
    marginTop: spacing.sm,
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  mileageValue: {
    fontSize: ms(14),
    fontWeight: "700",
    color: colors.primary,
  },
  timeBlock: {
    marginTop: spacing.sm,
    gap: s(4),
  },
  timeLine: {
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
  cargoLine: {
    marginTop: spacing.sm,
    fontSize: ms(14),
    color: colors.text,
    fontWeight: "500",
  },
  cargoSep: {
    color: colors.textMuted,
    fontWeight: "400",
  },
  addressBlock: {
    marginTop: spacing.lg,
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  addressItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  timelineCol: {
    width: s(24),
    alignItems: "center",
  },
  timelineDash: {
    width: s(1),
    flex: 1,
    minHeight: s(18),
    marginTop: s(4),
    borderStyle: "dashed",
    borderLeftWidth: 1,
    borderColor: colors.border,
  },
  addressMark: {
    width: s(24),
    height: s(24),
    borderRadius: s(12),
    alignItems: "center",
    justifyContent: "center",
  },
  addressMarkLoad: {
    backgroundColor: colors.primary,
  },
  addressMarkUnload: {
    backgroundColor: colors.danger,
  },
  addressMarkText: {
    fontSize: ms(11),
    fontWeight: "700",
    color: colors.textInverse,
  },
  addressContent: {
    flex: 1,
    minWidth: 0,
    paddingRight: spacing.xs,
  },
  addressTitle: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.text,
    lineHeight: ms(20),
  },
  addressRight: {
    alignItems: "flex-end",
    gap: s(4),
    maxWidth: s(88),
  },
  addressRegion: {
    fontSize: ms(12),
    color: colors.textMuted,
    textAlign: "right",
  },
  departBtn: {
    marginTop: spacing.lg,
    height: s(46),
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  departBtnPressed: {
    opacity: 0.85,
  },
  departBtnText: {
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.textInverse,
  },
  navStatsRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: s(4),
  },
  navStatBlock: {
    flexShrink: 1,
    alignItems: "flex-start",
    minWidth: 0,
  },
  navStatValue: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.text,
  },
  navStatLabel: {
    marginTop: s(2),
    fontSize: ms(11),
    color: colors.textMuted,
  },
  navStatDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: "stretch",
    backgroundColor: colors.border,
    marginHorizontal: s(2),
  },
  navAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2),
    paddingVertical: s(4),
    paddingHorizontal: s(2),
  },
  navActionPressed: {
    opacity: 0.7,
  },
  navActionTextPrimary: {
    fontSize: ms(12),
    fontWeight: "600",
    color: colors.primary,
  },
  navActionTextWarn: {
    fontSize: ms(12),
    fontWeight: "600",
    color: colors.warning,
  },
  ownerRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ownerInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minWidth: 0,
  },
  ownerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  ownerSectionLabel: {
    fontSize: ms(12),
    color: colors.textMuted,
    marginBottom: s(2),
  },
  ownerName: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.text,
  },
  callBtn: {
    width: s(40),
    height: s(40),
    borderRadius: s(20),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  callBtnPressed: {
    opacity: 0.85,
  },
})
