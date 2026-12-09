import { clsx } from "clsx"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "tdesign-icons-react"
import type { BasicTabProps } from "@/interface"

export type { BasicTabItem, BasicTabProps } from "@/interface"

const SCROLL_STEP_RATIO = 0.8

type ScrollFlags = { left: boolean; right: boolean }

/**
 * 状态/筛选用选项条：选中项用 CSS 底边下划线，避免 TDesign Tabs 在 KeepAlive 下 ink-bar 量宽失败。
 * 内容超出容器宽度时单行横向滚动，并显示左右箭头。
 *
 * @param props 选项列表、受控 value 与变更回调
 * @returns 横向筛选导航
 */
export default function BasicTab(props: BasicTabProps) {
  const { list, value, onChange, className, ariaLabel = "选项" } = props
  const scrollerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const flagsRef = useRef<ScrollFlags>({ left: false, right: false })
  const rafRef = useRef(0)
  const [flags, setFlags] = useState<ScrollFlags>(flagsRef.current)

  const syncScrollFlags = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    const overflow = maxScroll > 1
    const next: ScrollFlags = {
      left: overflow && el.scrollLeft > 1,
      right: overflow && el.scrollLeft < maxScroll - 1,
    }
    const prev = flagsRef.current
    if (prev.left === next.left && prev.right === next.right) return
    flagsRef.current = next
    setFlags(next)
  }, [])

  /** 合并同一帧内多次 scroll / resize 回调，避免连环 setState */
  const scheduleSync = useCallback(() => {
    if (rafRef.current) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0
      syncScrollFlags()
    })
  }, [syncScrollFlags])

  useEffect(() => {
    const el = scrollerRef.current
    const track = trackRef.current
    if (!el) return

    syncScrollFlags()
    el.addEventListener("scroll", scheduleSync, { passive: true })

    const resizeObserver = new ResizeObserver(scheduleSync)
    resizeObserver.observe(el)
    if (track) resizeObserver.observe(track)

    return () => {
      el.removeEventListener("scroll", scheduleSync)
      resizeObserver.disconnect()
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
      }
    }
  }, [scheduleSync, syncScrollFlags])

  /** list 内容变宽后补一次测量（不重绑监听） */
  useLayoutEffect(() => {
    syncScrollFlags()
  }, [list, syncScrollFlags])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const active = el.querySelector<HTMLElement>('[aria-current="page"]')
    if (!active) return
    active.scrollIntoView({ inline: "nearest", block: "nearest" })
  }, [value])

  const scrollByPage = useCallback((direction: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) return
    const delta = Math.max(el.clientWidth * SCROLL_STEP_RATIO, 120) * direction
    el.scrollBy({ left: delta, behavior: "smooth" })
  }, [])

  const arrowBtnClass =
    "flex shrink-0 items-center border-0 bg-transparent px-1 text-td-text-secondary transition-opacity"

  return (
    <nav
      className={clsx("flex w-full min-w-0 max-w-full items-stretch border-b border-td-border", className)}
      aria-label={ariaLabel}
    >
      {/* 箭头位始终占位，避免显隐改宽度引发 ResizeObserver 抖动 */}
      <button
        type="button"
        aria-label="向左滚动"
        tabIndex={flags.left ? 0 : -1}
        disabled={!flags.left}
        aria-hidden={!flags.left}
        className={clsx(
          arrowBtnClass,
          flags.left ? "cursor-pointer hover:text-(--td-brand-color)" : "invisible pointer-events-none",
        )}
        onClick={() => scrollByPage(-1)}
      >
        <ChevronLeftIcon size={18} />
      </button>

      <div
        ref={scrollerRef}
        className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div ref={trackRef} className="flex w-max flex-nowrap items-center">
          {list.map((tab) => {
            const active = value === tab.value
            const disabled = Boolean(tab.disabled)
            return (
              <button
                key={String(tab.value)}
                type="button"
                disabled={disabled}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "-mb-px shrink-0 border-0 border-b-2 bg-transparent px-4 py-2.5 text-sm whitespace-nowrap transition-colors",
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                  active
                    ? "border-(--td-brand-color) font-medium text-(--td-brand-color)"
                    : "border-transparent text-td-text-secondary hover:text-(--td-brand-color)",
                )}
                onClick={() => {
                  if (disabled || tab.value === value) return
                  onChange?.(tab.value)
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <button
        type="button"
        aria-label="向右滚动"
        tabIndex={flags.right ? 0 : -1}
        disabled={!flags.right}
        aria-hidden={!flags.right}
        className={clsx(
          arrowBtnClass,
          flags.right ? "cursor-pointer hover:text-(--td-brand-color)" : "invisible pointer-events-none",
        )}
        onClick={() => scrollByPage(1)}
      >
        <ChevronRightIcon size={18} />
      </button>
    </nav>
  )
}
