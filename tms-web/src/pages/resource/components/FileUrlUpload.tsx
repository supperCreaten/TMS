import { useState } from "react"
import { BrowseIcon, DeleteIcon } from "tdesign-icons-react"
import { Button, Dialog, Upload, type UploadFile, type UploadProps } from "tdesign-react"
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
  const [previewVisible, setPreviewVisible] = useState(false)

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
      const url = data?.url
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
      <div className="inline-flex w-[132px] flex-col gap-1.5">
        <div className="group relative h-[132px] w-[132px] overflow-hidden rounded-lg border border-dashed border-(--td-component-border) bg-(--td-bg-color-container)">
          {value ? (
            <>
              <img src={value} alt={tip || "证件"} className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                <Button
                  shape="square"
                  variant="text"
                  className="!text-white"
                  icon={<BrowseIcon />}
                  onClick={() => setPreviewVisible(true)}
                />
                {!disabled ? (
                  <Button
                    shape="square"
                    variant="text"
                    className="!text-white"
                    icon={<DeleteIcon />}
                    onClick={() => onChange?.(undefined)}
                  />
                ) : null}
              </div>
            </>
          ) : disabled ? (
            <div className="flex h-full w-full items-center justify-center text-xs text-(--td-text-color-placeholder)">
              暂无图片
            </div>
          ) : (
            <Upload
              theme="image"
              accept={accept ?? "image/*"}
              disabled={loading}
              requestMethod={requestMethod}
              showUploadProgress={false}
              showImageFileName={false}
              files={[]}
              className="!h-full !w-full [&_.t-upload__card-item]:!m-0 [&_.t-upload__card-container]:!h-[130px] [&_.t-upload__card-container]:!w-[130px] [&_.t-upload__card-container]:!rounded-lg [&_.t-upload__card-container]:!border-0"
            />
          )}
        </div>
        {tip ? (
          <span className="line-clamp-2 text-center text-xs leading-4 text-(--td-text-color-secondary)">{tip}</span>
        ) : null}
        <Dialog
          visible={previewVisible}
          header={tip || "预览"}
          footer={false}
          width={720}
          onClose={() => setPreviewVisible(false)}
        >
          {value ? <img src={value} alt={tip || "证件"} className="mx-auto max-h-[70vh] max-w-full object-contain" /> : null}
        </Dialog>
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
