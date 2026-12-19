import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useState } from "react"
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getMyRelatedOrderDetail, getMyWaybillDetail } from "../../api/waybill"
import {
  CargoLines,
  DetailField,
  DetailMetrics,
  DetailPanel,
  DetailTimeline,
  RouteHero,
  displayText,
  settleLabel,
  transportLabel,
  weightText,
} from "../../components/detail"
import {
  getWaybillStatusColor,
  getWaybillStatusLabel,
  WaybillDetail,
  WaybillOrderInfo,
  WaybillStackParamList,
} from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"

type Props = NativeStackScreenProps<WaybillStackParamList, "WaybillDetail">

export function WaybillDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { waybillId, waybillNo } = route.params ?? {}
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<WaybillDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [headerNo, setHeaderNo] = useState(waybillNo)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyWaybillDetail(waybillId)
      let order: WaybillOrderInfo | undefined
      if (data?.orderId != null) {
        try {
          order = (await getMyRelatedOrderDetail(data.orderId)) ?? undefined
        } catch {
          order = undefined
        }
      }
      setDetail(data ? { ...data, order } : null)
      if (data?.waybillNo) setHeaderNo(data.waybillNo)
    } catch (err) {
      setDetail(null)
      setError(err instanceof Error ? err.message : "加载失败，请重试")
    } finally {
      setLoading(false)
    }
  }, [waybillId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const order = detail?.order
  const statusColor = getWaybillStatusColor(detail?.waybillStatus)
  const statusLabel = getWaybillStatusLabel(detail?.waybillStatus, detail?.waybillStatusText)
  const displayNo = displayText(detail?.waybillNo ?? headerNo)
  const mileage = order?.estimatedMileage
  const weight = weightText(detail?.cargoWeight) ?? "—"
  const transport = transportLabel(order?.transportType, order?.transportTypeText)

  const callPhone = (phone?: string) => {
    if (!phone) return
    void Linking.openURL(`tel:${phone}`)
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.navBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
        >
          <Ionicons name="chevron-back" size={s(24)} color={colors.text} />
        </Pressable>
        <Text style={styles.navTitle}>运单详情</Text>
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
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
          showsVerticalScrollIndicator={false}
        >
          <RouteHero
            originText={order?.originText}
            destinationText={order?.destinationText}
            originAddress={order?.senderAddress}
            destinationAddress={order?.receiverAddress}
            header={
              <View style={styles.heroHeader}>
                <View style={styles.heroTop}>
                  <View style={styles.heroIdentity}>
                    <View style={[styles.heroBadge, { backgroundColor: `${statusColor}1A` }]}>
                      <Ionicons name="document-text" size={s(20)} color={statusColor} />
                    </View>
                    <View style={styles.heroTitles}>
                      <Text style={styles.heroNo} numberOfLines={1}>
                        {displayNo}
                      </Text>
                      <Text style={styles.heroSub}>运单信息</Text>
                    </View>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
                  </View>
                </View>
                <View style={styles.orderRow}>
                  <Ionicons name="link-outline" size={s(14)} color={colors.textMuted} />
                  <Text style={styles.orderLabel}>关联订单</Text>
                  <Text style={styles.orderNo} numberOfLines={1}>
                    {displayText(detail?.orderNo ?? order?.orderNo)}
                  </Text>
                </View>
              </View>
            }
          />

          <DetailPanel title="运单概要">
            <DetailMetrics
              items={[
                { label: "运输类型", value: transport },
                {
                  label: "预计里程",
                  value: mileage != null && mileage !== "" ? `${mileage} km` : "—",
                },
                { label: "货物重量", value: weight },
                {
                  label: "运输时限",
                  value:
                    detail?.transportLimitHours != null && detail?.transportLimitHours !== ""
                      ? `${detail.transportLimitHours} 小时`
                      : "—",
                },
              ]}
            />
          </DetailPanel>

          <DetailPanel title="货物信息">
            <CargoLines
              cargoList={detail?.cargoList}
              summaryName={detail?.cargoName}
              totalQuantity={detail?.cargoQuantity}
              totalWeight={detail?.cargoWeight}
            />
          </DetailPanel>

          <DetailPanel title="装卸信息">
            <DetailField
              icon="person-outline"
              label="发货人"
              value={displayText(order?.senderName)}
            />
            <DetailField
              icon="call-outline"
              label="发货电话"
              value={displayText(order?.senderPhone)}
              onPress={() => callPhone(order?.senderPhone)}
            />
            <DetailField
              icon="location-outline"
              label="装货地址"
              value={displayText(order?.senderAddress)}
            />
            <DetailField
              icon="person-outline"
              label="收货人"
              value={displayText(order?.receiverName)}
            />
            <DetailField
              icon="call-outline"
              label="收货电话"
              value={displayText(order?.receiverPhone)}
              onPress={() => callPhone(order?.receiverPhone)}
            />
            <DetailField
              icon="flag-outline"
              label="卸货地址"
              value={displayText(order?.receiverAddress)}
            />
          </DetailPanel>

          <DetailPanel title="运力信息">
            <DetailField
              icon="person-outline"
              label="司机"
              value={displayText(detail?.driverName)}
            />
            <DetailField
              icon="call-outline"
              label="司机电话"
              value={displayText(detail?.driverPhone)}
              onPress={() => callPhone(detail?.driverPhone)}
            />
            <DetailField
              icon="car-outline"
              label="车牌号"
              value={displayText(detail?.plateNo)}
            />
            {order?.customerName ? (
              <DetailField
                icon="business-outline"
                label="客户"
                value={displayText(order.customerName)}
              />
            ) : null}
          </DetailPanel>

          <DetailPanel title="运输节点">
            <DetailTimeline
              items={[
                {
                  label: "要求装货",
                  value: displayText(order?.loadTime),
                  done: !!order?.loadTime,
                },
                {
                  label: "期望送达",
                  value: displayText(order?.expectArriveTime),
                  done: !!order?.expectArriveTime,
                },
                {
                  label: "创建时间",
                  value: displayText(detail?.createTime),
                  done: !!detail?.createTime,
                },
                {
                  label: "实际发车",
                  value: displayText(detail?.actualShipTime),
                  done: !!detail?.actualShipTime,
                },
                {
                  label: "实际签收",
                  value: displayText(detail?.actualReceiveTime),
                  done: !!detail?.actualReceiveTime,
                },
              ]}
            />
          </DetailPanel>

          <DetailPanel title="其他信息">
            <DetailField
              icon="cash-outline"
              label="结算方式"
              value={settleLabel(order?.grabSettleType)}
            />
            <DetailField
              icon="pricetag-outline"
              label="司机报价"
              value={
                order?.grabQuote != null && order?.grabQuote !== ""
                  ? `${order.grabQuote} 元/趟`
                  : "—"
              }
            />
            <DetailField
              icon="chatbubble-ellipses-outline"
              label="司机备注"
              value={displayText(order?.driverRemark)}
            />
            <DetailField
              icon="document-text-outline"
              label="运单备注"
              value={displayText(detail?.remark)}
            />
            <DetailField
              icon="create-outline"
              label="订单备注"
              value={displayText(order?.remark)}
            />
          </DetailPanel>
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  navBar: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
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
  backBtnPressed: {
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
  stateWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  stateText: {
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  retryBtn: {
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
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  heroHeader: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  heroIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heroBadge: {
    width: s(44),
    height: s(44),
    borderRadius: s(14),
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitles: {
    flex: 1,
  },
  heroNo: {
    fontSize: ms(17),
    fontWeight: "700",
    color: colors.text,
  },
  heroSub: {
    marginTop: s(2),
    fontSize: ms(12),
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
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6),
  },
  orderLabel: {
    fontSize: ms(13),
    color: colors.textMuted,
  },
  orderNo: {
    flex: 1,
    fontSize: ms(13),
    fontWeight: "600",
    color: colors.text,
  },
})
