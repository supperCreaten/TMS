import { useEffect, useMemo, useState } from "react"
import { Form, Loading, Select } from "tdesign-react"
import { getDriverDetail, updateDriver, insertDriver } from "@/api/driver"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import CarrierCompanySelect from "@/components/CarrierCompanySelect"
import type { AddDriverProps, DriverFormValues, FormConfig } from "@/interface"
import { showMessage } from "@/utils/methods"
import FileUrlUpload from "../../components/FileUrlUpload"
import {
  DRIVER_STATUS_OPTIONS,
  GENDER_OPTIONS,
  LICENSE_TYPE_OPTIONS,
  MOBILE_RULES,
  resolveCompanyFields,
} from "../../constants"
import { pickFormValues, mergeFormValues, resetForms, setFormsValues } from "@/utils/form"

export type { AddDriverProps } from "@/interface"

/**
 * 司机新增 / 修改弹窗
 *
 * @param props 弹窗标题、司机 id 与关闭回调
 */
export default function AddDriver(props: AddDriverProps) {
  const { visible, title, driverId, onClose } = props
  const [baseInfoForm] = Form.useForm()
  const [credentialForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = !!driverId

  /**
   * 基础信息表单字段配置
   *
   * @returns 基础信息表单项
   */

  const basicFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "司机姓名",
        name: "driverName",
        rules: [{ required: true, message: "请输入司机姓名" }],
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "身份证号",
        name: "idCardNo",
        rules: [
          { required: true, message: "请输入身份证号" },
          { pattern: /(^\d{15}$)|(^\d{17}[\dXx]$)/, message: "请输入正确的身份证号" },
        ],
        component: <InputText clearable maxlength={18} placeholder="请输入" />,
      },
      {
        label: "性别",
        name: "gender",
        rules: [{ required: true, message: "请选择性别" }],
        component: <Select options={GENDER_OPTIONS} placeholder="请选择" />,
      },
      {
        label: "年龄",
        name: "age",
        rules: [{ required: true, message: "请输入年龄" }],
        component: <InputText clearable positive decimalPlaces={0} placeholder="请输入" />,
      },
      {
        label: "驾照类型",
        name: "licenseType",
        rules: [{ required: true, message: "请选择驾照类型" }],
        component: <Select options={LICENSE_TYPE_OPTIONS} placeholder="请选择" />,
      },
      {
        label: "驾龄",
        name: "drivingYears",
        rules: [{ required: true, message: "请输入驾龄" }],
        component: <InputText clearable positive decimalPlaces={0} placeholder="请输入" />,
      },
      {
        label: "公司名称",
        name: "companyId",
        component: <CarrierCompanySelect form={baseInfoForm} placeholder="请选择" />,
      },
      {
        label: "司机状态",
        name: "status",
        rules: [{ required: true, message: "请选择司机状态" }],
        component: <Select options={DRIVER_STATUS_OPTIONS} placeholder="请选择" />,
      },
      {
        label: "手机号码",
        name: "phone",
        rules: MOBILE_RULES,
        component: <InputText clearable maxlength={11} placeholder="请输入" />,
      },
      {
        label: "紧急联系人",
        name: "emergencyContact",
        rules: [{ required: true, message: "请输入紧急联系人" }],
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "联系人电话",
        name: "emergencyPhone",
        rules: [
          { required: true, message: "请输入联系人电话" },
          { pattern: /^1\d{10}$/, message: "请输入正确的手机号" },
        ],
        component: <InputText clearable maxlength={11} placeholder="请输入" />,
      },
      {
        label: "家庭地址",
        name: "address",
        colProps: { span: 12 },
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "备注信息",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText textarea maxlength={500} autosize={{ minRows: 2, maxRows: 4 }} placeholder="请输入" />,
      },
    ],
    [baseInfoForm],
  )

  /**
   * 证件影像表单字段配置
   *
   * @returns 证件上传表单项
   */

  const credentialFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "身份证正面",
        name: "idCardFrontUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="身份证正面" />,
      },
      {
        label: "身份证反面",
        name: "idCardBackUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="身份证反面" />,
      },
      {
        label: "驾驶证主页",
        name: "licenseFrontUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="驾驶证主页" />,
      },
      {
        label: "驾驶证副页",
        name: "licenseBackUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="驾驶证副页" />,
      },
    ],
    [],
  )

  useEffect(() => {
    if (!driverId) {
      baseInfoForm.setFieldsValue({ status: "0" })
      return
    }
    resetForms([baseInfoForm, credentialForm])
    const init = async () => {
      setLoading(true)
      const data = await getDriverDetail(driverId).finally(() => {
        setLoading(false)
      })
      const values = pickFormValues({ ...(data ?? {}), status: "0" }, data)
      values.status = `${values.status ?? "0"}`
      setFormsValues([
        { form: baseInfoForm, values },
        { form: credentialForm, values },
      ])
    }
    void init()
  }, [])

  /**
   * 校验表单并提交保存
   */

  const handleSubmit = async () => {
    const results = await Promise.all([baseInfoForm.validate(), credentialForm.validate()])
    if (results.some((r) => r !== true)) return
    setSubmitting(true)
    try {
      const values = mergeFormValues<DriverFormValues>([baseInfoForm, credentialForm])
      const payload: Record<string, unknown> = {
        ...(isEdit && driverId ? { driverId } : {}),
        ...values,
        ...resolveCompanyFields(values.companyId, values.companyName),
      }
      if (isEdit) {
        await updateDriver(payload)
      } else {
        await insertDriver(payload)
      }
      showMessage(`${title}成功`, "success")
      onClose(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BasicDialog
      visible={visible}
      header={title}
      width={1200}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <Loading loading={loading} showOverlay text="正在加载中...">
        <div className="flex flex-col gap-3">
          <LayoutTitle title="基础信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm
              form={baseInfoForm}
              formConfig={basicFormConfig}
              labelWidth={110}
              gutter={[16, 0]}
              reserveErrorSpace
            />
          </LayoutTitle>
          <LayoutTitle title="证件信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm
              form={credentialForm}
              formConfig={credentialFormConfig}
              labelWidth={110}
              gutter={[16, 16]}
              reserveErrorSpace
            />
          </LayoutTitle>
        </div>
      </Loading>
    </BasicDialog>
  )
}
