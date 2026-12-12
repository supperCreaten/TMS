import { Ionicons } from "@expo/vector-icons"
import { memo } from "react"
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native"
import { HallCargoItem } from "../../api/hall"
import { colors, radius, spacing, s, ms } from "../../theme"
import { hallCargoTitle, hallLoadText, hallRouteLabel, hallWeightText } from "./hallDisplay"

/** 货源大厅列表卡片（首页预览 / 抢单大厅共用） */
export const HallCargoCard = memo(function HallCargoCard({
  item,
  grabbing,
  onPress,
  onGrab,
}: {
  item: HallCargoItem
  grabbing?: boolean
  onPress: (item: HallCargoItem) => void
  onGrab: (item: HallCargoItem) => void
}) {
  const hasQuote = item?.grabQuote != null && item?.grabQuote !== ""
  const publishHM = item?.grabPublishTime?.slice(11, 16)
  const weightText = hallWeightText(item?.totalWeight)
  const cargoTitle = hallCargoTitle(item)
  const loadText = hallLoadText(item?.loadTime)
  const vehicleLength = item?.reqVehicleLength ?? ""
  const vehicleType = item?.reqVehicleType ?? ""
  const mileage = item?.estimatedMileage

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <Text style={styles.orderNo} numberOfLines={1}>
          {item?.orderNo ?? `货源${item?.orderId}`}
        </Text>
        <View style={styles.quote}>
          {hasQuote ? (
            <>
              <Text style={styles.quoteNum}>{`${item?.grabQuote}`}</Text>
              <Text style={styles.quoteUnit}> 元/趟</Text>
            </>
          ) : (
            <Text style={styles.quoteNum}>议价</Text>
          )}
        </View>
      </View>

      <View style={styles.routeRow}>
        <Text style={styles.city} numberOfLines={1}>
          {hallRouteLabel(item?.originText)}
        </Text>
        <Text style={styles.arrow}>——&gt;</Text>
        <Text style={[styles.city, styles.cityEnd]} numberOfLines={1}>
          {hallRouteLabel(item?.destinationText)}
        </Text>
        <View style={styles.sideMeta}>
          {publishHM ? <Text style={styles.sideMetaText}>{publishHM}发布</Text> : null}
          {mileage != null && mileage !== "" ? (
            <Text style={styles.sideMetaText}>约{mileage}km</Text>
          ) : null}
        </View>
      </View>

      {(vehicleLength || vehicleType) && (
        <View style={styles.tags}>
          {vehicleLength ? (
            <View style={[styles.tag, styles.tagPrimary]}>
              <Text style={styles.tagPrimaryText}>{vehicleLength}</Text>
            </View>
          ) : null}
          {vehicleType ? (
            <View style={[styles.tag, styles.tagWarn]}>
              <Text style={styles.tagWarnText}>{vehicleType}</Text>
            </View>
          ) : null}
        </View>
      )}

      <View style={styles.info}>
        <View style={styles.infoLine}>
          <Ionicons name="time-outline" size={s(14)} color={colors.textMuted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {loadText}
          </Text>
        </View>
        <View style={styles.infoLine}>
          <Ionicons name="cube-outline" size={s(14)} color={colors.textMuted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {cargoTitle}
            {weightText ? `  |  ${weightText}` : ""}
          </Text>
        </View>
      </View>

      <Pressable
        disabled={grabbing}
        onPress={(e) => {
          e?.stopPropagation?.()
          onGrab(item)
        }}
        style={({ pressed }) => [styles.btn, (pressed || grabbing) && styles.pressed]}
      >
        {grabbing ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={styles.btnText}>立即抢单</Text>
        )}
      </Pressable>
    </Pressable>
  )
})

const styles = StyleSheet.create({
  pressed: { opacity: 0.9 },
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  orderNo: {
    flex: 1,
    marginRight: spacing.md,
    fontSize: ms(13),
    color: colors.primary,
    fontWeight: "600",
  },
  quote: { flexDirection: "row", alignItems: "baseline" },
  quoteNum: { fontSize: ms(22), fontWeight: "700", color: colors.danger },
  quoteUnit: { fontSize: ms(12), color: colors.danger, fontWeight: "600" },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  city: {
    maxWidth: "34%",
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  cityEnd: { textAlign: "right" },
  arrow: {
    marginHorizontal: spacing.sm,
    fontSize: ms(12),
    color: colors.primary,
    fontWeight: "600",
  },
  sideMeta: {
    marginLeft: "auto",
    alignItems: "flex-end",
    paddingLeft: spacing.sm,
  },
  sideMetaText: { fontSize: ms(11), color: colors.textMuted, lineHeight: ms(15) },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: s(4),
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  tagPrimary: { borderColor: colors.primary },
  tagPrimaryText: { fontSize: ms(11), color: colors.primary, fontWeight: "600" },
  tagWarn: { borderColor: "#F0A020" },
  tagWarnText: { fontSize: ms(11), color: "#D48806", fontWeight: "600" },
  info: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  infoLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  infoText: { flex: 1, fontSize: ms(13), color: colors.textSecondary },
  btn: {
    height: s(40),
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: colors.textInverse, fontSize: ms(15), fontWeight: "700" },
})
