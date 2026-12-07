import PreferencesLayout from "./components/layout"
import TabbarLayout from "./components/tabbar"
import ThemeLayout from "./components/theme"
import UniversalLayout from "./components/universal"

/**
 * 页面偏好设置抽屉内容：通用、布局、主题与标签栏分组。
 *
 * @returns JSX
 */
export default function PageSetting() {
  return (
    <>
      <UniversalLayout />
      <PreferencesLayout />
      <ThemeLayout />
      <TabbarLayout />
    </>
  )
}
