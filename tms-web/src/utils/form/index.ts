type FormValueApi = {
  reset: () => void
  setFieldsValue: (values: Record<string, unknown>) => void
}

/** setFormsValues 仅依赖 setFieldsValue */
export type SetFormValuesEntry = {
  form: Pick<FormValueApi, "setFieldsValue">
  values: object
}

/**
 * 依次重置多个表单到初始值。
 *
 * @param forms 带 reset 方法的表单实例列表
 */
export function resetForms(forms: FormValueApi[]) {
  forms.forEach((form) => form.reset())
}

/**
 * 按条目向各表单写入对应的字段值。
 *
 * @param entries 表单实例与其 values 的配对列表
 */
export function setFormsValues(entries: SetFormValuesEntry[]) {
  entries.forEach(({ form, values }) => {
    form.setFieldsValue(values as Record<string, unknown>)
  })
}

export type PickFormValuesOptions<T extends object> = {
  /** 表单字段 <- 详情字段；仅换名，不改值 */
  alias?: Partial<Record<keyof T & string, string>>
  /** 不参与回填的字段（如 password） */
  skip?: Array<keyof T & string>
}

/**
 * 按表单初始结构从详情取值，供 setFieldsValue 使用。
 * 只保留 initial 已有 key；null / undefined / "" 不覆盖初始值；保留 0 / false。
 * 不做类型转换。
 *
 * @param initial 表单初始值（同时作为字段白名单）
 * @param source 详情数据
 * @param options 别名、跳过字段
 * @returns 可直接 setFieldsValue 的新对象
 */
export function pickFormValues<T extends object>(
  initial: T,
  source?: object | null,
  options?: PickFormValuesOptions<T>,
): T {
  const src = (source || {}) as Record<string, unknown>
  const alias = (options?.alias || {}) as Partial<Record<string, string>>
  const skip = new Set((options?.skip || []) as string[])
  const next = { ...initial } as Record<string, unknown>

  for (const key of Object.keys(initial)) {
    if (skip.has(key)) continue
    const fromKey = alias[key] || key
    const value = src[fromKey]
    if (value != null && value !== "") {
      next[key] = value
    }
  }

  return next as T
}

/**
 * 合并多个表单的 getFieldsValue(true) 结果为单个对象。
 *
 * @param forms 带 getFieldsValue 的表单实例列表
 * @returns 后写覆盖前写的合并字段对象
 */
export function mergeFormValues<T extends object>(
  forms: Array<{ getFieldsValue: (all: true) => Record<string, unknown> }>,
): T {
  return forms
    .map((form) => form.getFieldsValue(true))
    .reduce<Record<string, unknown>>((acc, curr) => ({ ...acc, ...curr }), {}) as T
}

/**
 * 并行校验多个表单，全部通过返回 true
 *
 * @param forms 带 validate 的表单实例列表
 * @returns 是否全部通过
 */
export async function validateForms(forms: Array<{ validate: () => Promise<true | unknown> }>) {
  const results = await Promise.all(forms.map((form) => form.validate()))
  return results.every((item) => item === true)
}
