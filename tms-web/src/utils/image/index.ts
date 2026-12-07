export { createImage, getRadianAngle, cropVisibleRegion, type VisibleCropInput } from "./cropImage";
export { resolvePublicUrl } from "./publicUrl";

/**
 * 将 Blob 读为 Data URL（base64）字符串。
 *
 * @param file 待读取的二进制文件
 * @returns Data URL 字符串
 */
export const getBase64 = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
