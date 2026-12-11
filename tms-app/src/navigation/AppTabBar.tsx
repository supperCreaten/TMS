import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, s, ms } from '../theme';
import { MainTabParamList } from '../interface';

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
  onPress: () => void;
  onLongPress: () => void;
};

const TabButton = memo(function TabButton({
  routeKey,
  routeName,
  focused,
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
      accessibilityLabel={meta.label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Ionicons
        name={focused ? meta.icon : meta.iconOutline}
        size={s(22)}
        color={color}
      />
      <Text style={[styles.label, { color }]}>{meta.label}</Text>
    </Pressable>
  );
});

export function AppTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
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

        return (
          <TabButton
            key={route.key}
            routeKey={route.key}
            routeName={route.name as keyof MainTabParamList}
            focused={isFocused}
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
  label: {
    fontSize: ms(12),
    lineHeight: ms(16),
    fontWeight: '500',
  },
});
