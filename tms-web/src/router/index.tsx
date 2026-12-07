import AuthRouteGuard from "./AuthRouteGuard";
import { GenerateRoute } from "./baseRoutes";
import RouteNProgress from "./RouteNProgress";

/**
 * 路由入口：挂载进度条、鉴权守卫与动态路由渲染。
 *
 * @returns JSX
 */
export default function Router() {
  return (
    <>
      <RouteNProgress />
      <AuthRouteGuard>
        <GenerateRoute />
      </AuthRouteGuard>
    </>
  );
}
