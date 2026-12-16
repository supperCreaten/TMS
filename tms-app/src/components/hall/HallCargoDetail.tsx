import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { HallCargoItem } from "../../api/hall"
import {
  CargoLines,
  DetailField,
  DetailMetrics,
  DetailPanel,
  RouteHero,
  displayText,
  quoteText,
  settleLabel,
  transportLabel,
  weightText,
} from "../detail"
import { colors, radius, spacing, s, ms } from "../../theme"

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
  const transport = transportLabel(detail?.transportType, detail?.transportTypeText)
  const settle = settleLabel(detail?.grabSettleType)
  const weight = weightText(detail?.totalWeight) ?? "—"
  const mileage = detail?.estimatedMileage

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: (bottomInset ?? 0) + s(96) }]}
        showsVerticalScrollIndicator={false}
      >
        <RouteHero
          originText={detail?.originText}
          destinationText={detail?.destinationText}
          originAddress={detail?.senderAddress}
          destinationAddress={detail?.receiverAddress}
        />

        <DetailPanel title="货源概要">
          <DetailMetrics
            items={[
              { label: "运输类型", value: transport === "—" ? "货源" : transport },
              { label: "结算方式", value: settle },
              {
                label: "预计里程",
                value: mileage != null && mileage !== "" ? `${mileage} km` : "—",
              },
              { label: "总重量", value: weight },
            ]}
          />
        </DetailPanel>

        <DetailPanel title="货物信息">
          <CargoLines
            cargoList={detail?.cargoList}
            summaryName={detail?.cargoName}
            totalQuantity={detail?.totalQuantity}
            totalWeight={detail?.totalWeight}
          />
        </DetailPanel>

        <DetailPanel title="装卸信息">
          <DetailField icon="person-outline" label="发货人" value={displayText(detail?.senderName)} />
          <DetailField icon="call-outline" label="发货电话" value={displayText(detail?.senderPhone)} />
          <DetailField
            icon="location-outline"
            label="装货地址"
            value={displayText(detail?.senderAddress)}
          />
          <DetailField icon="person-outline" label="收货人" value={displayText(detail?.receiverName)} />
          <DetailField icon="call-outline" label="收货电话" value={displayText(detail?.receiverPhone)} />
          <DetailField
            icon="flag-outline"
            label="卸货地址"
            value={displayText(detail?.receiverAddress)}
          />
        </DetailPanel>

        <DetailPanel title="时间与备注">
          <DetailField icon="time-outline" label="要求装货" value={displayText(detail?.loadTime)} />
          <DetailField
            icon="calendar-outline"
            label="期望送达"
            value={displayText(detail?.expectArriveTime)}
          />
          <DetailField
            icon="megaphone-outline"
            label="发布时间"
            value={displayText(detail?.grabPublishTime)}
          />
          <DetailField
            icon="chatbubble-ellipses-outline"
            label="司机备注"
            value={displayText(detail?.driverRemark)}
          />
          <DetailField icon="document-text-outline" label="订单号" value={displayText(detail?.orderNo)} />
        </DetailPanel>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(bottomInset ?? 0, spacing.md) }]}>
        <View style={styles.bottomQuoteWrap}>
          <Text style={styles.bottomQuoteLabel}>司机报价</Text>
          <Text style={styles.bottomQuote}>{quoteText(detail?.grabQuote)}</Text>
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
