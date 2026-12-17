import { Card, Loading } from "tdesign-react"
import type { ReactNode } from "react"
import { clsx } from "clsx"
import { findSlot } from ".."

type SlotProps = { children?: ReactNode }

/**
 * ContentSection 顶部插槽容器。
 */
function ContentSectionHeader({ children }: SlotProps) {
  return <>{children}</>
}
ContentSectionHeader.displayName = "ContentSection.Header"

/**
 * ContentSection 主内容插槽容器。
 */
function ContentSectionContent({ children }: SlotProps) {
  return <>{children}</>
}
ContentSectionContent.displayName = "ContentSection.Content"

/**
 * ContentSection 底部插槽容器。
 */
function ContentSectionFooter({ children }: SlotProps) {
  return <>{children}</>
}
ContentSectionFooter.displayName = "ContentSection.Footer"

type ContentSectionProps = {
  children?: ReactNode
  /** 内容区是否使用 Card 包裹，默认 true */
  isContentFullCard?: boolean
  /**
   * 是否铺满父容器高度。
   * true：h-full，内容区可滚动；
   * false：高度随内容撑开（便于展示底部 padding）。
   */
  isFull?: boolean
  /** 外层是否预留 padding，默认 true；页面自行控制留白时传 false */
  padding?: boolean
  /**
   * 内容区是否随内容整体滚动，默认 true。
   * 双栏布局（两列各自滚动）时传 false：宽屏下外层不滚，交由子元素各自滚动；
   * 窄屏单栏仍保留整体滚动，避免内容被裁掉。
   */
  contentScroll?: boolean
  /** 整块内容 loading 遮罩 */
  loading?: boolean
  className?: string
}

/**
 * 页面内容区布局：支持 Header/Content/Footer 插槽、整页 loading 与高度铺满/随内容撑开。
 *
 * @param props 子插槽、Card 包裹与 loading 等
 * @returns 带 Loading 包裹的内容布局
 */
function ContentSection(props: ContentSectionProps) {
  const {
    isContentFullCard = true,
    isFull = true,
    padding = true,
    contentScroll = true,
    loading = false,
    children,
    className,
  } = props
  const header = findSlot(children, "ContentSection.Header")
  const content = findSlot(children, "ContentSection.Content")
  const footer = findSlot(children, "ContentSection.Footer")
  const hasChrome = !!(header || footer)

  const shellClassName = clsx(
    "box-border flex flex-col",
    padding ? "p-2.5" : "p-0",
    isFull ? "h-full min-h-0" : "h-auto",
    className,
  )

  const scrollClassName = clsx(
    "overflow-x-hidden",
    isFull ? "min-h-0 flex-1" : "overflow-y-visible",
    isFull
      ? contentScroll
        ? "overflow-y-auto"
        : "overflow-y-auto xl:overflow-y-hidden"
      : undefined,
  )

  /**
   * 有 header/footer 时共用一块白底容器，三者贴合不留缝。
   */
  if (hasChrome) {
    return (
      <Loading loading={loading} showOverlay className={clsx(isFull ? "h-full min-h-0" : undefined)}>
        <div className={shellClassName}>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-(--td-radius-medium) bg-td-bg-container">
            {header ? <div className="shrink-0">{header}</div> : null}
            <div className={scrollClassName}>{content}</div>
            {footer ? (
              <div className="flex shrink-0 items-center justify-center gap-3 border-t border-td-border px-4 py-3">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </Loading>
    )
  }

  return (
    <Loading loading={loading} showOverlay className={clsx(isFull ? "h-full min-h-0" : undefined)}>
      <div className={shellClassName}>
        {isContentFullCard ? (
          <Card className={scrollClassName} bordered={false}>
            {content}
          </Card>
        ) : (
          <div className={scrollClassName}>{content}</div>
        )}
      </div>
    </Loading>
  )
}

type ContentSectionComponent = typeof ContentSection & {
  Header: typeof ContentSectionHeader
  Content: typeof ContentSectionContent
  Footer: typeof ContentSectionFooter
}

const ContentSectionWithSlots = ContentSection as ContentSectionComponent
ContentSectionWithSlots.Header = ContentSectionHeader
ContentSectionWithSlots.Content = ContentSectionContent
ContentSectionWithSlots.Footer = ContentSectionFooter

export default ContentSectionWithSlots
