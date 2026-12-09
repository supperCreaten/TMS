import { useEffect, useRef, type MutableRefObject, type PointerEvent } from "react"
import { Button } from "tdesign-react"

type SignaturePadProps = {
  /** 画布逻辑宽度（像素），默认 480 */
  width?: number
  /** 画布逻辑高度（像素），默认 180 */
  height?: number
  /** 外层容器 className */
  className?: string
  /** 禁用绘制与清除 */
  disabled?: boolean
  /** 外部持有的 imperative API 引用 */
  padRef?: MutableRefObject<SignaturePadHandle | null>
}

/** 签名板对外方法 */
export type SignaturePadHandle = {
  /** 清空画布并标记为空 */
  clear: () => void
  /** 是否尚未绘制有效笔迹 */
  isEmpty: () => boolean
  /**
   * 导出为 data URL
   * @param type MIME，默认 image/png
   */
  toDataURL: (type?: string) => string
}

/**
 * 简易手写签名板（Canvas）。
 * 绘制过程复用同一 2d context，避免 pointermove 反复 getContext。
 */
export default function SignaturePad(props: SignaturePadProps) {
  const { width = 480, height = 180, className, disabled, padRef } = props
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
  const drawing = useRef(false)
  const empty = useRef(true)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctxRef.current = ctx
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = "#111827"
    ctx.lineWidth = 2
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    const api: SignaturePadHandle = {
      clear: () => {
        ctx.fillStyle = "#fff"
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        empty.current = true
      },
      isEmpty: () => empty.current,
      toDataURL: (type = "image/png") => canvas.toDataURL(type),
    }
    if (padRef) padRef.current = api
    return () => {
      ctxRef.current = null
      if (padRef) padRef.current = null
    }
  }, [padRef, width, height])

  /** 将指针坐标映射到 canvas 像素坐标 */
  const getPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx) return
    drawing.current = true
    empty.current = false
    canvas.setPointerCapture(e.pointerId)
    const { x, y } = getPos(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || disabled) return
    const ctx = ctxRef.current
    if (!ctx) return
    const { x, y } = getPos(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const onPointerUp = () => {
    drawing.current = false
  }

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full max-w-full touch-none rounded border border-dashed border-gray-300 bg-white"
        style={{ height }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />
      <div className="mt-2">
        <Button
          size="small"
          variant="outline"
          disabled={disabled}
          onClick={() => padRef?.current?.clear()}
        >
          清除签名
        </Button>
      </div>
    </div>
  )
}
