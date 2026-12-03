import { useMemo } from "react";
import LayoutMenu from "./LayoutMenu";
import { cn } from "@/utils/methods";
import LayoutHeader from "./LayoutHeader";
import { Logo } from "./components/logo";
import useMenu from "@/hooks/use-menu";
import { useLayout } from "@/hooks/use-layout";
import { useDeviceType } from "@/hooks/use-device-type";
import { usePreference, usePreferenceTheme } from "@/hooks/use-preferences";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import LayoutSidebar from "./LayoutSidebar";
import LayoutContent from "./LayoutContent";
import LayoutTabbar from "./LayoutTabbar";
import LayoutMixedSidebar from "./layoutMixedSidebar";
import LayoutMobileMenu from "./layoutMobileMenu";
import { BackTop, Watermark } from "tdesign-react";

export default function LayoutContainer() {
  const { topNavItems, sideNavItems, wholeMenus, sideNavMenuKeyInSplitMode, handleMenuSelect } =
    useMenu();
  const {
    isTopNav,
    isMixedNav,
    isTwoColumnNav,
    firstColumnWidthInTwoColumnNavigation,
    sideCollapsedWidth,
    sidebarWidth,
  } = useLayout();
  const { isMobile } = useDeviceType();
  const sidebarEnable = usePreference("sidebarEnable");
  const sidebarCollapsed = usePreference("sidebarCollapsed");
  const tabbarEnable = usePreference("tabbarEnable");
  const watermark = usePreference("watermark");
  const enableBackTop = usePreference("enableBackTop");
  const { isDark } = usePreferenceTheme();
  const userInfo = useSelector((state: RootState) => state.user.userInfo);
  const watermarkText = useMemo(() => {
    const candidates = [userInfo.account, userInfo.userName, userInfo.nickName];
    for (const value of candidates) {
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "tms";
  }, [userInfo]);
  const watermarkContent = useMemo(
    () => ({
      text: watermarkText,
      fontSize: 14,
      fontColor: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.12)",
    }),
    [watermarkText, isDark],
  );
  const sidebarEnableState = useMemo(() => !isTopNav && sidebarEnable, [isTopNav, sidebarEnable]);
  const computedSidebarWidth = useMemo(() => {
    if (isMobile) {
      return 0;
    }
    const currentSidebarWidth = sidebarCollapsed ? sideCollapsedWidth : sidebarWidth;
    if (isTwoColumnNav) {
      /* 双列导航，第一列默认宽度 */
      return currentSidebarWidth + (firstColumnWidthInTwoColumnNavigation ?? 0);
    }
    if (sidebarEnableState) {
      return currentSidebarWidth;
    }
    return 0;
  }, [
    isMobile,
    isTwoColumnNav,
    sidebarEnableState,
    sidebarWidth,
    sidebarCollapsed,
    sideCollapsedWidth,
    firstColumnWidthInTwoColumnNavigation,
  ]);

  /** 水印只包内容区，避免侧栏/顶栏一起进 Watermark 层 */
  const mainContent = watermark ? (
    <Watermark
      className="flex min-h-0 flex-1 flex-col"
      watermarkContent={watermarkContent}
      width={140}
      height={64}
      x={100}
      y={80}
      rotate={-22}
      zIndex={60}
      removable={false}
    >
      <LayoutContent />
    </Watermark>
  ) : (
    <LayoutContent />
  );

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <div className="h-full min-h-0">
        {sidebarEnableState && !isTwoColumnNav && !isMobile ? (
          <LayoutSidebar computedSidebarWidth={computedSidebarWidth}>
            <LayoutMenu
              autoExpandCurrentMenu
              menus={sideNavItems}
              handleMenuSelect={handleMenuSelect}
              wholeMenus={wholeMenus}
            />
          </LayoutSidebar>
        ) : null}
        {sidebarEnableState && !isTopNav ? <LayoutMobileMenu /> : null}
        <section
          style={{
            paddingLeft: computedSidebarWidth,
          }}
          className={cn(
            "layout-main-section transition-[padding-left] flex h-full min-h-0 flex-col overflow-hidden",
          )}
        >
          <LayoutHeader>
            {(isTopNav || isMixedNav) && topNavItems?.length ? (
              <>
                {isTopNav ? <Logo sidebarCollapsed={false} className="mr-4 shrink-0" /> : null}
                <LayoutMenu
                  mode="horizontal"
                  menus={topNavItems}
                  handleMenuSelect={handleMenuSelect}
                />
              </>
            ) : null}
          </LayoutHeader>
          {tabbarEnable ? <LayoutTabbar /> : null}
          {isTwoColumnNav ? (
            <LayoutMixedSidebar
              sideNavMenuKeyInSplitMode={sideNavMenuKeyInSplitMode}
              computedSidebarWidth={computedSidebarWidth}
              sideNavItems={sideNavItems}
              topNavItems={topNavItems}
              handleMenuSelect={handleMenuSelect}
            />
          ) : null}
          {mainContent}
        </section>
      </div>
      {enableBackTop ? <BackTop visibleHeight={240} /> : null}
    </div>
  );
}
