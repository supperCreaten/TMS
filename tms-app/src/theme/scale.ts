import { Dimensions, PixelRatio, Platform } from 'react-native';

/** 设计稿宽度（iPhone 常见 375） */
const BASE_WIDTH = 375;

const { width: WINDOW_WIDTH } = Dimensions.get('window');

/** Web 大屏按设计宽算，避免桌面窗宽把尺寸放大 */
const SCREEN_WIDTH =
  Platform.OS === 'web' ? Math.min(WINDOW_WIDTH, BASE_WIDTH) : WINDOW_WIDTH;

/** 只缩小、不放大 */
const WIDTH_RATIO = Math.min(Math.max(SCREEN_WIDTH / BASE_WIDTH, 0.85), 1);

function round(n: number) {
  return PixelRatio.roundToNearestPixel(n);
}

/** 水平缩放（宽、间距、图标） */
export function scale(size: number): number {
  return round(size * WIDTH_RATIO);
}

/** 字号温和缩放 */
export function moderateScale(size: number, factor = 0.5): number {
  return round(size + (scale(size) - size) * factor);
}

export const s = scale;
export const ms = moderateScale;
