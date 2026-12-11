import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useSelector } from "react-redux"
import type { SessionUser } from "@/interface"
import { selectUserScope } from "@/store/modules/user"
import { cn } from "@/utils/methods"
import { resolveOrgType } from "@/pages/workbench/helpers"
import { OnlineStatsPanel, WelcomeHero } from "@/pages/workbench/widgets"
import "@/pages/workbench/workbench.css"
import { getHomeConfig } from "./config"
import { useOnlineStatsSocket } from "./useOnlineStatsSocket"
import "./home.css"

/**
 * 系统首页：简洁门户（欢迎 + 入口；平台另含在线/登录分析）。
 */
export default function HomePage() {
  const navigate = useNavigate()
  const { companyType } = useSelector(selectUserScope)
  const userInfo = useSelector((state: { user: { userInfo?: SessionUser } }) => state.user.userInfo)
  const orgType = resolveOrgType(companyType)
  const config = useMemo(() => getHomeConfig(orgType), [orgType])

  const { online, onlineLoading, updatedAt, requestRefresh } = useOnlineStatsSocket(config.showOnlineStats)

  return (
        <div className={cn("wb-page", "home-page", config.showOnlineStats && "home-page--wide")}>
          <WelcomeHero
            scope="首页"
            displayName={userInfo?.userName || userInfo?.account || "同事"}
            companyName={userInfo?.companyName}
            orgType={orgType}
            subtitle={config.subtitle}
            tip={config.tip}
            updatedAt={updatedAt}
            refreshing={onlineLoading}
            showRefresh={config.showOnlineStats}
            onRefresh={requestRefresh}
          />

          {config.showOnlineStats ? <OnlineStatsPanel stats={online} loading={onlineLoading} /> : null}

          <section className="home-portals">
            {config.portals.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn("home-portal", `home-portal--${item.tone}`)}
                onClick={() => navigate(item.path)}
              >
                <strong>{item.title}</strong>
                <em>{item.desc}</em>
              </button>
            ))}
          </section>
        </div>
  )
}
