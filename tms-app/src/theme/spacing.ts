import { s } from './scale';

/** 设计稿间距，按屏宽自适应 */
export const spacing = {
  xs: s(4),
  sm: s(8),
  md: s(12),
  lg: s(16),
  xl: s(20),
  xxl: s(24),
  xxxl: s(32),
} as const;

/** 设计稿圆角，按屏宽自适应 */
export const radius = {
  sm: s(8),
  md: s(12),
  lg: s(16),
  xl: s(20),
  full: 999,
} as const;
