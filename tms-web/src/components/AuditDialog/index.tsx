import { useEffect, useMemo } from "react"
import { Form, Radio } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { AuditDialogProps, AuditResult, FormConfig } from "@/interface"
import { resetForms } from "@/utils/form"
import { showMessage } from "@/utils/methods"

export type { AuditDialogProps, AuditResult, AuditSubmitPayload } from "@/interface"

const AUDIT_RESULT_OPTIONS = [
  { label: "同意", value: "approve" satisfies AuditResult },
  { label: "驳回", value: "reject" satisfies AuditResult },
]

/**
 * 通用审核弹窗：上方放业务详情（children），下方固定审批意见（同意/驳回，驳回须填批注）
 */
export default function AuditDialog(props: AuditDialogProps) {
  const {
    visible,
    header,
    width = 960,
    children,
    auditTitle = "审批意见",
    labelWidth = 110,
    defaultResult = "approve",
    remarkMaxLength = 200,
    confirmText = "提交",
    cancelText = "取消",
    onClose,
    onApprove,
    onReject,
  } = props

  const [auditForm] = Form.useForm()
  const auditResult = Form.useWatch("auditResult", auditForm) as AuditResult | undefined

  useEffect(() => {
    if (!visible) return
    resetForms([auditForm])
    auditForm.setFieldsValue({ auditResult: defaultResult, remark: "" })
  }, [visible, defaultResult, auditForm])

  const auditFormConfig = useMemo((): FormConfig[] => {
    const rejectRequired = auditResult === "reject"
    return [
      {
        label: "审批意见",
        name: "auditResult",
        required: true,
        rules: [{ required: true, message: "请选择审批意见" }],
        component: <Radio.Group options={AUDIT_RESULT_OPTIONS} />,
      },
      {
        label: "批注",
        name: "remark",
        required: rejectRequired,
        colProps: { span: 12 },
        rules: rejectRequired ? [{ required: true, message: "驳回时必须填写批注" }] : [],
        component: (
          <InputText
            textarea
            maxlength={remarkMaxLength}
            placeholder={rejectRequired ? "请填写驳回原因" : "选填"}
            autosize={{ minRows: 3, maxRows: 6 }}
          />
        ),
      },
    ]
  }, [auditResult, remarkMaxLength])

  const handleSubmit = async () => {
    const valid = await auditForm.validate()
    if (valid !== true) return

    const values = auditForm.getFieldsValue(true) as {
      auditResult?: AuditResult
      remark?: string
    }
    const remark = `${values.remark ?? ""}`.trim()
    const payload = { remark }

    if (values.auditResult === "reject") {
      if (!remark) {
        showMessage("驳回时必须填写批注", "warning")
        return
      }
      await onReject(payload)
    } else {
      await onApprove(payload)
    }
    onClose(true)
  }

  return (
    <BasicDialog
      visible={visible}
      header={header}
      width={width}
      confirmText={confirmText}
      cancelText={cancelText}
      onSubmit={handleSubmit}
      onClose={() => onClose()}
    >
      <div className="flex flex-col gap-3">
        {children}
        <LayoutTitle title={auditTitle} className="rounded-none bg-transparent" isbodyPPadding="none">
          <BasicForm form={auditForm} formConfig={auditFormConfig} labelWidth={labelWidth} gutter={[16, 16]} />
        </LayoutTitle>
      </div>
    </BasicDialog>
  )
}
