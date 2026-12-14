import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button, Form } from "tdesign-react"
import { getCarrierDetail } from "@/api/carrier"
import ContentSection from "@/components/ContentSection"
import { useCloseTab } from "@/hooks/use-close-tab"
import { setFormsValues } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import {
  buildContactFormConfig,
  buildFinanceBankFormConfig,
  ResourceFormSections,
} from "../../formShared"
import {
  buildCarrierBasicFormConfig,
  buildCarrierContractFormConfig,
  getCarrierFormValueEntries,
} from "../components/carrierFormConfig"

const LIST_PATH = "/resource/carrier"

/**
 * 承运商详情页（只读）
 */
export default function CarrierDetailPage() {
  const [searchParams] = useSearchParams()
  const closeTab = useCloseTab()
  const [baseInfoForm] = Form.useForm()
  const [contactForm] = Form.useForm()
  const [financeForm] = Form.useForm()
  const [contractForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const carrierId = searchParams.get("carrierId") ?? undefined

  const sections = useMemo(
    () => [
      { title: "基础信息", form: baseInfoForm, formConfig: buildCarrierBasicFormConfig(true) },
      { title: "联系人信息", form: contactForm, formConfig: buildContactFormConfig(true) },
      { title: "结算与财务", form: financeForm, formConfig: buildFinanceBankFormConfig(true) },
      { title: "合同信息", form: contractForm, formConfig: buildCarrierContractFormConfig(true) },
    ],
    [baseInfoForm, contactForm, financeForm, contractForm],
  )

  useEffect(() => {
    const init = async () => {
      if (!carrierId) {
        showMessage("缺少承运商 ID", "warning")
        closeTab({ path: LIST_PATH })
        return
      }
      setLoading(true)
      try {
        const data = await getCarrierDetail(carrierId)
        setFormsValues(
          getCarrierFormValueEntries(
            {
              basic: baseInfoForm,
              contact: contactForm,
              finance: financeForm,
              contract: contractForm,
            },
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
        <ResourceFormSections sections={sections} labelWidth={130} />
      </ContentSection.Content>
      <ContentSection.Footer>
        <Button theme="default" onClick={() => closeTab({ path: LIST_PATH })}>
          关闭
        </Button>
      </ContentSection.Footer>
    </ContentSection>
  )
}
