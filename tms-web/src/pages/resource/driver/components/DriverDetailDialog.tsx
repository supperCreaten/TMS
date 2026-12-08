import { useEffect, useMemo, useState } from "react"
import { Button, Form, Loading, Select } from "tdesign-react"
import { getDriverDetail } from "@/api/driver"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { DriverDetailDialogProps, FormConfig } from "@/interface"
import FileUrlUpload from "../../components/FileUrlUpload"
import { pickFormValues, resetForms, setFormsValues } from "@/utils/form"
import { DRIVER_STATUS_OPTIONS, GENDER_OPTIONS, LICENSE_TYPE_OPTIONS } from "../../constants"

export type { DriverDetailDialogProps } from "@/interface"

/**
 * 司机详情弹窗（只读）
 *
 * @param props 司机 id 与显隐
 */
export default function DriverDetailDialog(props: DriverDetailDialogProps) {
  const { visible, driverId, onClose } = props
  const [baseInfoForm] = Form.useForm()
  const [credentialForm] = Form.useForm()
  const [loading, setLoading] = useState(false)

  /**
   * 基础信息表单字段配置
   *
   * @returns 基础信息表单项
   */

  const basicFormConfig = useMemo(
    (): FormConfig[] => [
      { label: "司机编号", name: "driverNo", component: <InputText disabled /> },
      { label: "司机姓名", name: "driverName", component: <InputText disabled /> },
      { label: "身份证号", name: "idCardNo", component: <InputText disabled /> },
      { label: "性别", name: "gender", component: <Select disabled options={GENDER_OPTIONS} /> },
      { label: "驾照类型", name: "licenseType", component: <Select disabled options={LICENSE_TYPE_OPTIONS} /> },
      { label: "驾龄", name: "drivingYears", component: <InputText disabled /> },
      { label: "公司名称", name: "companyName", component: <InputText disabled /> },
      { label: "司机状态", name: "status", component: <Select disabled options={DRIVER_STATUS_OPTIONS} /> },
      { label: "手机号码", name: "phone", component: <InputText disabled /> },
      { label: "紧急联系人", name: "emergencyContact", component: <InputText disabled /> },
      { label: "联系人电话", name: "emergencyPhone", component: <InputText disabled /> },
      { label: "创建时间", name: "createTime", component: <InputText disabled /> },
      { label: "家庭地址", name: "address", colProps: { span: 12 }, component: <InputText disabled /> },
      {
        label: "备注信息",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText textarea disabled autosize={{ minRows: 2, maxRows: 4 }} />,
      },
    ],
    [],
  )

  /**
   * 证件影像表单字段配置
   *
   * @returns 证件上传表单项
   */

  const credentialFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "身份证",
        name: "idCardFrontUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="身份证正面" disabled />,
      },
      {
        label: " ",
        name: "idCardBackUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="身份证反面" disabled />,
      },
      {
        label: "驾驶证",
        name: "licenseFrontUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="驾驶证主页" disabled />,
      },
      {
        label: " ",
        name: "licenseBackUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="驾驶证副页" disabled />,
      },
    ],
    [],
  )

  useEffect(() => {
    if (!visible || driverId == null) return
    const init = async () => {
      setLoading(true)
      resetForms([baseInfoForm, credentialForm])
      try {
        const data = await getDriverDetail(driverId)
        const values = pickFormValues({ ...(data ?? {}), status: "0" }, data)
        values.status = `${values.status ?? "0"}`
        setFormsValues([
          { form: baseInfoForm, values },
          { form: credentialForm, values },
        ])
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [visible, driverId])

  return (
    <BasicDialog
      visible={visible}
      header="司机详情"
      width={1200}
      footer={
        <Button variant="outline" onClick={onClose}>
          关闭
        </Button>
      }
      onClose={onClose}
    >
      <Loading loading={loading} showOverlay text="正在加载中...">
        <div className="flex flex-col gap-3">
          <LayoutTitle title="基础信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm form={baseInfoForm} formConfig={basicFormConfig} labelWidth={110} gutter={[16, 0]} />
          </LayoutTitle>
          <LayoutTitle title="证件信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm form={credentialForm} formConfig={credentialFormConfig} labelWidth={110} gutter={[16, 0]} />
          </LayoutTitle>
        </div>
      </Loading>
    </BasicDialog>
  )
}
