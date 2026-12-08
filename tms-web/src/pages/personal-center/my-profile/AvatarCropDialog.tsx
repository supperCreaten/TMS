import { useEffect, useRef, useState } from "react"
import {
  RollbackIcon,
  RollfrontIcon,
  UploadIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "tdesign-icons-react"
import { Button } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import { showMessage } from "@/utils/methods"
import "./AvatarCropDialog.css"

/**
 * 输出边长与画布裁剪框边长（对齐旧版 AvatarCropDialog）。
 */
const CROP_SIZE = 200
const STAGE_SIZE = 360
const DEFAULT_CROP_OFFSET = (STAGE_SIZE - CROP_SIZE) / 2

export type AvatarCropResult = {
  file: File
  full: File
  previewUrl: string
}

type AvatarCropDialogProps = {
  visible: boolean
  /**
   * 点击头像选中的本地文件；为空时尝试用 existing* 回填。
   */
  sourceFile?: File | null
  /**
   * 已有缩略图 / 原图 URL（可展示、可再裁）。
   */
  existingAvatarUrl?: string
  existingFullAvatarUrl?: string
  confirming?: boolean
  onClose: () => void
  onConfirm: (result: AvatarCropResult) => void | Promise<void>
}

type ViewState = {
  zoom: number
  minZoom: number
  maxZoom: number
  rotate: number
  cropX: number
  cropY: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function canvasToFile(canvas: HTMLCanvasElement, filename: string) {
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("图片导出失败"))
          return
        }
        resolve(new File([blob], filename, { type: "image/png" }))
      },
      "image/png",
      0.92,
    )
  })
}

async function urlToFile(url: string, filename: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`load failed: ${res.status}`)
  const blob = await res.blob()
  return new File([blob], filename, { type: blob?.type || "image/png" })
}

function drawCheckerboard(ctx: CanvasRenderingContext2D, size: number) {
  const cell = 10
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      ctx.fillStyle = (x / cell + y / cell) % 2 === 0 ? "#ffffff" : "#e8e8e8"
      ctx.fillRect(x, y, cell, cell)
    }
  }
}

function getCoverZoom(image: HTMLImageElement, rotation = 0) {
  const angle = ((rotation % 360) + 360) % 360
  const swapped = angle === 90 || angle === 270
  const w = swapped ? image.height : image.width
  const h = swapped ? image.width : image.height
  return Math.max(STAGE_SIZE / w, STAGE_SIZE / h)
}

/**
 * 头像裁剪上传弹窗：缩放、旋转、拖拽裁剪后导出 PNG。
 *
 * @param props 可见性、图片来源、确认态与回调
 * @returns 裁剪弹窗 JSX
 */
