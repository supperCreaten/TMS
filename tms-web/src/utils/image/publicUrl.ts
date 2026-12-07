function sniffImageMimeFromBytes(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString() === "RIFF" &&
    bytes.subarray(8, 12).toString() === "WEBP"
  ) {
    return "image/webp";
  }
  return "image/png";
}

/** userInfo 下发纯 base64（无 data: 前缀）时转为 img 可用的 data URL */
function tryPureBase64ImageToDataUrl(s: string): string | undefined {
  const compact = s.replace(/\s/g, "");
  if (compact.length < 24 || !/^[A-Za-z0-9+/]+=*$/.test(compact)) {
    return undefined;
  }
  try {
    const bin = atob(compact);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const mime = sniffImageMimeFromBytes(bytes);
    return `data:${mime};base64,${compact}`;
  } catch {
    return undefined;
  }
}

/**
 * 将相对路径、绝对 URL、data URL 或纯 base64 头像转为 img 可用的地址。
 * /profile 类资源会按 VITE_API_URL 与 /api 前缀规则拼接。
 *
 * @param path 后端下发的路径或图片内容
 * @returns 可展示的 URL；无效或空输入时返回 undefined
 */
export function resolvePublicUrl(path?: unknown): string | undefined {
  if (path == null || path === "") {
    return undefined;
  }
  if (typeof path !== "string") {
    return undefined;
  }
  const s = path.trim();
  if (!s) {
    return undefined;
  }
  if (/^https?:\/\//i.test(s) || s.startsWith("data:")) {
    return s;
  }
  const fromB64 = tryPureBase64ImageToDataUrl(s);
  if (fromB64) {
    return fromB64;
  }
  const p = s.startsWith("/") ? s : `/${s}`;
  /**
   * 后端 servlet.context-path=/api，ResourcesConfig 映射的是 /profile/**，
   * 实际可访问路径为 /api/profile/**。库里仍存 /profile/...，展示时补上前缀。
   */
  const resourcePath =
    p === "/profile" || p.startsWith("/profile/") ? `/api${p}` : p;
  const base = `${import.meta.env.VITE_API_URL ?? ""}`.trim().replace(/\/$/, "");
  // 绝对 API 根已带 /api 时，避免拼成 /api/api/profile
  if (base && (base.endsWith("/api") || /\/api$/i.test(base))) {
    const stripped = resourcePath.startsWith("/api/")
      ? resourcePath.slice(4)
      : resourcePath;
    return `${base}${stripped}`;
  }
  if (!base || base === "/") {
    return resourcePath;
  }
  return `${base}${resourcePath}`;
}
