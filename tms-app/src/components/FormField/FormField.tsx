import { Ionicons } from '@expo/vector-icons';
import { memo, ReactNode } from 'react';
import { StyleSheet, Text, TextInputProps, View } from 'react-native';
import { colors, spacing, ms } from '../../theme';
import { TextField } from '../TextField/TextField';

type Props = TextInputProps & {
  label: string;
  required?: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  secureToggle?: boolean;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
};

function FormFieldComponent({
  label,
  required = false,
  hint,
  error,
  trailing,
  ...fieldProps
}: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <View style={styles.control}>
        <View style={styles.field}>
          <TextField {...fieldProps} />
        </View>
        {trailing}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export const FormField = memo(FormFieldComponent);

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignSelf: 'stretch',
    gap: spacing.sm,
    minWidth: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: ms(14),
    fontWeight: '600',
    color: colors.text,
  },
  required: {
    color: colors.danger,
  },
  hint: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
    minWidth: 0,
  },
  field: {
    flex: 1,
    minWidth: 0,
  },
  error: {
    fontSize: ms(12),
    color: colors.danger,
  },
});
