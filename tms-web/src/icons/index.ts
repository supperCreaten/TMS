import { createElement, useEffect, useState } from "react"
import type { ComponentType, ReactElement, SVGProps } from "react"

type SvgIconComponent = ComponentType<SVGProps<SVGSVGElement>>

interface IconItem {
  label: ReactElement<SVGProps<SVGSVGElement>>
  value: string
}
const MENU_ICON_CLASS = "app-menu-themed-icon"

/** 懒加载：启动时不 eager 打包全部 SVG */
const svgLoaders = import.meta.glob("./svg/*.svg", {
  query: "?react",
  import: "default",
}) as Record<string, () => Promise<SvgIconComponent>>

const iconNameByPath = Object.fromEntries(
  Object.keys(svgLoaders).map((path) => {
    const iconName = path.replace(/^\.\/svg\/(.*)\.svg$/, "$1")
    return [path, iconName]
  }),
) as Record<string, string>

const loadedSvgMap: Record<string, SvgIconComponent> = {}
const iconComponentCache: Record<string, SvgIconComponent> = {}

let iconListCache: IconItem[] | null = null
let iconListPending: Promise<IconItem[]> | null = null

function pathOf(iconName: string) {
  return `./svg/${iconName}.svg`
}

async function loadSvgComponent(iconName: string): Promise<SvgIconComponent | null> {
  if (loadedSvgMap[iconName]) return loadedSvgMap[iconName]
  const loader = svgLoaders[pathOf(iconName)]
  if (!loader) return null
  const Comp = await loader()
  loadedSvgMap[iconName] = Comp
  return Comp
}

/** 图标选择器打开时再构建列表（进程内缓存） */
export const createIconList = async (): Promise<Array<IconItem>> => {
  if (iconListCache) return iconListCache
  if (iconListPending) return iconListPending

  iconListPending = (async () => {
    const names = Object.values(iconNameByPath).sort()
    const iconList: IconItem[] = []
    await Promise.all(
      names.map(async (name) => {
        const SvgComponent = await loadSvgComponent(name)
        if (!SvgComponent) return
        iconList.push({
          label: createElement("div", {
            style: {
              display: "flex",
              alignItems: "center",
            },
            children: [
              createElement(SvgComponent, { width: "2em", height: "2em", key: name }),
              createElement("span", { children: name, style: { marginLeft: "5px" } }),
            ],
          }),
          value: name,
        })
      }),
    )
    iconList.sort((a, b) => a.value.localeCompare(b.value))
    iconListCache = iconList
    return iconList
  })().finally(() => {
    iconListPending = null
  })

  return iconListPending
}

export function createIconifyIcon(iconPath: string) {
  const iconName = iconPath.replace(/^svg:/, "")
  if (iconComponentCache[iconName]) return iconComponentCache[iconName]

  function IconComponent(props: SVGProps<SVGSVGElement>) {
    const { className, style, ...rest } = props
    const [SvgComponent, setSvgComponent] = useState<SvgIconComponent | null>(
      () => loadedSvgMap[iconName] ?? null,
    )

    useEffect(() => {
      let cancelled = false
      if (loadedSvgMap[iconName]) {
        // 组件是函数：必须用 updater 返回值，否则 setState(fn) 会把 fn 当 updater 执行
        setSvgComponent(() => loadedSvgMap[iconName])
        return
      }
      void loadSvgComponent(iconName).then((Comp) => {
        if (!cancelled && Comp) setSvgComponent(() => Comp)
      })
      return () => {
        cancelled = true
      }
    }, [])

    if (!SvgComponent) return null
    return createElement(SvgComponent, {
      ...rest,
      className: [MENU_ICON_CLASS, className].filter((item) => item != null && item !== "").join(" ") || undefined,
      style: { color: "inherit", ...style },
      focusable: "false",
      "aria-hidden": true,
    })
  }

  iconComponentCache[iconName] = IconComponent
  return IconComponent
}
