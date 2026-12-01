type FormValueApi = {
  reset: () => void
  setFieldsValue: (values: Record<string, unknown>) => void
}

export type SetFormValuesEntry = {
  form: FormValueApi
  values: object
}

/** 重置多个表单 */
export function resetForms(forms: FormValueApi[]) {
  forms.forEach((form) => form.reset())
}

/** 按显式对象项向各表单写入对应值 */
export function setFormsValues(entries: SetFormValuesEntry[]) {
  entries.forEach(({ form, values }) => {
    form.setFieldsValue(values as Record<string, unknown>)
  })
}

/** 合并多个表单的字段值 */
export function mergeFormValues<T extends object>(
  forms: Array<{ getFieldsValue: (all: true) => Record<string, unknown> }>,
): T {
  return forms
    .map((form) => form.getFieldsValue(true))
    .reduce<Record<string, unknown>>((acc, curr) => ({ ...acc, ...curr }), {}) as T
}
