/**
 * 字典启用状态：0 正常，1 停用。与 sys_dict.status 一致。
 */
export const DICT_STATUS_OPTIONS = [
  { label: "正常", value: "0" },
  { label: "停用", value: "1" },
]

/**
 * 把接口里的状态值转成表单选项值。
 *
 * @param status 接口状态
 * @returns "0" 或 "1"
 */
export function asDictStatus(status?: string | number) {
  return status == null || status === "" ? "0" : String(status)
}
