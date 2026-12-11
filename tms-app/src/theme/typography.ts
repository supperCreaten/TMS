import { TextStyle } from 'react-native';
import { colors } from './colors';
import { ms } from './scale';

export const typography = {
  title: {
    fontSize: ms(28),
    fontWeight: '700',
    color: colors.text,
    lineHeight: ms(36),
  } satisfies TextStyle,
  heading: {
    fontSize: ms(22),
    fontWeight: '700',
    color: colors.primary,
    lineHeight: ms(30),
  } satisfies TextStyle,
  subtitle: {
    fontSize: ms(14),
    fontWeight: '400',
    color: colors.textSecondary,
    lineHeight: ms(22),
  } satisfies TextStyle,
  body: {
    fontSize: ms(15),
    fontWeight: '400',
    color: colors.text,
    lineHeight: ms(22),
  } satisfies TextStyle,
  caption: {
    fontSize: ms(13),
    fontWeight: '400',
    color: colors.textMuted,
    lineHeight: ms(18),
  } satisfies TextStyle,
  button: {
    fontSize: ms(16),
    fontWeight: '600',
    color: colors.textInverse,
    lineHeight: ms(22),
  } satisfies TextStyle,
  tabLabel: {
    fontSize: ms(11),
    fontWeight: '500',
    lineHeight: ms(14),
  } satisfies TextStyle,
} as const;
