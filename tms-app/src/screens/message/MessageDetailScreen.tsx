import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useState } from "react"
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getMyMessageDetail } from "../../api/message"
import { MessageDetail, MessageStackParamList } from "../../interface"
import { colors, radius, spacing, typography, s, ms } from "../../theme"

type Props = NativeStackScreenProps<MessageStackParamList, "MessageDetail">

function formatTime(value?: string) {
  if (!value) return "—"
  const d = new Date(value.replace(/-/g, "/"))
  if (d.getTime() !== d.getTime()) return value
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, "0")
  const day = `${d.getDate()}`.padStart(2, "0")
  const hh = `${d.getHours()}`.padStart(2, "0")
  const mm = `${d.getMinutes()}`.padStart(2, "0")
  return `${y}-${m}-${day} ${hh}:${mm}`
}

function typeLabel(msgType?: string) {
  if (msgType === "order") return "订单通知"
  if (msgType === "waybill") return "运单通知"
  return "系统通知"
}

export function MessageDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { messageId, title } = route.params
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<MessageDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyMessageDetail(messageId)
      setDetail(data ?? null)
    } catch (err) {
      setDetail(null)
      setError(err instanceof Error ? err.message : "加载失败，请重试")
    } finally {
      setLoading(false)
    }
  }, [messageId])

  useEffect(() => {
    void load()
  }, [load])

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
        <Text style={styles.navTitle} numberOfLines={1}>
          消息详情
        </Text>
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
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>{detail?.title || title || "消息"}</Text>
          <View style={styles.metaRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{typeLabel(detail?.msgType)}</Text>
            </View>
            <Text style={styles.time}>{formatTime(detail?.createTime)}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.body}>{detail?.content || "—"}</Text>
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
    color: colors.textSecondary,
    fontSize: ms(14),
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
  },
  retryText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: ms(13),
  },
  content: {
    padding: spacing.lg,
  },
  title: {
    ...typography.title,
    fontSize: ms(22),
    lineHeight: ms(30),
  },
  metaRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  tag: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: s(2),
  },
  tagText: {
    color: colors.primary,
    fontSize: ms(12),
    fontWeight: "600",
  },
  time: {
    color: colors.textMuted,
    fontSize: ms(12),
  },
  card: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
  },
  body: {
    fontSize: ms(15),
    lineHeight: ms(24),
    color: colors.text,
  },
})
