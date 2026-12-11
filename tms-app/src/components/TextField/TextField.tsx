import { Ionicons } from '@expo/vector-icons';
import { memo, useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, radius, spacing, s, ms } from '../../theme';

type Props = TextInputProps & {
  icon: keyof typeof Ionicons.glyphMap;
  secureToggle?: boolean;
};

function TextFieldComponent({
  icon,
  secureToggle = false,
  secureTextEntry,
  style,
  ...rest
}: Props) {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={s(20)} color={colors.textMuted} style={styles.leading} />
      <TextInput
        {...rest}
        secureTextEntry={secureToggle ? hidden : secureTextEntry}
        placeholderTextColor={colors.textMuted}
        {...(Platform.OS === 'web'
          ? ({ caretHidden: false, caretColor: colors.primary } as object)
          : null)}
        style={[styles.input, style]}
      />
      {secureToggle ? (
        <Ionicons
          name={hidden ? 'eye-off-outline' : 'eye-outline'}
          size={s(20)}
          color={colors.textMuted}
          onPress={() => setHidden((v) => !v)}
          style={styles.trailing}
        />
      ) : null}
    </View>
  );
}

export const TextField = memo(TextFieldComponent);

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignSelf: 'stretch',
    height: s(48),
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    minWidth: 0,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: s(2) },
    elevation: 1,
  },
  leading: {
    marginRight: spacing.md,
    flexShrink: 0,
  },
  trailing: {
    marginLeft: spacing.sm,
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: s(48),
    fontSize: ms(15),
    color: colors.text,
    paddingVertical: 0,
    margin: 0,
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          outlineWidth: 0,
          width: '100%',
        } as object)
      : null),
  },
});
