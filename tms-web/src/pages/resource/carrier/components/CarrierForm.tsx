import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button, Form } from "tdesign-react"
import { getCarrierDetail, insertCarrier, updateCarrier } from "@/api/carrier"
import ContentSection from "@/components/ContentSection"
import { useCloseTab } from "@/hooks/use-close-tab"
import type { PageType } from "@/interface"
import { mergeFormValues, resetForms, setFormsValues, validateForms } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import { buildContactFormConfig, buildFinanceBankFormConfig, ResourceFormSections } from "../../formShared"
import {
  buildCarrierBasicFormConfig,
  buildCarrierContractFormConfig,
  buildCarrierPayload,
  getCarrierFormValueEntries,
  type CarrierFormModel,
} from "./carrierFormConfig"

type CarrierFormProps = {
  mode: Extract<PageType, "create" | "edit">
}

const LIST_PATH = "/resource/carrier"

/**
 * 承运商新增 / 修改共用表单页
 *
 * @param props mode=create|edit
 */
export default function CarrierForm(props: CarrierFormProps) {
  const { mode } = props
  const [searchParams] = useSearchParams()
  const closeTab = useCloseTab()
  const [baseInfoForm] = Form.useForm()
  const [contactForm] = Form.useForm()
  const [financeForm] = Form.useForm()
  const [contractForm] = Form.useForm()
  const formRefs = useMemo(
    () => ({
      basic: baseInfoForm,
      contact: contactForm,
      finance: financeForm,
      contract: contractForm,
    }),
    [baseInfoForm, contactForm, financeForm, contractForm],
  )
  const forms = useMemo(
    () => [baseInfoForm, contactForm, financeForm, contractForm],
    [baseInfoForm, contactForm, financeForm, contractForm],
  )
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = mode === "edit"
  const carrierId = isEdit ? (searchParams.get("carrierId") ?? undefined) : undefined

  const sections = useMemo(
    () => [
      { title: "基础信息", form: baseInfoForm, formConfig: buildCarrierBasicFormConfig(false) },
      { title: "联系人信息", form: contactForm, formConfig: buildContactFormConfig(false) },
      { title: "结算与财务", form: financeForm, formConfig: buildFinanceBankFormConfig(false) },
      { title: "合同信息", form: contractForm, formConfig: buildCarrierContractFormConfig(false) },
    ],
    [baseInfoForm, contactForm, financeForm, contractForm],
  )

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      try {
        resetForms(forms)
        if (!isEdit || !carrierId) {
          setFormsValues(getCarrierFormValueEntries(formRefs))
          return
        }
        const data = await getCarrierDetail(carrierId)
        setFormsValues(getCarrierFormValueEntries(formRefs, data ?? {}))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [carrierId, isEdit, forms, formRefs])

  const handleSubmit = async () => {
    if (isEdit && !carrierId) {
      showMessage("缺少承运商 ID", "warning")
      return
    }
    if (!(await validateForms(forms))) return
    setSubmitting(true)
    try {
      const values = mergeFormValues<CarrierFormModel>(forms)
      const payload = buildCarrierPayload(values, carrierId)
      if (isEdit) {
        await updateCarrier(payload)
        showMessage("修改承运商成功", "success")
      } else {
        await insertCarrier(payload)
        showMessage("新增承运商成功", "success")
      }
      closeTab({ path: LIST_PATH, refresh: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ContentSection loading={loading}>
      <ContentSection.Content>
        <ResourceFormSections sections={sections} labelWidth={130} />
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
