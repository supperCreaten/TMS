import type { ComponentType, ReactElement } from "react";

/**
 * 将组件类型与 props 合成为 React 元素，便于配置化渲染。
 *
 * @param Component 目标组件
 * @param props 传入组件的 props
 * @returns 渲染后的 ReactElement
 */
export default function createComponent<P extends object = Record<string, never>>(
  Component: ComponentType<P>,
  props?: P,
): ReactElement {
  return <Component {...(props ?? ({} as P))} />;
}
