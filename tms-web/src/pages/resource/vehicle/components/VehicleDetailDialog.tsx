import { useEffect, useMemo, useState } from "react"
import { Button, DatePicker, Form, Loading, Select } from "tdesign-react"
import { getVehicleDetail } from "@/api/vehicle"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { FormConfig, VehicleDetailDialogProps } from "@/interface"
import FileUrlUpload from "../../components/FileUrlUpload"
import { resetForms, setFormsValues } from "@/utils/form"
import { VEHICLE_LENGTH_OPTIONS, VEHICLE_TYPE_OPTIONS } from "../../constants"

export type { VehicleDetailDialogProps } from "@/interface"

/**
 * 车辆详情弹窗（只读）
 *
 * @param props 车辆 id 与显隐
 */
export default function VehicleDetailDialog(props: VehicleDetailDialogProps) {
  const { visible, vehicleId, onClose } = props
  const [baseInfoForm] = Form.useForm()
  const [otherForm] = Form.useForm()
  const [loading, setLoading] = useState(false)

  /**
   * 基础信息表单字段配置
   *
   * @returns 基础信息表单项
   */

  const basicFormConfig = useMemo(
    (): FormConfig[] => [
      { label: "车辆编号", name: "vehicleNo", component: <InputText disabled /> },
      { label: "车牌号码", name: "plateNo", component: <InputText disabled /> },
      { label: "车辆类型", name: "vehicleType", component: <Select disabled options={VEHICLE_TYPE_OPTIONS} /> },
      { label: "车辆长度", name: "vehicleLength", component: <Select disabled options={VEHICLE_LENGTH_OPTIONS} /> },
      { label: "核定载客", name: "ratedPassengers", component: <InputText disabled /> },
      { label: "车辆颜色", name: "vehicleColor", component: <InputText disabled /> },
      { label: "车辆品牌", name: "vehicleBrand", component: <InputText disabled /> },
      { label: "核载体积", name: "ratedVolume", component: <InputText disabled suffix="m³" /> },
      { label: "核载重量", name: "ratedWeight", component: <InputText disabled suffix="kg" /> },
      {
        label: "出厂日期",
        name: "manufactureDate",
        component: (
          <DatePicker disabled format="YYYY-MM-DD" valueType="YYYY-MM-DD" style={{ width: "100%" }} />
        ),
      },
      { label: "车辆年限", name: "serviceYears", component: <InputText disabled /> },
      { label: "制造商", name: "manufacturer", component: <InputText disabled /> },
      { label: "绑定司机", name: "driverName", component: <InputText disabled /> },
      { label: "公司名称", name: "companyName", component: <InputText disabled /> },
      { label: "创建时间", name: "createTime", component: <InputText disabled /> },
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
   * 其他信息表单字段配置
   *
   * @returns 补充表单项
   */

  const otherFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "车辆/行驶证",
        name: "vehiclePhotoUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="车辆照片/行驶证" disabled />,
      },
      {
        label: "营运证主证",
        name: "roadPermitUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="道路运输证主证" disabled />,
      },
      {
        label: "营运证副证",
        name: "roadPermitBackUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="道路运输证副证" disabled />,
      },
    ],
    [],
  )

  useEffect(() => {
    if (!visible || vehicleId == null) return
    const init = async () => {
      setLoading(true)
      resetForms([baseInfoForm, otherForm])
      try {
        const values = (await getVehicleDetail(vehicleId)) ?? {}
        setFormsValues([
          { form: baseInfoForm, values },
          { form: otherForm, values },
        ])
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [visible, vehicleId])

  return (
    <BasicDialog
      visible={visible}
      header="车辆详情"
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
            <BasicForm form={otherForm} formConfig={otherFormConfig} labelWidth={110} gutter={[16, 16]} />
          </LayoutTitle>
        </div>
      </Loading>
    </BasicDialog>
  )
}
