import { Ionicons } from "@expo/vector-icons"
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs"
import { CompositeNavigationProp } from "@react-navigation/native"
import { NativeStackNavigationProp } from "@react-navigation/native-stack"
import { LinearGradient } from "expo-linear-gradient"
import { useCallback, useEffect, useState } from "react"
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
  {
    key: "grab",
    label: "抢单大厅",
    icon: "flash-outline" as const,
    action: "hall" as const,
    tint: "#4A74F5",
    soft: "#E8EEFE",
  },
  {
    key: "nearby",
    label: "附近货源",
    icon: "navigate-outline" as const,
    action: "nearby" as const,
    tint: "#0EA5E9",
    soft: "#E0F2FE",
  },
  {
    key: "ftl",
    label: "整车专线",
    icon: "bus-outline" as const,
    action: "ftl" as const,
    tint: "#F59E0B",
    soft: "#FFF7ED",
  },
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
    } catch {
      setList([])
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
      if (action.action === "hall") {
        goHall({ mode: "all", title: "抢单大厅" })
        return
      }
      if (action.action === "nearby") {
        goHall({ mode: "nearby", title: "附近货源" })
        return
      }
      goHall({ mode: "all", transportType: "ftl", title: "整车专线" })
    },
    [goHall],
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
              <Pressable onPress={() => onSoon("定位")} style={styles.locationChip} hitSlop={6}>
                <Ionicons name="location" size={s(13)} color={colors.textInverse} />
                <Text style={styles.locationText}>{NEARBY_CITY}</Text>
                <Ionicons name="chevron-down" size={s(12)} color="rgba(255,255,255,0.9)" />
              </Pressable>
              <Text style={styles.hello}>你好，{userName ?? "司机师傅"}</Text>
            </View>
            <Pressable
              onPress={goMessage}
              style={({ pressed }) => [styles.msgBtn, pressed && styles.pressed]}
              hitSlop={8}
            >
              <Ionicons name="notifications-outline" size={s(20)} color={colors.textInverse} />
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.actionsCard}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => onQuickAction(action)}
              style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.soft }]}>
                <Ionicons name={action.icon} size={s(20)} color={action.tint} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>附近货源</Text>
          </View>
          <Pressable
            onPress={() => goHall({ mode: "nearby", title: "附近货源" })}
            hitSlop={8}
            style={({ pressed }) => [styles.moreChip, pressed && styles.pressed]}
          >
            <Text style={styles.sectionHint}>更多</Text>
            <Ionicons name="chevron-forward" size={s(13)} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        style={styles.list}
        data={loading && list.length === 0 ? [] : list}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        scrollEventThrottle={16}
        initialNumToRender={NEARBY_PREVIEW_SIZE}
      />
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
  list: {
    flex: 1,
  },
  listContent: {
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
    paddingBottom: spacing.xl,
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
  locationChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: s(3),
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: s(8),
  },
  locationText: {
    fontSize: ms(12),
    color: colors.textInverse,
    fontWeight: "600",
  },
  hello: {
    ...typography.heading,
    color: colors.textInverse,
    fontSize: ms(22),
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
  actionsCard: {
    marginTop: -spacing.md,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    flexDirection: "row",
    justifyContent: "space-between",
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: s(4) },
    elevation: 3,
  },
  actionItem: {
    flex: 1,
    alignItems: "center",
    gap: s(6),
  },
  actionIcon: {
    width: s(42),
    height: s(42),
    borderRadius: s(14),
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    fontSize: ms(12),
    fontWeight: "600",
    color: colors.textSecondary,
  },
  sectionHeader: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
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
  sectionHint: {
    fontSize: ms(12),
    fontWeight: "600",
    color: colors.primary,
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
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  emptyLinkText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: colors.primary,
  },
})
