import { useToastStore } from '../store/toastStore';

/** 错误 Toast（顶部轻提示，替代 Alert） */
export function showError(message: string) {
  useToastStore.getState().show(message || '系统错误，请稍后再试', 'error', 3000);
}

/** 成功 Toast */
export function showSuccess(message: string) {
  useToastStore.getState().show(message || '操作成功', 'success');
}

/** 普通信息 Toast */
export function showInfo(message: string) {
  useToastStore.getState().show(message || '提示', 'info');
}
