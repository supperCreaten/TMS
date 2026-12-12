import { Ionicons } from "@expo/vector-icons"
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs"
import { CompositeNavigationProp } from "@react-navigation/native"
import { NativeStackNavigationProp } from "@react-navigation/native-stack"
import { useCallback, useEffect, useMemo, useState } from "react"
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
import { HallCargoItem, queryHallPage } from "../../api/hall"
import { HallCargoCard } from "../../components/hall"
import { useHallGrab } from "../../hooks/useHallGrab"
import { HomeStackParamList, MainTabParamList } from "../../interface"
import { colors, radius, spacing, typography, s, ms } from "../../theme"
import { showInfo } from "../../utils/toast"

/** 首页附近货源预览条数（完整列表进抢单大厅） */
const NEARBY_PREVIEW_SIZE = 5
const NEARBY_CITY = "杭州"

const QUICK_ACTIONS = [
  { key: "grab", label: "抢单大厅", icon: "flash-outline" as const, action: "hall" as const },
  { key: "nearby", label: "附近货源", icon: "location-outline" as const, action: "nearby" as const },
  { key: "ftl", label: "整车专线", icon: "bus-outline" as const, action: "ftl" as const },
  { key: "wallet", label: "我的钱包", icon: "wallet-outline" as const, action: "soon" as const },
  { key: "waybill", label: "在途运单", icon: "navigate-outline" as const, action: "waybill" as const },
] as const

type HomeNavigation = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList, "HomeMain">,
  BottomTabNavigationProp<MainTabParamList, "Home">
>

type Props = {
  navigation: HomeNavigation
  userName?: string
}

/** 社会司机：首页附近货源预览（完整列表见抢单大厅） */
export function SocialHomePanel({ navigation, userName }: Props) {
  const [list, setList] = useState<HallCargoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchNearby = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true)
    setList([])
    try {
      const result = await queryHallPage({
        pageNum: 1,
        pageSize: NEARBY_PREVIEW_SIZE,
        origin: NEARBY_CITY,
      })
      setList(result?.rows ?? [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void fetchNearby()
  }, [fetchNearby])

  const goWaybill = useCallback(() => {
    navigation.navigate("Waybill")
  }, [navigation])

  const goMessage = useCallback(() => {
    navigation.navigate("Message")
  }, [navigation])

  const goHall = useCallback(
    (params?: HomeStackParamList["Hall"]) => {
      navigation.navigate("Hall", params)
    },
    [navigation],
  )

  const goDetail = useCallback(
    (item: HallCargoItem) => {
      navigation.navigate("HallDetail", { orderId: item.orderId })
    },
    [navigation],
  )

  const goCert = useCallback(() => {
    navigation.navigate("Profile", { screen: "Cert" })
  }, [navigation])

  const { grabbingId, onGrab } = useHallGrab({
    onNeedCert: goCert,
    onSuccess: (orderId) => {
      setList((prev) => prev.filter((row) => `${row.orderId}` !== orderId))
      goWaybill()
    },
    onFailRefresh: () => {
      void fetchNearby({ silent: true })
    },
  })

  const onSoon = useCallback((label?: string) => {
    showInfo(label ? `${label}即将开放` : "即将开放")
  }, [])

  const onQuickAction = useCallback(
    (action: (typeof QUICK_ACTIONS)[number]) => {
      if (action.action === "waybill") {
        goWaybill()
        return
      }
      if (action.action === "hall") {
        goHall({ mode: "all", title: "抢单大厅" })
        return
      }
      if (action.action === "nearby") {
        goHall({ mode: "nearby", title: "附近货源" })
        return
      }
      if (action.action === "ftl") {
        goHall({ mode: "all", transportType: "ftl", title: "整车专线" })
        return
      }
      onSoon(action.label)
    },
    [goHall, goWaybill, onSoon],
  )

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void fetchNearby({ silent: true })
  }, [fetchNearby])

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

  const ListHeader = useMemo(
    () => (
      <View>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroLeft}>
              <Pressable onPress={() => onSoon("定位")} style={styles.locationRow} hitSlop={6}>
                <Ionicons name="location" size={s(16)} color={colors.textInverse} />
                <Text style={styles.locationText}>{NEARBY_CITY}</Text>
                <Ionicons name="chevron-down" size={s(14)} color="rgba(255,255,255,0.85)" />
              </Pressable>
              <Text style={styles.hello}>你好，{userName ?? "司机师傅"}</Text>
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
            onPress={() => goHall({ mode: "all", title: "抢单大厅" })}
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
              <View style={[styles.actionIcon, action.action === "waybill" && styles.actionIconAccent]}>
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

        <Pressable onPress={goWaybill} style={({ pressed }) => [styles.tipBanner, pressed && styles.pressed]}>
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
          <Text style={styles.sectionTitle}>附近货源</Text>
          <Pressable onPress={() => goHall({ mode: "nearby", title: "附近货源" })} hitSlop={8} style={styles.moreRow}>
            <Text style={styles.sectionHint}>查看更多</Text>
            <Ionicons name="chevron-forward" size={s(14)} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text style={styles.nearbySub}>展示始发地含「{NEARBY_CITY}」的少量推荐，完整货源请进抢单大厅</Text>
      </View>
    ),
    [goHall, goMessage, goWaybill, onQuickAction, onSoon, userName],
  )

  const ListEmpty = (
    <View style={styles.emptyWrap}>
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={styles.emptyBox}>
          <Text style={styles.empty}>附近暂无货源</Text>
          <Pressable
            onPress={() => goHall({ mode: "all", title: "抢单大厅" })}
            style={({ pressed }) => [styles.emptyLink, pressed && styles.pressed]}
          >
            <Text style={styles.emptyLinkText}>去抢单大厅看看</Text>
          </Pressable>
        </View>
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
        list.length > 0 ? (
          <View style={styles.footerWrap}>
            <Pressable
              onPress={() => goHall({ mode: "nearby", title: "附近货源" })}
              style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
            >
              <Text style={styles.footerBtnText}>查看更多附近货源</Text>
              <Ionicons name="arrow-forward" size={s(16)} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => goHall({ mode: "all", title: "抢单大厅" })}
              style={({ pressed }) => [styles.footerBtnPrimary, pressed && styles.pressed]}
            >
              <Text style={styles.footerBtnPrimaryText}>进入抢单大厅</Text>
            </Pressable>
          </View>
        ) : null
      }
      ListEmptyComponent={ListEmpty}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      // 首页仅预览，不做无限加载
      scrollEventThrottle={16}
      initialNumToRender={NEARBY_PREVIEW_SIZE}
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
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: ms(17),
    fontWeight: "700",
    color: colors.text,
  },
  moreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2),
  },
  sectionHint: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  nearbySub: {
    marginTop: spacing.xs,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  emptyWrap: {
    paddingVertical: spacing.xxxl,
    alignItems: "center",
  },
  emptyBox: {
    alignItems: "center",
    gap: spacing.md,
  },
  empty: {
    textAlign: "center",
    fontSize: ms(14),
    color: colors.textMuted,
  },
  emptyLink: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  emptyLinkText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.primary,
  },
  footerWrap: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  footerBtn: {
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
  footerBtnPrimary: {
    height: s(44),
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  footerBtnPrimaryText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.textInverse,
  },
})
