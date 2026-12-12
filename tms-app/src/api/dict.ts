import { http } from "../utils/http"

export type DictItem = {
  id?: number | string
  dictId?: number | string
  dictLabel?: string
  dictValue?: string
  status?: string | number
}

/** 按字典编码查询字段管理中的字典项 */
export async function getDictByCode(dictCode: string) {
  const rows = await http.post<DictItem[]>("/dict/allDict", { dictCode }, {
    auth: true,
    showLoading: false,
  })
  return (rows ?? []).filter((item) => `${item?.status ?? "0"}` === "0")
}
