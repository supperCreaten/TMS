import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { memo, useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, s, ms } from '../theme';
import { MainTabParamList } from '../interface';
import { useBadgeStore } from '../store/badgeStore';

type TabMeta = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconOutline: keyof typeof Ionicons.glyphMap;
};

const TAB_META: Record<keyof MainTabParamList, TabMeta> = {
  Home: { label: '首页', icon: 'home', iconOutline: 'home-outline' },
  Waybill: {
    label: '运单',
    icon: 'document-text',
    iconOutline: 'document-text-outline',
  },
  Message: {
    label: '消息',
    icon: 'chatbubble-ellipses',
    iconOutline: 'chatbubble-ellipses-outline',
  },
  Profile: { label: '我的', icon: 'person', iconOutline: 'person-outline' },
};

type TabButtonProps = {
  routeKey: string;
  routeName: keyof MainTabParamList;
  focused: boolean;
  badge: number;
  onPress: () => void;
  onLongPress: () => void;
};

function formatBadge(value: number) {
  return value > 99 ? '99+' : `${value}`;
}

const TabButton = memo(function TabButton({
  routeKey,
  routeName,
  focused,
  badge,
  onPress,
  onLongPress,
}: TabButtonProps) {
  const meta = TAB_META[routeName];
  const color = focused ? colors.primary : colors.tabInactive;

  return (
    <Pressable
      key={routeKey}
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      accessibilityLabel={badge > 0 ? `${meta.label}，${badge} 条` : meta.label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <View style={styles.iconWrap}>
        <Ionicons
          name={focused ? meta.icon : meta.iconOutline}
          size={s(22)}
          color={color}
        />
        {badge > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{formatBadge(badge)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.label, { color }]}>{meta.label}</Text>
    </Pressable>
  );
});

export function AppTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const activeWaybillCount = useBadgeStore((s) => s.activeWaybillCount);
  const unreadMessageCount = useBadgeStore((s) => s.unreadMessageCount);
  const focusedRouteName = state.routes[state.index]?.name as keyof MainTabParamList | undefined;

  // 切到对应 Tab 时刷新角标：抢单后跳转运单、消息已读后返回都会走到这里
  useEffect(() => {
    if (focusedRouteName === 'Waybill') {
      void useBadgeStore.getState().refreshWaybillCount();
    } else if (focusedRouteName === 'Message') {
      void useBadgeStore.getState().refreshMessageCount();
    }
  }, [focusedRouteName]);

  const onTabPress = useCallback(
    (routeKey: string, routeName: string, isFocused: boolean) => {
      const event = navigation.emit({
        type: 'tabPress',
        target: routeKey,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(routeName);
      }
    },
    [navigation],
  );

  const onTabLongPress = useCallback(
    (routeKey: string) => {
      navigation.emit({
        type: 'tabLongPress',
        target: routeKey,
      });
    },
    [navigation],
  );

  return (
    <View style={styles.bar}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];
        void options;
        const routeName = route.name as keyof MainTabParamList;
        const badge =
          routeName === 'Waybill'
            ? activeWaybillCount
            : routeName === 'Message'
              ? unreadMessageCount
              : 0;

        return (
          <TabButton
            key={route.key}
            routeKey={route.key}
            routeName={routeName}
            focused={isFocused}
            badge={badge}
            onPress={() => onTabPress(route.key, route.name, isFocused)}
            onLongPress={() => onTabLongPress(route.key)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: s(64),
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: s(4),
  },
  iconWrap: {
    width: s(36),
    height: s(26),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: s(-5),
    right: s(-8),
    minWidth: s(18),
    height: s(18),
    paddingHorizontal: s(4),
    borderRadius: s(9),
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.textInverse,
    fontSize: ms(10),
    lineHeight: ms(13),
    fontWeight: '700',
    textAlign: 'center',
  },
  label: {
    fontSize: ms(12),
    lineHeight: ms(16),
    fontWeight: '500',
  },
});
