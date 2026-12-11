import { Ionicons } from '@expo/vector-icons';
import { memo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, s, ms } from '../../theme';

type Props = {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function CheckboxRowComponent({ checked, onToggle, children }: Props) {
  return (
    <Pressable style={styles.row} onPress={onToggle} accessibilityRole="checkbox">
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Ionicons name="checkmark" size={s(14)} color={colors.textInverse} /> : null}
      </View>
      <Text style={styles.label}>{children}</Text>
    </Pressable>
  );
}

export const CheckboxRow = memo(CheckboxRowComponent);

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  box: {
    width: s(18),
    height: s(18),
    borderRadius: s(4),
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    flexShrink: 0,
  },
  boxChecked: {
    backgroundColor: colors.primary,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
});
