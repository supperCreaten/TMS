import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button, Form } from "tdesign-react"
import { getCustomerDetail } from "@/api/customer"
import ContentSection from "@/components/ContentSection"
import { useCloseTab } from "@/hooks/use-close-tab"
import { setFormsValues } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import { buildContactFormConfig, ResourceFormSections } from "../../formShared"
import {
  buildCustomerBasicFormConfig,
  buildCustomerFinanceFormConfig,
  getCustomerFormValueEntries,
} from "../components/customerFormConfig"

const LIST_PATH = "/resource/customer"

/**
 * 客户详情页（只读）
 */
export default function CustomerDetailPage() {
  const [searchParams] = useSearchParams()
  const closeTab = useCloseTab()
  const [baseInfoForm] = Form.useForm()
  const [contactForm] = Form.useForm()
  const [financeForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const customerId = searchParams.get("customerId") ?? undefined

  const sections = useMemo(
    () => [
      { title: "基础信息", form: baseInfoForm, formConfig: buildCustomerBasicFormConfig(true) },
      { title: "联系人信息", form: contactForm, formConfig: buildContactFormConfig(true) },
      { title: "结算与财务", form: financeForm, formConfig: buildCustomerFinanceFormConfig(financeForm, true) },
    ],
    [baseInfoForm, contactForm, financeForm],
  )

  useEffect(() => {
    const init = async () => {
      if (!customerId) {
        showMessage("缺少客户 ID", "warning")
        closeTab({ path: LIST_PATH })
        return
      }
      setLoading(true)
      try {
        const data = await getCustomerDetail(customerId)
        setFormsValues(
          getCustomerFormValueEntries(
            { basic: baseInfoForm, contact: contactForm, finance: financeForm },
            data,
          ),
        )
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [])

  return (
    <ContentSection loading={loading}>
      <ContentSection.Content>
        <ResourceFormSections sections={sections} labelWidth={110} />
      </ContentSection.Content>
      <ContentSection.Footer>
        <Button theme="default" onClick={() => closeTab({ path: LIST_PATH })}>
          关闭
        </Button>
      </ContentSection.Footer>
    </ContentSection>
  )
}
