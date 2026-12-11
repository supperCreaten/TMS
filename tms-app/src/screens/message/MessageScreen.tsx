import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useMemo } from 'react';
import {
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, typography, s, ms } from '../../theme';
import { MessageItem } from '../../interface';

const MessageRow = memo(function MessageRow({ item }: { item: MessageItem }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        <Ionicons name="chatbubble-ellipses-outline" size={s(20)} color={colors.primary} />
        {item.unread ? <View style={styles.dot} /> : null}
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
        <Text style={styles.content} numberOfLines={2}>
          {item.content}
        </Text>
      </View>
    </View>
  );
});

export function MessageScreen() {
  const insets = useSafeAreaInsets();
  const data = useMemo<MessageItem[]>(() => [], []);

  const renderItem: ListRenderItem<MessageItem> = useCallback(
    ({ item }) => <MessageRow item={item} />,
    [],
  );

  const keyExtractor = useCallback((item: MessageItem) => item.id, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Text style={styles.pageTitle}>消息</Text>
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.empty}>暂无消息</Text>}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        windowSize={5}
        removeClippedSubviews
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageTitle: {
    ...typography.title,
    fontSize: ms(24),
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  empty: {
    textAlign: 'center',
    color: colors.textMuted,
    paddingVertical: spacing.xxxl,
    fontSize: ms(14),
  },
  row: {
    flexDirection: 'row',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  icon: {
    width: s(44),
    height: s(44),
    borderRadius: s(14),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: ms(15),
    fontWeight: '600',
    color: colors.text,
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
});
