import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  ListRenderItem,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getDictByCode, DictItem } from "../../api/dict"
import { HallCargoItem, queryHallPage } from "../../api/hall"
import { HallCargoCard } from "../../components/hall"
import { ListLoadFooter } from "../../components/ListLoadFooter/ListLoadFooter"
import { useHallGrab } from "../../hooks/useHallGrab"
import { HomeStackParamList } from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"
import { showError } from "../../utils/toast"

type Props = NativeStackScreenProps<HomeStackParamList, "Hall">
type QuoteSort = "" | "asc" | "desc"

type HallFilters = {
  transportType: string
  cargoType: string
  vehicleLength: string
}

const PAGE_SIZE = 20
const NEARBY_CITY = "杭州"
const EMPTY_FILTERS: HallFilters = {
  transportType: "",
  cargoType: "",
  vehicleLength: "",
}

export function HallScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const mode = route.params?.mode ?? "all"
  const initialTransport = route.params?.transportType ?? ""
  const title =
    route.params?.title ??
    (mode === "nearby" ? "附近货源" : "抢单大厅")

  const [filters, setFilters] = useState<HallFilters>({
    ...EMPTY_FILTERS,
    transportType: initialTransport,
  })
  const [draftFilters, setDraftFilters] = useState<HallFilters>(filters)
  const [quoteSort, setQuoteSort] = useState<QuoteSort>("")
  const [filterVisible, setFilterVisible] = useState(false)

  const [transportOptions, setTransportOptions] = useState<DictItem[]>([])
  const [cargoTypeOptions, setCargoTypeOptions] = useState<DictItem[]>([])
  const [lengthOptions, setLengthOptions] = useState<DictItem[]>([])

  const [keyword, setKeyword] = useState("")
  const [appliedKeyword, setAppliedKeyword] = useState("")
  const [list, setList] = useState<HallCargoItem[]>([])
  const [pageNum, setPageNum] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const loadingMoreRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [transport, cargo, length] = await Promise.all([
          getDictByCode("tms_transport_type"),
          getDictByCode("tms_cargo_type"),
          getDictByCode("tms_vehicle_length"),
        ])
        if (cancelled) return
        setTransportOptions(transport)
        setCargoTypeOptions(cargo)
        setLengthOptions(length)
      } catch {
        if (!cancelled) showError("筛选条件加载失败")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const resolveHasMore = (loaded: number, pageTotal: number | undefined, pageRows: number) => {
    if (pageTotal != null) return loaded < pageTotal
    return pageRows >= PAGE_SIZE
  }

  const fetchList = useCallback(
    async (options?: { silent?: boolean; page?: number; append?: boolean; originOverride?: string }) => {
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
        const keywordText = (options?.originOverride ?? appliedKeyword)?.trim?.() ?? ""
        const origin =
          mode === "nearby"
            ? (keywordText !== "" ? keywordText : NEARBY_CITY)
            : (keywordText !== "" ? keywordText : undefined)
        const result = await queryHallPage({
          pageNum: page,
          pageSize: PAGE_SIZE,
          ...(filters.transportType !== "" ? { transportType: filters.transportType } : {}),
          ...(filters.cargoType !== "" ? { cargoType: filters.cargoType } : {}),
          ...(filters.vehicleLength !== "" ? { reqVehicleLength: filters.vehicleLength } : {}),
          ...(origin ? { origin } : {}),
          ...(quoteSort !== "" ? { quoteSort } : {}),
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
    [appliedKeyword, filters, mode, quoteSort],
  )

  useEffect(() => {
    setList([])
    setPageNum(1)
    setHasMore(true)
    void fetchList({ page: 1 })
  }, [fetchList])

  const onSearchSubmit = useCallback(() => {
    Keyboard.dismiss()
    const next = keyword?.trim?.() ?? ""
    if (next === appliedKeyword) {
      void fetchList({ page: 1, originOverride: next })
      return
    }
    setAppliedKeyword(next)
  }, [appliedKeyword, fetchList, keyword])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void fetchList({ silent: true, page: 1 })
  }, [fetchList])

  const onEndReached = useCallback(() => {
    if (!hasMore || loading || loadingMore || refreshing || list.length === 0) return
    void fetchList({ silent: true, page: pageNum + 1, append: true })
  }, [fetchList, hasMore, list.length, loading, loadingMore, pageNum, refreshing])

  const openFilter = useCallback(() => {
    setDraftFilters(filters)
    setFilterVisible(true)
  }, [filters])

  const resetDraft = useCallback(() => {
    setDraftFilters({ ...EMPTY_FILTERS })
  }, [])

  const applyDraft = useCallback(() => {
    setFilters(draftFilters)
    setFilterVisible(false)
  }, [draftFilters])

  const onPress综合 = useCallback(() => {
    setQuoteSort("")
  }, [])

  const onPress报价 = useCallback(() => {
    setQuoteSort((prev) => {
      if (prev === "") return "desc"
      if (prev === "desc") return "asc"
      return ""
    })
  }, [])

  const activeFilterCount = useMemo(() => {
    let n = 0
    if (filters.transportType !== "") n += 1
    if (filters.cargoType !== "") n += 1
    if (filters.vehicleLength !== "") n += 1
    return n
  }, [filters])

  const goDetail = useCallback(
    (item: HallCargoItem) => {
      navigation.navigate("HallDetail", { orderId: item.orderId })
    },
    [navigation],
  )

  const goCert = useCallback(() => {
    navigation.getParent()?.navigate("Profile", { screen: "Cert" })
  }, [navigation])

  const goWaybill = useCallback(() => {
    navigation.getParent()?.navigate("Waybill")
  }, [navigation])

  const refreshList = useCallback(() => {
    void fetchList({ silent: true, page: 1 })
  }, [fetchList])

  const { grabbingId, onGrab } = useHallGrab({
    onNeedCert: goCert,
    onSuccess: (orderId) => {
      setList((prev) => prev.filter((row) => `${row.orderId}` !== orderId))
      goWaybill()
    },
    onFailRefresh: refreshList,
  })

  const renderItem: ListRenderItem<HallCargoItem> = useCallback(
    ({ item }) => (
      <HallCargoCard
        item={item}
        grabbing={grabbingId === `${item.orderId}`}
        onPress={goDetail}
        onGrab={(row) => {
          void onGrab(row)
        }}
      />
    ),
    [goDetail, grabbingId, onGrab],
  )

  const keyExtractor = useCallback((item: HallCargoItem) => `${item.orderId}`, [])

  const nearbyKeyword = appliedKeyword?.trim?.() ?? ""
  const nearbyLabel = nearbyKeyword !== "" ? nearbyKeyword : NEARBY_CITY
  const quoteActive = quoteSort !== ""
  const filterActive = activeFilterCount > 0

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
        <Text style={styles.navTitle}>{title}</Text>
        <View style={styles.navRight} />
      </View>

      <View style={styles.topPanel}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={s(18)} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={keyword}
            onChangeText={setKeyword}
            placeholder={mode === "nearby" ? "搜索附近城市，默认杭州" : "搜索始发城市"}
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            onSubmitEditing={onSearchSubmit}
            selectionColor={colors.primary}
            underlineColorAndroid="transparent"
            {...(Platform.OS === "web"
              ? ({ caretHidden: false, caretColor: colors.primary } as object)
              : null)}
          />
          <Pressable
            onPress={onSearchSubmit}
            hitSlop={8}
            style={({ pressed }) => [styles.searchBtnWrap, pressed && styles.pressed]}
          >
            <Text style={styles.searchBtn}>搜索</Text>
          </Pressable>
        </View>

        {mode === "nearby" ? (
          <Text style={styles.nearbyHint}>当前展示始发地含「{nearbyLabel}」的货源</Text>
        ) : null}

        <View style={styles.sortBar}>
          <Pressable
            style={styles.sortItem}
            onPress={onPress综合}
            accessibilityRole="button"
          >
            <Text style={[styles.sortText, quoteSort === "" && styles.sortTextActive]}>综合</Text>
          </Pressable>
          <Pressable style={styles.sortItem} onPress={onPress报价} accessibilityRole="button">
            <Text style={[styles.sortText, quoteActive && styles.sortTextActive]}>报价</Text>
            <View style={styles.sortArrows}>
              <Ionicons
                name="caret-up"
                size={s(10)}
                color={quoteSort === "asc" ? colors.primary : colors.textMuted}
              />
              <Ionicons
                name="caret-down"
                size={s(10)}
                color={quoteSort === "desc" ? colors.primary : colors.textMuted}
                style={styles.sortArrowDown}
              />
            </View>
          </Pressable>
          <Pressable style={styles.sortItem} onPress={openFilter} accessibilityRole="button">
            <Text style={[styles.sortText, filterActive && styles.sortTextActive]}>
              筛选{filterActive ? `(${activeFilterCount})` : ""}
            </Text>
            <Ionicons
              name="options-outline"
              size={s(14)}
              color={filterActive ? colors.primary : colors.textSecondary}
              style={styles.filterIcon}
            />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={loading && list.length === 0 ? [] : list}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListFooterComponent={
          <ListLoadFooter loadingMore={loadingMore} hasMore={hasMore} listLength={list.length} />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={styles.empty}>暂无符合条件的货源</Text>
            )}
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
      />

      <Modal
        visible={filterVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.sheetRoot}>
          <Pressable style={styles.sheetMask} onPress={() => setFilterVisible(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>筛选</Text>
              <Pressable onPress={() => setFilterVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={s(22)} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.sheetBody}
              contentContainerStyle={styles.sheetBodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <FilterSection
                title="运输类型"
                options={transportOptions}
                value={draftFilters.transportType}
                allLabel="全部"
                onChange={(next) =>
                  setDraftFilters((prev) => ({ ...prev, transportType: next }))
                }
              />
              <FilterSection
                title="货物类型"
                options={cargoTypeOptions}
                value={draftFilters.cargoType}
                allLabel="不限"
                onChange={(next) => setDraftFilters((prev) => ({ ...prev, cargoType: next }))}
              />
              <FilterSection
                title="车辆长度"
                options={lengthOptions}
                value={draftFilters.vehicleLength}
                allLabel="不限"
                valueMode="label"
                onChange={(next) =>
                  setDraftFilters((prev) => ({ ...prev, vehicleLength: next }))
                }
              />
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Pressable
                style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
                onPress={resetDraft}
              >
                <Text style={styles.resetText}>重置</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.confirmBtn, pressed && styles.pressed]}
                onPress={applyDraft}
              >
                <Text style={styles.confirmText}>确定</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function FilterSection({
  title,
  options,
  value,
  allLabel,
  valueMode = "value",
  onChange,
}: {
  title: string
  options: DictItem[]
  value: string
  allLabel: string
  /** value：用 dictValue；label：用 dictLabel（车长兼容库存文案） */
  valueMode?: "value" | "label"
  onChange: (next: string) => void
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.optionGrid}>
        <Pressable
          onPress={() => onChange("")}
          style={[styles.option, value === "" && styles.optionActive]}
        >
          <Text style={[styles.optionText, value === "" && styles.optionTextActive]}>
            {allLabel}
          </Text>
        </Pressable>
        {options.map((item) => {
          const key = valueMode === "label" ? (item?.dictLabel ?? "") : (item?.dictValue ?? "")
          if (key === "") return null
          const active = value === key
          return (
            <Pressable
              key={`${item?.dictValue ?? key}`}
              onPress={() => onChange(key)}
              style={[styles.option, active && styles.optionActive]}
            >
              <Text style={[styles.optionText, active && styles.optionTextActive]}>
                {item?.dictLabel ?? key}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundSoft },
  pressed: { opacity: 0.7 },
  navBar: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: { width: s(40), height: s(40), alignItems: "center", justifyContent: "center" },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: ms(17),
    fontWeight: "600",
    color: colors.text,
  },
  navRight: { width: s(40) },
  topPanel: {
    backgroundColor: colors.background,
    paddingTop: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  searchBar: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    minHeight: s(48),
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSoft,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: s(48),
    fontSize: ms(15),
    color: colors.text,
    paddingVertical: 0,
    margin: 0,
    ...(Platform.OS === "web"
      ? ({
          outlineStyle: "none",
          outlineWidth: 0,
        } as object)
      : null),
  },
  searchBtnWrap: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  searchBtn: { color: colors.primary, fontSize: ms(14), fontWeight: "600" },
  nearbyHint: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  sortBar: {
    flexDirection: "row",
    alignItems: "center",
    height: s(40),
  },
  sortItem: {
    flex: 1,
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  sortText: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  sortTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
  sortArrows: {
    marginLeft: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  sortArrowDown: {
    marginTop: -4,
  },
  filterIcon: {
    marginLeft: 2,
  },
  listContent: { paddingTop: spacing.sm, paddingBottom: spacing.xxxl, flexGrow: 1 },
  emptyWrap: {
    paddingVertical: spacing.xxxl,
    alignItems: "center",
  },
  empty: { color: colors.textMuted, fontSize: ms(14) },
  sheetRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetMask: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: "78%",
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    overflow: "hidden",
  },
  sheetHeader: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: ms(16),
    fontWeight: "600",
    color: colors.text,
  },
  sheetBody: {
    flexGrow: 0,
  },
  sheetBodyContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing.sm,
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  option: {
    minWidth: "30%",
    flexGrow: 1,
    maxWidth: "48%",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.backgroundSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  optionActive: {
    backgroundColor: colors.primaryLight,
  },
  optionText: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  optionTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
  sheetFooter: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  resetBtn: {
    flex: 1,
    height: s(44),
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  resetText: {
    fontSize: ms(15),
    color: colors.text,
    fontWeight: "500",
  },
  confirmBtn: {
    flex: 1.4,
    height: s(44),
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  confirmText: {
    fontSize: ms(15),
    color: colors.textInverse,
    fontWeight: "600",
  },
})
