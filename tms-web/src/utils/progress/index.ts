import NProgress from "nprogress";
import "nprogress/nprogress.css";

/**
 * 对齐 react-antd-admin `src/utils/progress`
 */
NProgress.configure({
  easing: "ease",
  speed: 500,
  showSpinner: false,
  trickleSpeed: 200,
  minimum: 0.3,
});

/**
 * 已按项目约定 configure 的 NProgress 单例，用于路由/请求进度条。
 */
export { NProgress };
