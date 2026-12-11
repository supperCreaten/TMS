import { Ionicons } from "@expo/vector-icons"
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { grabHallOrder, HallCargoItem, queryHallPage } from "../../api/hall"
import { ListLoadFooter } from "../../components/ListLoadFooter/ListLoadFooter"
import { MainTabParamList } from "../../interface"
import { colors, radius, spacing, typography, s, ms } from "../../theme"
import { showError, showInfo, showSuccess } from "../../utils/toast"

type CargoFilter = "all" | "ftl" | "ltl" | "cold_chain"

const PAGE_SIZE = 20

const FILTERS: { key: CargoFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "ftl", label: "整车" },
  { key: "ltl", label: "零担" },
  { key: "cold_chain", label: "冷链" },
]

const QUICK_ACTIONS = [
  { key: "grab", label: "抢单大厅", icon: "flash-outline" as const, action: "soon" as const },
  { key: "nearby", label: "附近货源", icon: "location-outline" as const, action: "soon" as const },
  { key: "ftl", label: "整车专线", icon: "bus-outline" as const, action: "soon" as const },
  { key: "wallet", label: "我的钱包", icon: "wallet-outline" as const, action: "soon" as const },
  { key: "waybill", label: "在途运单", icon: "navigate-outline" as const, action: "waybill" as const },
] as const

const TRANSPORT_LABEL: Record<string, string> = {
  ftl: "整车",
  ltl: "零担",
  cold_chain: "冷链",
}

function regionText(province?: string, city?: string) {
  if (province && city) return `${province} · ${city}`
  return province || city || "—"
}

