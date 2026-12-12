import { Ionicons } from "@expo/vector-icons"
import { useFocusEffect } from "@react-navigation/native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { memo, useCallback, useRef, useState } from "react"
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
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { queryMyMessages, readAllMyMessages } from "../../api/message"
import { ListLoadFooter } from "../../components/ListLoadFooter/ListLoadFooter"
import { MessageItem, MessageStackParamList } from "../../interface"
import { colors, spacing, typography, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

const PAGE_SIZE = 20

type Props = NativeStackScreenProps<MessageStackParamList, "MessageList">

function formatMessageTime(value?: string) {
  if (!value) return ""
  const d = new Date(value.replace(/-/g, "/"))
  if (d.getTime() !== d.getTime()) return value
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  const hh = `${d.getHours()}`.padStart(2, "0")
  const mm = `${d.getMinutes()}`.padStart(2, "0")
  if (sameDay) return `${hh}:${mm}`
  const month = d.getMonth() + 1
  const day = d.getDate()
  if (d.getFullYear() === now.getFullYear()) return `${month}/${day} ${hh}:${mm}`
  return `${d.getFullYear()}/${month}/${day}`
}

function isUnread(item: MessageItem) {
  if (typeof item.unread === "boolean") return item.unread
  return item.readFlag === "0" || item.readFlag == null
}

function msgTypeIcon(msgType?: string): keyof typeof Ionicons.glyphMap {
  if (msgType === "order") return "cube-outline"
  if (msgType === "waybill") return "navigate-outline"
  return "chatbubble-ellipses-outline"
}

const MessageRow = memo(function MessageRow({
  item,
  onPress,
}: {
  item: MessageItem
  onPress: (item: MessageItem) => void
}) {
  const unread = isUnread(item)
  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.icon}>
        <Ionicons name={msgTypeIcon(item.msgType)} size={s(20)} color={colors.primary} />
        {unread ? <View style={styles.dot} /> : null}
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={[styles.title, unread && styles.titleUnread]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.time}>{formatMessageTime(item.createTime) || item.time || ""}</Text>
        </View>
        <Text style={styles.content} numberOfLines={2}>
          {item.content}
        </Text>
      </View>
    </Pressable>
  )
})

export function MessageScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [data, setData] = useState<MessageItem[]>([])
  const [pageNum, setPageNum] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [readingAll, setReadingAll] = useState(false)
  const loadingMoreRef = useRef(false)
  const hasLoadedRef = useRef(false)

  const resolveHasMore = (loaded: number, pageTotal: number | undefined, pageRows: number) => {
    if (pageTotal != null) return loaded < pageTotal
    return pageRows >= PAGE_SIZE
  }

  const fetchList = useCallback(async (options?: { silent?: boolean; page?: number; append?: boolean }) => {
    const page = options?.page ?? 1
    const append = options?.append === true
    if (append) {
      if (loadingMoreRef.current) return
      loadingMoreRef.current = true
      setLoadingMore(true)
    } else if (!options?.silent) {
      setLoading(true)
    }
    setError(null)
    try {
      const result = await queryMyMessages({ pageNum: page, pageSize: PAGE_SIZE })
      const rows = (result?.rows ?? []).map((row) => ({
        ...row,
        id: `${row.messageId}`,
        unread: isUnread(row),
      }))
      const pageTotal = result?.total
      setPageNum(page)
      setData((prev) => {
        const next = append ? [...prev, ...rows] : rows
        setHasMore(resolveHasMore(next.length, pageTotal, rows.length))
        return next
      })
      hasLoadedRef.current = true
    } catch (err) {
      if (!append) {
        setData([])
        setHasMore(false)
      }
      setError(err instanceof Error ? err.message : "加载失败，请重试")
    } finally {
      setLoading(false)
      setRefreshing(false)
      setLoadingMore(false)
      loadingMoreRef.current = false
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void fetchList({ page: 1, silent: hasLoadedRef.current })
    }, [fetchList]),
  )

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void fetchList({ silent: true, page: 1 })
  }, [fetchList])

  const onEndReached = useCallback(() => {
    if (!hasMore || loading || loadingMore || refreshing || data.length === 0) return
    void fetchList({ silent: true, page: pageNum + 1, append: true })
  }, [data.length, fetchList, hasMore, loading, loadingMore, pageNum, refreshing])

  const onPressItem = useCallback(
    (item: MessageItem) => {
      navigation.navigate("MessageDetail", {
        messageId: item.messageId,
        title: item.title,
      })
    },
    [navigation],
  )

  const onReadAll = useCallback(async () => {
    if (readingAll) return
    const hasUnread = data.some(isUnread)
    if (!hasUnread) {
      showSuccess("没有未读消息")
      return
    }
    setReadingAll(true)
    try {
      await readAllMyMessages()
      showSuccess("已全部标为已读")
      await fetchList({ silent: true, page: 1 })
    } catch (err) {
      showError(err instanceof Error ? err.message : "操作失败")
    } finally {
      setReadingAll(false)
    }
  }, [data, fetchList, readingAll])

  const renderItem: ListRenderItem<MessageItem> = useCallback(
    ({ item }) => <MessageRow item={item} onPress={onPressItem} />,
    [onPressItem],
  )

  const keyExtractor = useCallback((item: MessageItem) => `${item.messageId}`, [])

  const ListEmpty = (
    <View style={styles.emptyWrap}>
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : error ? (
        <>
          <Text style={styles.empty}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void fetchList({ page: 1 })}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </>
      ) : (
        <Text style={styles.empty}>暂无消息</Text>
      )}
    </View>
  )

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>消息</Text>
        <Pressable
          onPress={() => void onReadAll()}
          hitSlop={8}
          style={({ pressed }) => [styles.readAllBtn, pressed && styles.readAllPressed]}
        >
          <Text style={styles.readAllText}>{readingAll ? "处理中…" : "全部已读"}</Text>
        </Pressable>
      </View>
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={
          data.length > 0 ? (
            <ListLoadFooter loadingMore={loadingMore} hasMore={hasMore} listLength={data.length} />
          ) : undefined
        }
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        showsVerticalScrollIndicator={false}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        initialNumToRender={10}
        windowSize={5}
        removeClippedSubviews
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    ...typography.title,
    fontSize: ms(24),
  },
  readAllBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  readAllPressed: {
    opacity: 0.7,
  },
  readAllText: {
    fontSize: ms(13),
    color: colors.primary,
    fontWeight: "600",
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  emptyWrap: {
    paddingVertical: spacing.xxxl,
    alignItems: "center",
    gap: spacing.md,
  },
  empty: {
    textAlign: "center",
    color: colors.textMuted,
    fontSize: ms(14),
  },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
  },
  retryText: {
    color: colors.primary,
    fontSize: ms(13),
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  rowPressed: {
    opacity: 0.75,
  },
  icon: {
    width: s(44),
    height: s(44),
    borderRadius: s(14),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    top: s(8),
    right: s(8),
    width: s(8),
    height: s(8),
    borderRadius: s(4),
    backgroundColor: colors.danger,
  },
  body: {
    flex: 1,
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: ms(15),
    fontWeight: "500",
    color: colors.text,
  },
  titleUnread: {
    fontWeight: "700",
  },
  time: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  content: {
    marginTop: s(4),
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
  sep: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: s(56),
  },
})
