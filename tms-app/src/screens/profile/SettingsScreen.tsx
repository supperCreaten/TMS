import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ProfileStackParamList } from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"

type Props = NativeStackScreenProps<ProfileStackParamList, "Settings">

const ITEMS = [
  { key: "profile", label: "基本资料", icon: "person-outline" as const, route: "EditProfile" as const },
  { key: "password", label: "修改密码", icon: "lock-closed-outline" as const, route: "ChangePassword" as const },
] as const

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()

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
        <Text style={styles.navTitle}>设置</Text>
        <View style={styles.navRight} />
      </View>

      <View style={styles.card}>
        {ITEMS.map((item, index) => (
          <Pressable
            key={item.key}
            onPress={() => navigation.navigate(item.route)}
            style={({ pressed }) => [
              styles.item,
              index < ITEMS.length - 1 && styles.border,
              pressed && styles.itemPressed,
            ]}
          >
            <View style={styles.left}>
              <Ionicons name={item.icon} size={s(20)} color={colors.textSecondary} />
              <Text style={styles.label}>{item.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={s(18)} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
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
    paddingHorizontal: spacing.md,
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
  pressed: {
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
  card: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  item: {
    height: s(54),
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemPressed: {
    backgroundColor: colors.backgroundSoft,
  },
  border: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  label: {
    fontSize: ms(15),
    color: colors.text,
  },
})
