import CryptoJS from 'crypto-js';

const AES_KEY = CryptoJS.enc.Utf8.parse('mm7h3ck87ugk9l4a');
const AES_IV = CryptoJS.enc.Utf8.parse('jxkvxz97409u3m8c');

/** 与 tms-web / 后端一致的 AES-CBC 加密 */
export function aesEncrypt(plain: string): string {
  return CryptoJS.AES.encrypt(plain, AES_KEY, {
    iv: AES_IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  }).toString();
}
