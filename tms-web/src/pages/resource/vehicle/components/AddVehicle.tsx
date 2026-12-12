import { useEffect, useMemo, useState } from "react"
import { DatePicker, Form, Loading, Select } from "tdesign-react"
import { getVehicleDetail, updateVehicle, insertVehicle } from "@/api/vehicle"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import CarrierCompanySelect from "@/components/CarrierCompanySelect"
import DriverBindSelect from "@/components/DriverBindSelect"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { AddVehicleProps, FormConfig, VehicleFormValues } from "@/interface"
import { showMessage } from "@/utils/methods"
import FileUrlUpload from "../../components/FileUrlUpload"
import { VEHICLE_LENGTH_OPTIONS, VEHICLE_TYPE_OPTIONS, resolveCompanyFields } from "../../constants"
import { mergeFormValues, resetForms, setFormsValues } from "@/utils/form"

export type { AddVehicleProps } from "@/interface"

/**
 * 车辆新增 / 修改弹窗
 *
 * @param props 弹窗标题、车辆 id 与关闭回调
 */
export default function AddVehicle(props: AddVehicleProps) {
  const { visible, title, vehicleId, onClose } = props
  const [baseInfoForm] = Form.useForm()
  const [otherForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = !!vehicleId

  /**
   * 基础信息表单字段配置
   *
   * @returns 基础信息表单项
   */

  const basicFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "车牌号码",
        name: "plateNo",
        rules: [{ required: true, message: "请输入车牌号码" }],
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "车辆类型",
        name: "vehicleType",
        rules: [{ required: true, message: "请选择车辆类型" }],
        component: <Select options={VEHICLE_TYPE_OPTIONS} placeholder="请选择" />,
      },
      {
        label: "车辆长度",
        name: "vehicleLength",
        rules: [{ required: true, message: "请选择车辆长度" }],
        component: <Select options={VEHICLE_LENGTH_OPTIONS} placeholder="请选择" />,
      },
      {
        label: "核定载客",
        name: "ratedPassengers",
        rules: [{ required: true, message: "请输入核定载客" }],
        component: <InputText clearable positive decimalPlaces={0} placeholder="请输入" />,
      },
      {
        label: "车辆颜色",
        name: "vehicleColor",
        rules: [{ required: true, message: "请输入车辆颜色" }],
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "车辆品牌",
        name: "vehicleBrand",
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "核载体积",
        name: "ratedVolume",
        component: <InputText clearable positive decimalPlaces={2} suffix="m³" placeholder="请输入" />,
      },
      {
        label: "核载重量",
        name: "ratedWeight",
        component: <InputText clearable positive decimalPlaces={2} suffix="kg" placeholder="请输入" />,
      },
      {
        label: "出厂日期",
        name: "manufactureDate",
        component: (
          <DatePicker
            clearable
            placeholder="请选择"
            format="YYYY-MM-DD"
            valueType="YYYY-MM-DD"
            style={{ width: "100%" }}
          />
        ),
      },
      {
        label: "车辆年限",
        name: "serviceYears",
        component: <InputText clearable positive decimalPlaces={0} placeholder="请输入" />,
      },
      {
        label: "制造商",
        name: "manufacturer",
        component: <InputText clearable placeholder="请输入" />,
      },
      {
        label: "绑定司机",
        name: "driverId",
        component: <DriverBindSelect form={baseInfoForm} placeholder="请选择" />,
      },
      {
        label: "公司名称",
        name: "companyId",
        component: <CarrierCompanySelect form={baseInfoForm} placeholder="请选择" />,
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
   * 其他信息表单字段配置
   *
   * @returns 补充表单项
   */

  const otherFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "车辆/行驶证",
        name: "vehiclePhotoUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="上传车辆照片/行驶证" />,
      },
      {
        label: "营运证主证",
        name: "roadPermitUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="上传道路运输证主证" />,
      },
      {
        label: "营运证副证",
        name: "roadPermitBackUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="上传道路运输证副证" />,
      },
    ],
    [],
  )

  useEffect(() => {
    if (!vehicleId) return
    resetForms([baseInfoForm, otherForm])
    const init = async () => {
      setLoading(true)
      const data = await getVehicleDetail(vehicleId).finally(() => {
        setLoading(false)
      })
      const values = data ?? {}
      setFormsValues([
        { form: baseInfoForm, values },
        { form: otherForm, values },
      ])
    }
    void init()
  }, [])

  /**
   * 校验表单并提交保存
   */

  const handleSubmit = async () => {
    const results = await Promise.all([baseInfoForm.validate(), otherForm.validate()])
    if (results.some((r) => r !== true)) return
    setSubmitting(true)
    try {
      const values = mergeFormValues<VehicleFormValues>([baseInfoForm, otherForm])
      const payload: Record<string, unknown> = {
        ...(isEdit && vehicleId ? { vehicleId } : {}),
        ...values,
        ...resolveCompanyFields(values.companyId, values.companyName),
      }
      if (isEdit) {
        await updateVehicle(payload)
      } else {
        await insertVehicle(payload)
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
          <LayoutTitle title="其他信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm
              form={otherForm}
              formConfig={otherFormConfig}
              labelWidth={110}
              gutter={[16, 0]}
              reserveErrorSpace
            />
          </LayoutTitle>
        </div>
      </Loading>
    </BasicDialog>
  )
}
