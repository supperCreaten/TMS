import { getAccessToken } from "../utils/token"
import { API_BASE_URL } from "../config/env"
import { ApiError } from "../interface"
import { useLoadingStore } from "../store/loadingStore"

export type UploadResult = {
  url?: string
  fileName?: string
  fileId?: number | string
}

/**
 * 上传图片/文件，返回后端存储路径（通常为 /profile/...）
 */
export async function uploadFile(file: {
  uri: string
  name?: string
  type?: string
  /** Web 下可直接传 File */
  fileObject?: File
}): Promise<string> {
  const form = new FormData()
  if (file.fileObject) {
    form.append("file", file.fileObject)
  } else {
    form.append("file", {
      uri: file.uri,
      name: file?.name ?? `upload_${Date.now()}.jpg`,
      type: file?.type ?? "image/jpeg",
    } as unknown as Blob)
  }

  const token = getAccessToken()
  useLoadingStore.getState().begin()
  try {
    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
      credentials: "include",
    })

    const json = (await response.json().catch(() => null)) as {
      code?: number
      msg?: string
      data?: UploadResult
    } | null

    if (!response?.ok || !json || json?.code !== 200) {
      throw new ApiError(json?.msg ?? `上传失败(${response?.status})`, json?.code ?? response?.status)
    }
    const url = json?.data?.url ?? json?.data?.fileName
    if (!url) {
      throw new ApiError("上传成功但未返回文件地址")
    }
    // 若返回绝对 URL，截出 /profile 相对路径便于入库
    const idx = url.indexOf("/profile/")
    if (idx >= 0) return url.slice(idx)
    return url
  } finally {
    useLoadingStore.getState().end()
  }
}
