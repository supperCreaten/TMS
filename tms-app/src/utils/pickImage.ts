import { Platform } from "react-native"

export type PickedImage = {
  uri: string
  name: string
  type: string
  fileObject?: File
}

/** 选择一张图片（Web 用 file input；原生若已安装 expo-image-picker 则调用） */
export async function pickImage(): Promise<PickedImage | null> {
  if (Platform.OS === "web" && typeof document !== "undefined") {
    return pickImageWeb()
  }
  try {
    const mod = (await import(
      /* webpackIgnore: true */ "expo-image-picker" as string
    )) as {
      requestMediaLibraryPermissionsAsync: () => Promise<{ granted: boolean }>
      launchImageLibraryAsync: (options: Record<string, unknown>) => Promise<{
        canceled?: boolean
        assets?: Array<{ uri: string; fileName?: string | null; mimeType?: string }>
      }>
    }
    const permission = await mod.requestMediaLibraryPermissionsAsync()
    if (!permission?.granted) {
      return null
    }
    const result = await mod.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: false,
    })
    if (result?.canceled || !result?.assets?.length) return null
    const asset = result?.assets?.[0]
    if (!asset?.uri) return null
    return {
      uri: asset?.uri,
      name: asset?.fileName ?? `image_${Date.now()}.jpg`,
      type: asset?.mimeType ?? "image/jpeg",
    }
  } catch {
    return pickImageWeb()
  }
}

function pickImageWeb(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      resolve(null)
      return
    }
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) {
        resolve(null)
        return
      }
      resolve({
        uri: URL.createObjectURL(file),
        name: file?.name ?? `image_${Date.now()}.jpg`,
        type: file?.type ?? "image/jpeg",
        fileObject: file,
      })
    }
    input.click()
  })
}
