type FormValueApi = {
  reset: () => void
  setFieldsValue: (values: Record<string, unknown>) => void
}

export type SetFormValuesEntry = {
  form: FormValueApi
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
