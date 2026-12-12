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
import { getMyWaybillDetail } from "../../api/waybill"
import {
  getWaybillStatusColor,
  getWaybillStatusLabel,
  WaybillDetail,
  WaybillStackParamList,
} from "../../interface"
import { colors, radius, spacing, typography, s, ms } from "../../theme"

type Props = NativeStackScreenProps<WaybillStackParamList, "WaybillDetail">

function text(value: unknown) {
  if (value == null || value === "") return "—"
  return `${value}`
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
        {value !== "—" && unit ? <Text style={styles.metricUnit}> {unit}</Text> : null}
      </Text>
    </View>
  )
}

function Field({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  onPress?: () => void
}) {
  const empty = value === "—"
  const content = (
    <>
      <View style={styles.fieldIcon}>
        <Ionicons name={icon} size={s(16)} color={colors.primary} />
      </View>
      <View style={styles.fieldBody}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={[styles.fieldValue, empty && styles.fieldEmpty]} numberOfLines={2}>
          {value}
        </Text>
      </View>
      {onPress && !empty ? (
        <Ionicons name="chevron-forward" size={s(16)} color={colors.textMuted} />
      ) : null}
    </>
  )

  if (onPress && !empty) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}>
        {content}
      </Pressable>
    )
  }

  return <View style={styles.field}>{content}</View>
}

function TimelineItem({ label, value, done }: { label: string; value: string; done: boolean }) {
  return (
    <View style={styles.timelineItem}>
      <View style={[styles.timelineDot, done && styles.timelineDotDone]} />
      <View style={styles.timelineBody}>
        <Text style={styles.timelineLabel}>{label}</Text>
        <Text style={[styles.timelineValue, !done && styles.fieldEmpty]}>{value}</Text>
      </View>
    </View>
  )
}

export function WaybillDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { waybillId, waybillNo } = route.params
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<WaybillDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [headerNo, setHeaderNo] = useState(waybillNo)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyWaybillDetail(waybillId)
      setDetail(data ?? null)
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

  const statusColor = getWaybillStatusColor(detail?.waybillStatus)
  const statusLabel = getWaybillStatusLabel(detail?.waybillStatus, detail?.waybillStatusText)
  const displayNo = text(detail?.waybillNo ?? headerNo)
  const phone = detail?.driverPhone

  const callDriver = () => {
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
          <View style={[styles.hero, { borderLeftColor: statusColor }]}>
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
                {text(detail?.orderNo)}
              </Text>
            </View>

            <View style={styles.metrics}>
              <Metric label="货物数量" value={text(detail?.cargoQuantity)} />
              <Metric label="货物重量" value={text(detail?.cargoWeight)} unit="kg" />
              <Metric label="运输时限" value={text(detail?.transportLimitHours)} unit="小时" />
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>货物信息</Text>
            <View style={styles.cargoHead}>
              <View style={styles.cargoIcon}>
                <Ionicons name="cube" size={s(18)} color={colors.primary} />
              </View>
              <Text style={styles.cargoName} numberOfLines={2}>
                {text(detail?.cargoName)}
              </Text>
            </View>
            <View style={styles.cargoMetrics}>
              <View style={styles.cargoMetric}>
                <Text style={styles.cargoMetricLabel}>数量</Text>
                <Text style={styles.cargoMetricValue}>{text(detail?.cargoQuantity)}</Text>
              </View>
              <View style={styles.cargoMetric}>
                <Text style={styles.cargoMetricLabel}>重量</Text>
                <Text style={styles.cargoMetricValue}>
                  {detail?.cargoWeight == null || detail?.cargoWeight === ""
                    ? "—"
                    : `${detail.cargoWeight} kg`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>运力信息</Text>
            <View style={styles.fields}>
              <Field icon="person-outline" label="司机" value={text(detail?.driverName)} />
              <Field
                icon="call-outline"
                label="司机电话"
                value={text(detail?.driverPhone)}
                onPress={callDriver}
              />
              <Field icon="car-outline" label="车牌号" value={text(detail?.plateNo)} />
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>运输节点</Text>
            <View style={styles.timeline}>
              <TimelineItem
                label="创建时间"
                value={text(detail?.createTime)}
                done={!!detail?.createTime}
              />
              <TimelineItem
                label="实际发车"
                value={text(detail?.actualShipTime)}
                done={!!detail?.actualShipTime}
              />
              <TimelineItem
                label="实际签收"
                value={text(detail?.actualReceiveTime)}
                done={!!detail?.actualReceiveTime}
              />
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>备注</Text>
            <Text
              style={[
                styles.remark,
                (detail?.remark == null || detail?.remark === "") && styles.fieldEmpty,
              ]}
            >
              {text(detail?.remark)}
            </Text>
          </View>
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
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  hero: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderLeftWidth: 4,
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
    marginTop: spacing.lg,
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
  metrics: {
    marginTop: spacing.lg,
    flexDirection: "row",
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },
  metric: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: spacing.xs,
  },
  metricLabel: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  metricValue: {
    marginTop: s(6),
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  metricUnit: {
    fontSize: ms(12),
    fontWeight: "500",
    color: colors.textMuted,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  panelTitle: {
    ...typography.body,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  cargoHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cargoIcon: {
    width: s(36),
    height: s(36),
    borderRadius: s(10),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cargoName: {
    flex: 1,
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
    lineHeight: ms(22),
  },
  cargoMetrics: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  cargoMetric: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  cargoMetricLabel: {
    fontSize: ms(12),
    color: colors.textMuted,
    marginBottom: 4,
  },
  cargoMetricValue: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.text,
  },
  fields: {
    gap: spacing.sm,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  fieldPressed: {
    opacity: 0.7,
  },
  fieldIcon: {
    width: s(32),
    height: s(32),
    borderRadius: s(10),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldBody: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  fieldValue: {
    marginTop: s(2),
    fontSize: ms(14),
    color: colors.text,
    fontWeight: "500",
  },
  fieldEmpty: {
    color: colors.textMuted,
    fontWeight: "400",
  },
  timeline: {
    gap: spacing.md,
    paddingLeft: s(4),
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  timelineDot: {
    width: s(10),
    height: s(10),
    borderRadius: s(5),
    marginTop: s(5),
    backgroundColor: colors.border,
  },
  timelineDotDone: {
    backgroundColor: colors.primary,
  },
  timelineBody: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: ms(13),
    color: colors.textSecondary,
    fontWeight: "600",
  },
  timelineValue: {
    marginTop: s(4),
    fontSize: ms(14),
    color: colors.text,
  },
  remark: {
    fontSize: ms(14),
    lineHeight: ms(22),
    color: colors.text,
  },
})
