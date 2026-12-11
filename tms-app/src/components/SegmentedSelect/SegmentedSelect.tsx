import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, s, ms } from '../../theme';

type Option = {
  label: string;
  value: string;
};

type Props = {
  label: string;
  required?: boolean;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
};

function SegmentedSelectComponent({
  label,
  required = false,
  value,
  options,
  onChange,
}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <View style={styles.row}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.item, active && styles.itemActive]}
            >
              <Text style={[styles.itemText, active && styles.itemTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const SegmentedSelect = memo(SegmentedSelectComponent);

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  label: {
    fontSize: ms(14),
    fontWeight: '600',
    color: colors.text,
  },
  required: {
    color: colors.danger,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  item: {
    flex: 1,
    height: s(48),
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  itemText: {
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  itemTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});
