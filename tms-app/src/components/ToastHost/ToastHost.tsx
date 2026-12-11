import { Ionicons } from '@expo/vector-icons';
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ToastItem, ToastType, useToastStore } from '../../store/toastStore';
import { spacing, s, ms } from '../../theme';

type ToastTheme = {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  textColor: string;
  backgroundColor: string;
  borderColor: string;
};

const THEME: Record<ToastType, ToastTheme> = {
  error: {
    icon: 'close-circle',
    iconColor: '#F56C6C',
    textColor: '#F56C6C',
    backgroundColor: '#FEF0F0',
    borderColor: '#FDE2E2',
  },
  success: {
    icon: 'checkmark-circle',
    iconColor: '#67C23A',
    textColor: '#67C23A',
    backgroundColor: '#F0F9EB',
    borderColor: '#E1F3D8',
  },
  info: {
    icon: 'information-circle',
    iconColor: '#909399',
    textColor: '#909399',
    backgroundColor: '#F4F4F5',
    borderColor: '#E9E9EB',
  },
};

const ToastCard = memo(function ToastCard({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const theme = THEME[item.type];

  useEffect(() => {
    const timer = setTimeout(() => dismiss(item.id), item.duration);
    return () => clearTimeout(timer);
  }, [dismiss, item.duration, item.id]);

  return (
    <Pressable
      onPress={() => dismiss(item.id)}
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundColor,
          borderColor: theme.borderColor,
        },
      ]}
    >
      <Ionicons name={theme.icon} size={s(16)} color={theme.iconColor} />
      <Text style={[styles.message, { color: theme.textColor }]} numberOfLines={2}>
        {item.message}
      </Text>
    </Pressable>
  );
});

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const toasts = useToastStore((s) => s.toasts);

  if (!toasts.length) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 16 }]}>
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: s(8),
  },
  card: {
    maxWidth: '92%',
    minHeight: s(40),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    paddingVertical: s(10),
    paddingHorizontal: s(16),
    borderRadius: s(8),
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: s(4) },
    elevation: 3,
  },
  message: {
    flexShrink: 1,
    fontSize: ms(14),
    lineHeight: ms(20),
    fontWeight: '500',
  },
});
