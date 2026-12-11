import { Platform } from 'react-native';

/** 锁住浏览器视口，消除页面级横/纵滚动条 */
export function lockWebViewport() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById('tms-viewport-lock')) return;

  const style = document.createElement('style');
  style.id = 'tms-viewport-lock';
  style.textContent = `
html, body, #root {
  width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  overscroll-behavior: none !important;
}
html, body {
  position: fixed !important;
  inset: 0 !important;
}
#root {
  display: flex !important;
  flex-direction: column !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: 100% !important;
  max-height: 100% !important;
}
`.trim();
  document.head.appendChild(style);
}
