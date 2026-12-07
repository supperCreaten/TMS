import { Navigate } from "react-router-dom"

/**
 * 日志管理没有独立列表，进入目录时落到登录日志。
 *
 * @returns 登录日志路由跳转
 */
export default function LogIndexPage() {
  return <Navigate to="/system/log/login" replace />
}
