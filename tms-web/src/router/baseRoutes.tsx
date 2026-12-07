import { useAppRoutes } from "@/hooks/use-app-routes";
import { useRoutes } from "react-router-dom";
import LazySuspense from "@/components/LazySuspense";

/**
 * 根据菜单与静态配置生成 React Router 树并渲染当前匹配页面。
 *
 * @returns JSX
 */
export function GenerateRoute() {
  const routes = useAppRoutes();
  return <LazySuspense>{useRoutes(routes)}</LazySuspense>;
}
