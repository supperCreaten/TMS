import { useState } from "react"
import { Button, Upload, type UploadFile, type UploadProps } from "tdesign-react"
import { uploadApi } from "@/api/common"
import { showMessage } from "@/utils/methods"

type FileUrlUploadProps = {
  value?: string
  onChange?: (url?: string) => void
  accept?: string
  tip?: string
  /** image | file */
  theme?: "image" | "file"
  /** 详情只读时禁用上传 */
  disabled?: boolean
}

/**
 * 上传文件并将返回 url 写回表单字段
 *
 * @param props 受控 url、主题与禁用态
 */
export default function FileUrlUpload(props: FileUrlUploadProps) {
  const { value, onChange, accept, tip, theme = "file", disabled = false } = props
  const [loading, setLoading] = useState(false)

  /**
   * 自定义上传：调用接口后将 url 回写表单
   *
   * @param file 待上传文件
   * @returns 上传结果
   */

  const requestMethod: UploadProps["requestMethod"] = async (file) => {
    const uploadFile = file as UploadFile
    const blob = uploadFile.raw
    if (!blob) {
      return { status: "fail", error: "文件无效", response: {} }
    }
    const formData = new FormData()
    formData.append("file", blob)
    setLoading(true)
    try {
      const data = (await uploadApi(formData)) ?? {}
      const url = data.url
      if (!url) {
        return { status: "fail", error: "上传失败", response: {} }
      }
      onChange?.(url)
      return { status: "success", response: { url } }
    } catch {
      return { status: "fail", error: "上传失败", response: {} }
    } finally {
      setLoading(false)
    }
  }

  if (theme === "image") {
    return (
      <div>
        <Upload
          theme="image"
          accept={accept ?? "image/*"}
          disabled={disabled || loading}
          requestMethod={requestMethod}
          showUploadProgress={false}
          tips={tip}
          files={value ? [{ name: "license", url: value, status: "success" }] : []}
          onRemove={disabled ? undefined : () => onChange?.(undefined)}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Upload
        theme="file"
        accept={accept}
        disabled={disabled || loading}
        requestMethod={requestMethod}
        showUploadProgress={false}
        multiple={false}
        autoUpload
      >
        <Button theme="default" variant="outline" loading={loading} disabled={disabled}>
          选择文件
        </Button>
      </Upload>
      {value ? (
        <a
          className="max-w-60 truncate text-(--td-brand-color)"
          href={value}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          已上传附件
        </a>
      ) : null}
      {value && !disabled ? (
        <Button
          theme="danger"
          variant="text"
          onClick={() => {
            onChange?.(undefined)
            showMessage("已清除附件", "success")
          }}
        >
          清除
        </Button>
      ) : null}
      {tip ? <span className="w-full text-xs text-(--td-text-color-placeholder)">{tip}</span> : null}
    </div>
  )
}
