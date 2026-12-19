import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getHallOrderDetail, HallCargoItem } from "../../api/hall"
import { HallCargoDetail } from "../../components/hall"
import { useHallGrab } from "../../hooks/useHallGrab"
import { HomeStackParamList } from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"

type Props = NativeStackScreenProps<HomeStackParamList, "HallDetail">

export function HallDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { orderId } = route.params ?? {}
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<HallCargoItem | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getHallOrderDetail(orderId)
      setDetail(data ?? null)
    } catch (err) {
      setDetail(null)
      setError(err instanceof Error ? (err?.message ?? "加载失败，请重试") : "加载失败，请重试")
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const goCert = useCallback(() => {
    navigation.getParent()?.navigate("Profile", { screen: "Cert" })
  }, [navigation])

  const goWaybill = useCallback(() => {
    navigation.getParent()?.navigate("Waybill")
  }, [navigation])

  const { grabbingId, onGrab } = useHallGrab({
    onNeedCert: goCert,
    onSuccess: () => {
      goWaybill()
    },
    onFailRefresh: () => {
      void loadDetail()
    },
  })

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
        <Text style={styles.navTitle}>货源详情</Text>
        <View style={styles.navRight} />
      </View>

      {loading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>正在加载...</Text>
        </View>
      ) : error ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void loadDetail()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      ) : detail ? (
        <HallCargoDetail
          detail={detail}
          grabbing={grabbingId === `${orderId ?? ""}`}
          bottomInset={insets?.bottom ?? 0}
          onGrab={(item) => {
            void onGrab(item)
          }}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundSoft },
  pressed: { opacity: 0.75 },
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
  stateWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md },
  stateText: { fontSize: ms(14), color: colors.textMuted },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  retryText: { color: colors.textInverse, fontWeight: "600" },
})