export default function AvatarCropDialog({
  visible,
  sourceFile = null,
  existingAvatarUrl,
  existingFullAvatarUrl,
  confirming = false,
  onClose,
  onConfirm,
}: AvatarCropDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const previewRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const sourceUrlRef = useRef("")
  const currentFileRef = useRef<File | null>(null)
  const dragRef = useRef<{ offsetX: number; offsetY: number } | null>(null)
  const viewRef = useRef<ViewState>({
    zoom: 1,
    minZoom: 1,
    maxZoom: 3,
    rotate: 0,
    cropX: DEFAULT_CROP_OFFSET,
    cropY: DEFAULT_CROP_OFFSET,
  })

  /**
   * 仅驱动尺寸标签与按钮可用态；绘制一律读 viewRef，避免拖动触发重初始化。
   */
  const [labelPos, setLabelPos] = useState({ x: DEFAULT_CROP_OFFSET, y: DEFAULT_CROP_OFFSET })
  const [hasImage, setHasImage] = useState(false)
  const [innerConfirming, setInnerConfirming] = useState(false)

  const paintImage = (ctx: CanvasRenderingContext2D, image: HTMLImageElement, z: number, r: number) => {
    ctx.translate(STAGE_SIZE / 2, STAGE_SIZE / 2)
    ctx.rotate((r * Math.PI) / 180)
    ctx.scale(z, z)
    ctx.drawImage(image, -image.width / 2, -image.height / 2)
  }

  const drawPreview = (cx: number, cy: number) => {
    const main = canvasRef.current
    const preview = previewRef.current
    if (!main || !preview) return
    const pctx = preview.getContext("2d")
    if (!pctx) return
    preview.width = CROP_SIZE
    preview.height = CROP_SIZE
    pctx.clearRect(0, 0, CROP_SIZE, CROP_SIZE)
    if (!imageRef.current) return
    pctx.save()
    pctx.beginPath()
    pctx.arc(CROP_SIZE / 2, CROP_SIZE / 2, CROP_SIZE / 2, 0, Math.PI * 2)
    pctx.clip()
    pctx.drawImage(main, cx, cy, CROP_SIZE, CROP_SIZE, 0, 0, CROP_SIZE, CROP_SIZE)
    pctx.restore()
  }

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { zoom, rotate, cropX, cropY } = viewRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = STAGE_SIZE
    canvas.height = STAGE_SIZE
    drawCheckerboard(ctx, STAGE_SIZE)

    const image = imageRef.current
    if (image) {
      ctx.save()
      paintImage(ctx, image, zoom, rotate)
      ctx.restore()
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)"
    ctx.beginPath()
    ctx.rect(0, 0, STAGE_SIZE, STAGE_SIZE)
    ctx.rect(cropX, cropY, CROP_SIZE, CROP_SIZE)
    ctx.fill("evenodd")

    ctx.strokeStyle = "#1890ff"
    ctx.lineWidth = 1
    ctx.strokeRect(cropX + 0.5, cropY + 0.5, CROP_SIZE - 1, CROP_SIZE - 1)
    drawPreview(cropX, cropY)
  }

  const clearSource = () => {
    if (sourceUrlRef.current.startsWith("blob:")) URL.revokeObjectURL(sourceUrlRef.current)
    sourceUrlRef.current = ""
    currentFileRef.current = null
    imageRef.current = null
    setHasImage(false)
  }

  const resetView = (image: HTMLImageElement) => {
    const fit = getCoverZoom(image, 0)
    const minZ = Number(fit.toFixed(3))
    const maxZ = Number((fit * 4).toFixed(3))
    viewRef.current = {
      zoom: minZ,
      minZoom: minZ,
      maxZoom: maxZ,
      rotate: 0,
      cropX: DEFAULT_CROP_OFFSET,
      cropY: DEFAULT_CROP_OFFSET,
    }
    setLabelPos({ x: DEFAULT_CROP_OFFSET, y: DEFAULT_CROP_OFFSET })
    setHasImage(true)
    requestAnimationFrame(() => draw())
  }

  const initSource = async (file: File) => {
    if (sourceUrlRef.current.startsWith("blob:")) URL.revokeObjectURL(sourceUrlRef.current)
    currentFileRef.current = file
    const url = URL.createObjectURL(file)
    sourceUrlRef.current = url
    const image = await loadImage(url)
    imageRef.current = image
    resetView(image)
  }

  const drawExistingPreview = async (url?: string) => {
    const preview = previewRef.current
    if (!preview || !url) return
    try {
      const image = await loadImage(url)
      const pctx = preview.getContext("2d")
      if (!pctx) return
      preview.width = CROP_SIZE
      preview.height = CROP_SIZE
      pctx.clearRect(0, 0, CROP_SIZE, CROP_SIZE)
      pctx.save()
      pctx.beginPath()
      pctx.arc(CROP_SIZE / 2, CROP_SIZE / 2, CROP_SIZE / 2, 0, Math.PI * 2)
      pctx.clip()
      pctx.drawImage(image, 0, 0, CROP_SIZE, CROP_SIZE)
      pctx.restore()
    } catch {
      /* ignore */
    }
  }

  const initFromExisting = async () => {
    const sourceCandidate = existingFullAvatarUrl || existingAvatarUrl
    if (!sourceCandidate) {
      draw()
      await drawExistingPreview(existingAvatarUrl)
      return
    }
    try {
      const file = await urlToFile(
        sourceCandidate,
        existingFullAvatarUrl ? "full-avatar.png" : "avatar.png",
      )
      await initSource(file)
      if (existingFullAvatarUrl && existingAvatarUrl) {
        await drawExistingPreview(existingAvatarUrl)
      }
    } catch {
      clearSource()
      draw()
      await drawExistingPreview(existingAvatarUrl)
    }
  }

  /**
   * 仅在弹窗打开或外部文件/头像 URL 变化时初始化图源，拖动裁剪框不重新拉图。
   */
  useEffect(() => {
    if (!visible) {
      clearSource()
      return
    }
    let cancelled = false
    void (async () => {
      if (sourceFile) {
        try {
          if (!cancelled) await initSource(sourceFile)
        } catch {
          showMessage("图片读取失败，请换一张试试", "error")
          if (!cancelled) await initFromExisting()
        }
      } else {
        await initFromExisting()
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 刻意只跟可见性与输入源走，避免 draw/state 回流
  }, [visible, sourceFile, existingAvatarUrl, existingFullAvatarUrl])

  const getCanvasPoint = (event: React.PointerEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) * STAGE_SIZE) / rect.width,
      y: ((event.clientY - rect.top) * STAGE_SIZE) / rect.height,
    }
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (!imageRef.current) return
    event.preventDefault()
    event.stopPropagation()
    const pt = getCanvasPoint(event)
    const { cropX, cropY } = viewRef.current
    if (pt.x < cropX || pt.x > cropX + CROP_SIZE || pt.y < cropY || pt.y > cropY + CROP_SIZE) return
    dragRef.current = { offsetX: pt.x - cropX, offsetY: pt.y - cropY }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    event.preventDefault()
    event.stopPropagation()
    const pt = getCanvasPoint(event)
    viewRef.current.cropX = clamp(pt.x - drag.offsetX, 0, STAGE_SIZE - CROP_SIZE)
    viewRef.current.cropY = clamp(pt.y - drag.offsetY, 0, STAGE_SIZE - CROP_SIZE)
    draw()
  }

  const onPointerUp = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setLabelPos({ x: viewRef.current.cropX, y: viewRef.current.cropY })
  }

  const changeZoom = (delta: number) => {
    if (!imageRef.current) return
    const view = viewRef.current
    view.zoom = Number(Math.min(view.maxZoom, Math.max(view.minZoom, view.zoom + delta)).toFixed(3))
    draw()
  }

  const changeRotate = (delta: number) => {
    if (!imageRef.current) return
    const view = viewRef.current
    view.rotate = (view.rotate + delta + 360) % 360
    const fit = getCoverZoom(imageRef.current, view.rotate)
    view.minZoom = Number(fit.toFixed(3))
    view.maxZoom = Number((fit * 4).toFixed(3))
    if (view.zoom < view.minZoom) view.zoom = view.minZoom
    draw()
  }

  /**
   * 选择本地图片并载入裁剪画布。
   *
   * @param event 文件 input 的 change 事件
   */
  const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      showMessage("请选择图片文件", "warning")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showMessage("图片大小不能超过 5MB", "warning")
      return
    }
    try {
      await initSource(file)
    } catch {
      showMessage("图片读取失败，请换一张试试", "error")
    }
  }

  /**
   * 按当前裁剪框导出 PNG 并回调 onConfirm。
   */
  const handleConfirm = async () => {
    const image = imageRef.current
    const source = currentFileRef.current
    if (!image || !source) {
      showMessage("请先选择图片", "warning")
      return
    }
    setInnerConfirming(true)
    try {
      const { zoom, rotate, cropX, cropY } = viewRef.current
      const temp = document.createElement("canvas")
      temp.width = STAGE_SIZE
      temp.height = STAGE_SIZE
      const tctx = temp.getContext("2d")
      if (!tctx) throw new Error("无法创建临时画布")
      tctx.save()
      paintImage(tctx, image, zoom, rotate)
      tctx.restore()

      const output = document.createElement("canvas")
      output.width = CROP_SIZE
      output.height = CROP_SIZE
      const ctx = output.getContext("2d")
      if (!ctx) throw new Error("无法创建画布")
      ctx.drawImage(temp, cropX, cropY, CROP_SIZE, CROP_SIZE, 0, 0, CROP_SIZE, CROP_SIZE)

      const croppedFile = await canvasToFile(output, "avatar.png")
      await onConfirm({
        file: croppedFile,
        full: source,
        previewUrl: URL.createObjectURL(croppedFile),
      })
    } catch (error) {
      console.error(error)
      showMessage("裁剪失败，请重试", "error")
    } finally {
      setInnerConfirming(false)
    }
  }

  const busy = confirming || innerConfirming

  return (
    <BasicDialog
      visible={visible}
      header="修改头像"
      width={800}
      footer={false}
      destroyOnClose
      draggable
      preventScrollThrough
      dialogClassName="avatar-crop-dialog"
      onClose={() => {
        if (busy) return
        onClose()
      }}
    >
      {/*
        1) 内容区不参与滚动（overflow + 拦 wheel）
        2) 拦 mousedown/touchstart 冒泡，避免 TDesign 整卡拖拽抢走裁剪；标题栏仍可拖弹框
      */}
      <div
        className="avatar-crop-dialog__content flex flex-col gap-4 overflow-hidden"
        onWheel={(e) => {
          e.preventDefault()
          e.stopPropagation()
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          className="hidden"
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          onChange={(e) => void onFileChange(e)}
        />

        <div className="flex items-center justify-center gap-14 max-[860px]:flex-col max-[860px]:gap-6">
          <div className="relative h-[360px] w-[360px] shrink-0 leading-[0] max-[860px]:h-[min(360px,78vw)] max-[860px]:w-[min(360px,78vw)]">
            <canvas
              ref={canvasRef}
              className="block h-[360px] w-[360px] cursor-move touch-none select-none border border-[#f0f0f0] bg-[#fafafa] active:cursor-grabbing max-[860px]:h-[min(360px,78vw)] max-[860px]:w-[min(360px,78vw)]"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onWheel={(e) => {
                e.preventDefault()
                changeZoom(e.deltaY > 0 ? -0.08 : 0.08)
              }}
            />
            <span
              className="pointer-events-none absolute z-2 box-border h-[22px] rounded-sm bg-black/75 px-2 text-xs leading-[22px] whitespace-nowrap text-white"
              style={{ top: Math.max(0, labelPos.y - 22), left: labelPos.x }}
            >
              {CROP_SIZE} × {CROP_SIZE}
            </span>
          </div>
          <div className="flex h-[200px] w-[200px] shrink-0 items-center justify-center">
            <canvas ref={previewRef} className="avatar-crop__preview" width={CROP_SIZE} height={CROP_SIZE} />
          </div>
        </div>

        <div className="avatar-crop-dialog__toolbar flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon={<UploadIcon />} onClick={() => fileInputRef.current?.click()}>
              选择
            </Button>
            <Button
              variant="outline"
              shape="square"
              icon={<ZoomInIcon />}
              disabled={!hasImage}
              onClick={() => changeZoom(0.12)}
            />
            <Button
              variant="outline"
              shape="square"
              icon={<ZoomOutIcon />}
              disabled={!hasImage}
              onClick={() => changeZoom(-0.12)}
            />
            <Button
              variant="outline"
              shape="square"
              icon={<RollbackIcon />}
              disabled={!hasImage}
              onClick={() => changeRotate(-90)}
            />
            <Button
              variant="outline"
              shape="square"
              icon={<RollfrontIcon />}
              disabled={!hasImage}
              onClick={() => changeRotate(90)}
            />
          </div>
          <Button theme="primary" loading={busy} onClick={() => void handleConfirm()}>
            提交
          </Button>
        </div>
      </div>
    </BasicDialog>
  )
}
