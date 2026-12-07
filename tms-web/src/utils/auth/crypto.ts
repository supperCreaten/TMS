import crypto from "crypto-js";

/**
 * 使用固定密钥与 IV 的 AES-CBC 加密字符串（登录账号/密码等）。
 *
 * @param str 明文
 * @returns Base64 密文；空串时返回 undefined
 */
export function aesEncrypt(str: string) {
  if (!str) return;
  const key = crypto.enc.Utf8.parse("mm7h3ck87ugk9l4a"); // 128位密钥
  const iv = crypto.enc.Utf8.parse("jxkvxz97409u3m8c"); // 初始化向量
  const encrypted = crypto.AES.encrypt(str, key, {
    iv: iv,
    mode: crypto.mode.CBC,
    padding: crypto.pad.Pkcs7,
  });
  return encrypted.toString();
}
