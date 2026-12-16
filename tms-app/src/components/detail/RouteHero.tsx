import { ReactNode } from "react"
import { StyleSheet, Text, View, ViewStyle } from "react-native"
import { colors, radius, spacing, s, ms } from "../../theme"
import { displayText, regionLine } from "./detailDisplay"

export function RouteHero({
  originText,
  destinationText,
  originAddress,
  destinationAddress,
  header,
  style,
}: {
  originText?: string[]
  destinationText?: string[]
  originAddress?: string
  destinationAddress?: string
  header?: ReactNode
  style?: ViewStyle
}) {
  return (
    <View style={[styles.hero, style]}>
      {header}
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
              {regionLine(originText)}
            </Text>
          </View>
          <Text style={styles.routeAddr} numberOfLines={2}>
            {displayText(originAddress)}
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
              {regionLine(destinationText)}
            </Text>
          </View>
          <Text style={styles.routeAddr} numberOfLines={2}>
            {displayText(destinationAddress)}
          </Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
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
})
