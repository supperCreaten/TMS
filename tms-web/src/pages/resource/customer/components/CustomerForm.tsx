import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button, Form } from "tdesign-react"
import { getCustomerDetail, insertCustomer, updateCustomer } from "@/api/customer"
import ContentSection from "@/components/ContentSection"
import { useCloseTab } from "@/hooks/use-close-tab"
import type { PageType } from "@/interface"
import { mergeFormValues, resetForms, setFormsValues, validateForms } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import { buildContactFormConfig, ResourceFormSections } from "../../formShared"
import {
  buildCustomerBasicFormConfig,
  buildCustomerFinanceFormConfig,
  buildCustomerPayload,
  getCustomerFormValueEntries,
  type CustomerFormModel,
} from "./customerFormConfig"

type CustomerFormProps = {
  mode: Extract<PageType, "create" | "edit">
}

const LIST_PATH = "/resource/customer"

/**
 * 客户新增 / 修改共用表单页
 *
 * @param props mode=create|edit
 */
export default function CustomerForm(props: CustomerFormProps) {
  const { mode } = props
  const [searchParams] = useSearchParams()
  const closeTab = useCloseTab()
  const [baseInfoForm] = Form.useForm()
  const [contactForm] = Form.useForm()
  const [financeForm] = Form.useForm()
  const formRefs = useMemo(
    () => ({ basic: baseInfoForm, contact: contactForm, finance: financeForm }),
    [baseInfoForm, contactForm, financeForm],
  )
  const forms = useMemo(() => [baseInfoForm, contactForm, financeForm], [baseInfoForm, contactForm, financeForm])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = mode === "edit"
  const customerId = isEdit ? (searchParams.get("customerId") ?? undefined) : undefined

  const sections = useMemo(
    () => [
      { title: "基础信息", form: baseInfoForm, formConfig: buildCustomerBasicFormConfig(false) },
      { title: "联系人信息", form: contactForm, formConfig: buildContactFormConfig(false) },
      { title: "结算与财务", form: financeForm, formConfig: buildCustomerFinanceFormConfig(financeForm, false) },
    ],
    [baseInfoForm, contactForm, financeForm],
  )

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      try {
        resetForms(forms)
        if (!isEdit || !customerId) {
          setFormsValues(getCustomerFormValueEntries(formRefs))
          return
        }
        const data = await getCustomerDetail(customerId)
        setFormsValues(getCustomerFormValueEntries(formRefs, data ?? {}))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [customerId, isEdit, forms, formRefs])

  const handleSubmit = async () => {
    if (isEdit && !customerId) {
      showMessage("缺少客户 ID", "warning")
      return
    }
    if (!(await validateForms(forms))) return
    setSubmitting(true)
    try {
      const values = mergeFormValues<CustomerFormModel>(forms)
      const payload = buildCustomerPayload(values, customerId)
      if (isEdit) {
        await updateCustomer(payload)
        showMessage("修改客户成功", "success")
      } else {
        await insertCustomer(payload)
        showMessage("新增客户成功", "success")
      }
      closeTab({ path: LIST_PATH, refresh: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ContentSection loading={loading}>
      <ContentSection.Content>
        <ResourceFormSections sections={sections} labelWidth={110} />
      </ContentSection.Content>
      <ContentSection.Footer>
        <Button theme="default" onClick={() => closeTab({ path: LIST_PATH })}>
          关闭
        </Button>
        <Button theme="primary" loading={submitting} onClick={() => void handleSubmit()}>
          保存
        </Button>
      </ContentSection.Footer>
    </ContentSection>
  )
}
