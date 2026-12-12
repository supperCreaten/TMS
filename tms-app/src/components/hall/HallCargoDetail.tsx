import { Ionicons } from "@expo/vector-icons"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { HallCargoItem } from "../../api/hall"
import { colors, radius, spacing, s, ms } from "../../theme"
import {
  hallCargoTitle,
  hallQuoteText,
  hallRegionLine,
  hallSettleLabel,
  hallText,
  hallTransportLabel,
  hallWeightText,
} from "./hallDisplay"

function Field({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  const empty = value === "—"
  return (
    <View style={styles.field}>
      <View style={styles.fieldIcon}>
        <Ionicons name={icon} size={s(16)} color={colors.primary} />
      </View>
      <View style={styles.fieldBody}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={[styles.fieldValue, empty && styles.fieldEmpty]}>{value}</Text>
      </View>
    </View>
  )
}

/** 货源详情内容区（含底部抢单栏） */
export function HallCargoDetail({
  detail,
  grabbing,
  bottomInset = 0,
  onGrab,
}: {
  detail: HallCargoItem
  grabbing?: boolean
  bottomInset?: number
  onGrab: (item: HallCargoItem) => void
}) {
  const transportLabel = hallTransportLabel(detail)
  const settleLabel = hallSettleLabel(detail?.grabSettleType)
  const weightText = hallWeightText(detail?.totalWeight) ?? "—"
  const cargoTitle = hallCargoTitle(detail)
  const mileage = detail?.estimatedMileage
  const cargoList = detail?.cargoList ?? []

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: (bottomInset ?? 0) + s(96) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.routeNode}>
            <View style={styles.dotCol}>
              <View style={styles.dotWrap}>
                <View style={[styles.dot, styles.dotOrigin]} />
              </View>
              <View style={styles.vLine} />
            </View>
            <View style={styles.routeBody}>
              <View style={styles.routeTitleRow}>
                <Text style={styles.routeMark}>装</Text>
                <Text style={styles.routeCity} numberOfLines={1}>
                  {hallRegionLine(detail?.originText)}
                </Text>
              </View>
              <Text style={styles.routeAddr} numberOfLines={2}>
                {hallText(detail?.senderAddress)}
              </Text>
            </View>
          </View>

          <View style={styles.routeNodeLast}>
            <View style={[styles.dotWrap, styles.dotWrapLast]}>
              <View style={[styles.dot, styles.dotDest]} />
            </View>
            <View style={[styles.routeBody, styles.routeBodyLast]}>
              <View style={styles.routeTitleRow}>
                <Text style={[styles.routeMark, styles.routeMarkDest]}>卸</Text>
                <Text style={styles.routeCity} numberOfLines={1}>
                  {hallRegionLine(detail?.destinationText)}
                </Text>
              </View>
              <Text style={styles.routeAddr} numberOfLines={2}>
                {hallText(detail?.receiverAddress)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>货源概要</Text>
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>运输类型</Text>
              <Text style={styles.metricValue}>{transportLabel}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>结算方式</Text>
              <Text style={styles.metricValue}>{settleLabel}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>预计里程</Text>
              <Text style={styles.metricValue}>
                {mileage != null && mileage !== "" ? `${mileage} km` : "—"}
              </Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>总重量</Text>
              <Text style={styles.metricValue}>{weightText}</Text>
            </View>
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>货物信息</Text>
          <Text style={styles.cargoSummary}>
            {cargoTitle}
            {detail?.totalQuantity != null && detail?.totalQuantity !== ""
              ? `  ·  共${detail?.totalQuantity}`
              : ""}
            {weightText !== "—" ? `  ·  ${weightText}` : ""}
          </Text>
          {cargoList.length === 0 ? (
            <Text style={styles.cargoEmpty}>暂无货物明细</Text>
          ) : (
            cargoList.map((cargo, index) => {
              const qty =
                cargo?.quantity != null
                  ? `${cargo?.quantity}${cargo?.unitText ?? cargo?.unit ?? ""}`
                  : "—"
              const weight = cargo?.weight != null ? `${cargo?.weight}kg` : "—"
              const typeText = hallText(cargo?.cargoTypeText ?? cargo?.cargoType)
              return (
                <View key={`${cargo?.cargoId ?? index}`} style={styles.cargoCard}>
                  <Text style={styles.cargoLineTitle} numberOfLines={1}>
                    {cargo?.cargoName ?? `货物${index + 1}`}
                  </Text>
                  <View style={styles.cargoGrid}>
                    <View style={styles.cargoCell}>
                      <Text style={styles.cargoCellLabel}>类型</Text>
                      <Text style={styles.cargoCellValue} numberOfLines={1}>
                        {typeText}
                      </Text>
                    </View>
                    <View style={styles.cargoCell}>
                      <Text style={styles.cargoCellLabel}>数量</Text>
                      <Text style={styles.cargoCellValue} numberOfLines={1}>
                        {qty}
                      </Text>
                    </View>
                    <View style={styles.cargoCell}>
                      <Text style={styles.cargoCellLabel}>重量</Text>
                      <Text style={styles.cargoCellValue} numberOfLines={1}>
                        {weight}
                      </Text>
                    </View>
                    <View style={styles.cargoCell}>
                      <Text style={styles.cargoCellLabel}>车型</Text>
                      <Text style={styles.cargoCellValue} numberOfLines={1}>
                        {cargo?.reqVehicleType ?? "—"}
                      </Text>
                    </View>
                  </View>
                  {cargo?.reqVehicleLength ? (
                    <Text style={styles.cargoLength}>车长 {cargo?.reqVehicleLength}</Text>
                  ) : null}
                </View>
              )
            })
          )}
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>装卸信息</Text>
          <Field icon="person-outline" label="发货人" value={hallText(detail?.senderName)} />
          <Field icon="call-outline" label="发货电话" value={hallText(detail?.senderPhone)} />
          <Field icon="location-outline" label="装货地址" value={hallText(detail?.senderAddress)} />
          <Field icon="person-outline" label="收货人" value={hallText(detail?.receiverName)} />
          <Field icon="call-outline" label="收货电话" value={hallText(detail?.receiverPhone)} />
          <Field icon="flag-outline" label="卸货地址" value={hallText(detail?.receiverAddress)} />
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>时间与备注</Text>
          <Field icon="time-outline" label="要求装货" value={hallText(detail?.loadTime)} />
          <Field icon="calendar-outline" label="期望送达" value={hallText(detail?.expectArriveTime)} />
          <Field icon="megaphone-outline" label="发布时间" value={hallText(detail?.grabPublishTime)} />
          <Field
            icon="chatbubble-ellipses-outline"
            label="司机备注"
            value={hallText(detail?.driverRemark)}
          />
          <Field icon="document-text-outline" label="订单号" value={hallText(detail?.orderNo)} />
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(bottomInset ?? 0, spacing.md) }]}>
        <View style={styles.bottomQuoteWrap}>
          <Text style={styles.bottomQuoteLabel}>司机报价</Text>
          <Text style={styles.bottomQuote}>{hallQuoteText(detail?.grabQuote)}</Text>
        </View>
        <Pressable
          disabled={grabbing}
          onPress={() => onGrab(detail)}
          style={({ pressed }) => [styles.grabBtn, (pressed || grabbing) && styles.pressed]}
        >
          {grabbing ? (
            <ActivityIndicator color={colors.textInverse} />
          ) : (
            <Text style={styles.grabBtnText}>立即抢单</Text>
          )}
        </Pressable>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  routeNode: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  routeNodeLast: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  dotCol: {
    width: s(16),
    alignItems: "center",
    marginRight: spacing.sm,
  },
  dotWrap: {
    width: s(16),
    height: s(20),
    alignItems: "center",
    justifyContent: "center",
  },
  dotWrapLast: {
    marginRight: spacing.sm,
  },
  vLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    borderRadius: 1,
    alignSelf: "center",
  },
  dot: {
    width: s(8),
    height: s(8),
    borderRadius: s(4),
  },
  dotOrigin: { backgroundColor: colors.primary },
  dotDest: { backgroundColor: colors.danger },
  routeBody: { flex: 1, minWidth: 0, paddingBottom: spacing.lg, gap: spacing.xs },
  routeBodyLast: { paddingBottom: 0 },
  routeTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  routeMark: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: s(4),
    overflow: "hidden",
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: ms(11),
    fontWeight: "700",
  },
  routeMarkDest: { backgroundColor: "#FDECEC", color: colors.danger },
  routeCity: { flex: 1, fontSize: ms(15), fontWeight: "700", color: colors.text },
  routeAddr: { fontSize: ms(13), color: colors.textSecondary, lineHeight: ms(19) },
  panel: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  panelTitle: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metric: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  metricLabel: { fontSize: ms(11), color: colors.textMuted, marginBottom: 4 },
  metricValue: { fontSize: ms(14), fontWeight: "600", color: colors.text },
  field: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingVertical: 4,
  },
  fieldIcon: {
    width: s(28),
    height: s(28),
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldBody: { flex: 1, minWidth: 0 },
  fieldLabel: { fontSize: ms(12), color: colors.textMuted },
  fieldValue: { marginTop: 2, fontSize: ms(14), color: colors.text, lineHeight: ms(20) },
  fieldEmpty: { color: colors.textMuted },
  cargoSummary: {
    fontSize: ms(13),
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  cargoEmpty: { fontSize: ms(13), color: colors.textMuted, paddingVertical: spacing.sm },
  cargoCard: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSoft,
    gap: spacing.sm,
  },
  cargoLineTitle: { fontSize: ms(15), fontWeight: "700", color: colors.text },
  cargoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  cargoCell: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  cargoCellLabel: { fontSize: ms(11), color: colors.textMuted, marginBottom: 2 },
  cargoCellValue: { fontSize: ms(13), fontWeight: "600", color: colors.text },
  cargoLength: { fontSize: ms(12), color: colors.textSecondary },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  bottomQuoteWrap: { flex: 1 },
  bottomQuoteLabel: { fontSize: ms(11), color: colors.textMuted },
  bottomQuote: { fontSize: ms(18), fontWeight: "700", color: colors.danger },
  grabBtn: {
    minWidth: s(132),
    height: s(44),
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  grabBtnText: { color: colors.textInverse, fontSize: ms(15), fontWeight: "700" },
})