function formatWeight(weight?: number | string) {
  if (weight == null || weight === "") return "—"
  const n = typeof weight === "number" ? weight : Number(weight)
  if (Number.isNaN(n)) return String(weight)
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}吨`
  return `${n} kg`
}

function formatQuote(quote?: number | string) {
  if (quote == null || quote === "") return "议价"
  return `${quote} 元/趟`
}

function formatMileage(mileage?: number | string) {
  if (mileage == null || mileage === "") return "里程待定"
  return `约 ${mileage} km`
}

const CargoCard = memo(function CargoCard({
  item,
  grabbing,
  onPress,
}: {
  item: HallCargoItem
  grabbing?: boolean
  onPress: (item: HallCargoItem) => void
}) {
  const origin = regionText(item.originProvinceText, item.originCityText)
  const destination = regionText(item.destinationProvinceText, item.destinationCityText)
  const transportLabel =
    item.transportTypeText ||
    (item.transportType ? TRANSPORT_LABEL[item.transportType] : undefined) ||
    "货源"

  return (
    <Pressable
      onPress={() => onPress(item)}
      disabled={grabbing}
      style={({ pressed }) => [styles.cargoCard, (pressed || grabbing) && styles.pressed]}
    >
      <View style={styles.cargoTop}>
        <View style={styles.routeWrap}>
          <Text style={styles.city} numberOfLines={1}>
            {origin}
          </Text>
          <Text style={styles.arrow}>——&gt;</Text>
          <Text style={styles.city} numberOfLines={1}>
            {destination}
          </Text>
        </View>
        <Text style={styles.quote}>{formatQuote(item.grabQuote)}</Text>
      </View>

      <View style={styles.cargoMeta}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{transportLabel}</Text>
        </View>
        <Text style={styles.metaText} numberOfLines={1}>
          {item.cargoName || "货物"}
          <Text style={styles.metaSep}>{"  |  "}</Text>
          {formatWeight(item.totalWeight)}
        </Text>
      </View>

      <View style={styles.cargoFooter}>
        <View style={styles.distanceRow}>
          <Ionicons name="speedometer-outline" size={s(14)} color={colors.textMuted} />
          <Text style={styles.distanceText}>{formatMileage(item.estimatedMileage)}</Text>
        </View>
        <View style={styles.grabBtn}>
          {grabbing ? (
            <ActivityIndicator size="small" color={colors.textInverse} />
          ) : (
            <Text style={styles.grabBtnText}>去抢单</Text>
          )}
        </View>
      </View>
    </Pressable>
  )
})

type Props = {
  navigation: BottomTabNavigationProp<MainTabParamList, "Home">
  userName?: string
}

/** 社会司机：货源大厅 */
export function SocialHomePanel({ navigation, userName }: Props) {
  const [filter, setFilter] = useState<CargoFilter>("all")
  const [list, setList] = useState<HallCargoItem[]>([])
  const [pageNum, setPageNum] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [grabbingId, setGrabbingId] = useState<string | null>(null)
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
      try {
        const result = await queryHallPage({
          pageNum: page,
          pageSize: PAGE_SIZE,
          ...(filter === "all" ? {} : { transportType: filter }),
        })
        const rows = result?.rows ?? []
        const pageTotal = result?.total ?? 0
        setPageNum(page)
        setList((prev) => {
          const next = append ? [...prev, ...rows] : rows
          setHasMore(resolveHasMore(next.length, pageTotal, rows.length))
          return next
        })
      } catch (err) {
        if (!append) {
          setList([])
          setHasMore(false)
        }
        showError(err instanceof Error ? err.message : "加载货源失败")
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
    setList([])
    setPageNum(1)
    setHasMore(true)
    void fetchList({ page: 1 })
  }, [fetchList])

  const goWaybill = useCallback(() => {
    navigation.navigate("Waybill")
  }, [navigation])

  const goMessage = useCallback(() => {
    navigation.navigate("Message")
  }, [navigation])

  const onSoon = useCallback((label?: string) => {
    showInfo(label ? `${label}即将开放` : "即将开放")
  }, [])

  const onSearch = useCallback(() => {
    showInfo("货源搜索即将开放")
  }, [])

  const onGrab = useCallback(
    async (item: HallCargoItem) => {
      const id = String(item.orderId)
      if (grabbingId) return
      setGrabbingId(id)
      try {
        await grabHallOrder(item.orderId)
        showSuccess("抢单成功")
        setList((prev) => prev.filter((row) => String(row.orderId) !== id))
        goWaybill()
      } catch (err) {
        showError(err instanceof Error ? err.message : "抢单失败")
        void fetchList({ silent: true, page: 1 })
      } finally {
        setGrabbingId(null)
      }
    },
    [fetchList, goWaybill, grabbingId],
  )

  const onQuickAction = useCallback(
    (action: (typeof QUICK_ACTIONS)[number]) => {
      if (action.action === "waybill") {
        goWaybill()
        return
      }
      onSoon(action.label)
    },
    [goWaybill, onSoon],
  )

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void fetchList({ silent: true, page: 1 })
  }, [fetchList])

  const onEndReached = useCallback(() => {
    if (!hasMore || loading || loadingMore || refreshing || list.length === 0) return
    void fetchList({ silent: true, page: pageNum + 1, append: true })
  }, [fetchList, hasMore, list.length, loading, loadingMore, pageNum, refreshing])

  const renderItem: ListRenderItem<HallCargoItem> = useCallback(
    ({ item }) => (
      <CargoCard
        item={item}
        grabbing={grabbingId === String(item.orderId)}
        onPress={(row) => {
          void onGrab(row)
        }}
      />
    ),
    [grabbingId, onGrab],
  )

  const keyExtractor = useCallback((item: HallCargoItem) => String(item.orderId), [])

  const ListHeader = useMemo(
    () => (
      <View>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroLeft}>
              <Pressable onPress={() => onSoon("定位")} style={styles.locationRow} hitSlop={6}>
                <Ionicons name="location" size={s(16)} color={colors.textInverse} />
                <Text style={styles.locationText}>杭州</Text>
                <Ionicons name="chevron-down" size={s(14)} color="rgba(255,255,255,0.85)" />
              </Pressable>
              <Text style={styles.hello}>你好，{userName || "司机师傅"}</Text>
              <Text style={styles.heroDesc}>附近货源实时更新，合适就抢</Text>
            </View>
            <Pressable
              onPress={goMessage}
              style={({ pressed }) => [styles.msgBtn, pressed && styles.pressed]}
              hitSlop={8}
            >
              <Ionicons name="notifications-outline" size={s(22)} color={colors.textInverse} />
            </Pressable>
          </View>

          <Pressable
            onPress={onSearch}
            style={({ pressed }) => [styles.searchBar, pressed && styles.pressed]}
          >
            <Ionicons name="search" size={s(18)} color={colors.textMuted} />
            <Text style={styles.searchPlaceholder}>搜索城市、货物或线路</Text>
          </Pressable>
        </View>

        <View style={styles.actionsCard}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => onQuickAction(action)}
              style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}
            >
              <View
                style={[styles.actionIcon, action.action === "waybill" && styles.actionIconAccent]}
              >
                <Ionicons
                  name={action.icon}
                  size={s(22)}
                  color={action.action === "waybill" ? colors.warning : colors.primary}
                />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={goWaybill}
          style={({ pressed }) => [styles.tipBanner, pressed && styles.pressed]}
        >
          <View style={styles.tipLeft}>
            <Ionicons name="car-outline" size={s(18)} color={colors.primary} />
            <Text style={styles.tipText}>进行中的运单可在此查看与发车</Text>
          </View>
          <View style={styles.tipRight}>
            <Text style={styles.tipLink}>去查看</Text>
            <Ionicons name="chevron-forward" size={s(16)} color={colors.primary} />
          </View>
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>附近推荐</Text>
          <Text style={styles.sectionHint}>实时货源</Text>
        </View>

        <View style={styles.chips}>
          {FILTERS.map((item) => {
            const active = filter === item.key
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>
    ),
    [filter, goMessage, goWaybill, onQuickAction, onSearch, onSoon, userName],
  )

  const ListEmpty = (
    <View style={styles.emptyWrap}>
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Text style={styles.empty}>该分类暂无货源</Text>
      )}
    </View>
  )

  return (
    <FlatList
      data={loading && list.length === 0 ? [] : list}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={ListHeader}
      ListFooterComponent={
        <>
          <ListLoadFooter loadingMore={loadingMore} hasMore={hasMore} listLength={list.length} />
          {list.length > 0 ? (
            <Pressable
              onPress={goWaybill}
              style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
            >
              <Text style={styles.footerBtnText}>查看我的运单</Text>
              <Ionicons name="arrow-forward" size={s(16)} color={colors.primary} />
            </Pressable>
          ) : null}
        </>
      }
      ListEmptyComponent={ListEmpty}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.3}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews
    />
  )
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroLeft: {
    flex: 1,
    minWidth: 0,
    paddingRight: spacing.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4),
    marginBottom: spacing.sm,
  },
  locationText: {
    fontSize: ms(13),
    color: colors.textInverse,
    fontWeight: "600",
  },
  hello: {
    ...typography.heading,
    color: colors.textInverse,
    fontSize: ms(22),
  },
  heroDesc: {
    marginTop: spacing.xs,
    fontSize: ms(13),
    color: "rgba(255,255,255,0.85)",
  },
  msgBtn: {
    width: s(40),
    height: s(40),
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    marginTop: spacing.lg,
    height: s(44),
    borderRadius: radius.full,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  searchPlaceholder: {
    fontSize: ms(14),
    color: colors.textMuted,
  },
  actionsCard: {
    marginTop: -spacing.md,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: s(2) },
    elevation: 2,
  },
  actionItem: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  actionIcon: {
    width: s(44),
    height: s(44),
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  actionIconAccent: {
    backgroundColor: "#FFF4E5",
  },
  actionLabel: {
    fontSize: ms(11),
    color: colors.textSecondary,
  },
  tipBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tipLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minWidth: 0,
  },
  tipText: {
    flex: 1,
    fontSize: ms(13),
    color: colors.text,
  },
  tipRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2),
  },
  tipLink: {
    fontSize: ms(13),
    color: colors.primary,
    fontWeight: "600",
  },
  sectionHeader: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: ms(17),
    fontWeight: "700",
    color: colors.text,
  },
  sectionHint: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  chips: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.textInverse,
    fontWeight: "600",
  },
  cargoCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cargoTop: {
    gap: spacing.sm,
  },
  routeWrap: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  city: {
    flexShrink: 1,
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  arrow: {
    marginHorizontal: spacing.sm,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  quote: {
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.danger,
  },
  cargoMeta: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: s(2),
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  tagText: {
    fontSize: ms(11),
    color: colors.primary,
    fontWeight: "600",
  },
  metaText: {
    flex: 1,
    minWidth: 0,
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  metaSep: {
    color: colors.border,
  },
  cargoFooter: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4),
  },
  distanceText: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  grabBtn: {
    minWidth: s(72),
    height: s(32),
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  grabBtnText: {
    fontSize: ms(13),
    fontWeight: "600",
    color: colors.textInverse,
  },
  emptyWrap: {
    paddingVertical: spacing.xxxl,
    alignItems: "center",
  },
  empty: {
    textAlign: "center",
    fontSize: ms(14),
    color: colors.textMuted,
  },
  footerBtn: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    height: s(44),
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  footerBtnText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.primary,
  },
})
