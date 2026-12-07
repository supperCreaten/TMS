import React, { Suspense } from "react";

/**
 * 顶层 Suspense 边界，fallback 为空。
 *
 * 菜单页懒加载由 LayoutContent 内容区承接，避免整页 Loading 遮住侧栏/顶栏；鉴权等待由 AuthRouteGuard 负责。
 *
 * @param props.children 需懒加载包裹的子树
 * @returns Suspense 包裹的 children
 */
export default function lazySuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}
