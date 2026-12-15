import { useEffect, useMemo, useState } from "react"
import { Form, Loading, Select } from "tdesign-react"
import { getDriverDetail } from "@/api/driver"
import { vehiclePageQuery } from "@/api/vehicle"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { DriverDetail, FormConfig, VehicleDetail } from "@/interface"
import { pickFormValues, resetForms, setFormsValues } from "@/utils/form"
import FileUrlUpload from "../../components/FileUrlUpload"
import {
  DRIVER_CERT_STATUS_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  GENDER_OPTIONS,
  LICENSE_TYPE_OPTIONS,
} from "../../constants"

export interface DriverDetailContentProps {
  /** 是否展示（随弹窗 visible 触发加载） */
  visible: boolean
  /** 司机主键 */
  driverId: string | number
  /** 详情加载完成回调 */
  onLoaded?: (detail: DriverDetail | null) => void
}

/**
 * 司机详情内容（基础信息 / 车辆信息 / 证件信息），供详情弹窗与审核弹窗复用
 */
export default function DriverDetailContent(props: DriverDetailContentProps) {
  const { visible, driverId, onLoaded } = props
  const [baseInfoForm] = Form.useForm()
  const [credentialForm] = Form.useForm()
  const [vehicleForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [boundVehicle, setBoundVehicle] = useState<VehicleDetail | null>(null)

  const basicFormConfig = useMemo(
    (): FormConfig[] => [
      { label: "司机编号", name: "driverNo", component: <InputText disabled /> },
      { label: "司机姓名", name: "driverName", component: <InputText disabled /> },
      { label: "身份证号", name: "idCardNo", component: <InputText disabled /> },
      { label: "性别", name: "gender", component: <Select disabled options={GENDER_OPTIONS} /> },
      { label: "年龄", name: "age", component: <InputText disabled /> },
      { label: "驾照类型", name: "licenseType", component: <Select disabled options={LICENSE_TYPE_OPTIONS} /> },
      { label: "驾龄", name: "drivingYears", component: <InputText disabled /> },
      { label: "公司名称", name: "companyName", component: <InputText disabled /> },
      { label: "司机状态", name: "status", component: <Select disabled options={DRIVER_STATUS_OPTIONS} /> },
      { label: "手机号码", name: "phone", component: <InputText disabled /> },
      { label: "紧急联系人", name: "emergencyContact", component: <InputText disabled /> },
      { label: "联系人电话", name: "emergencyPhone", component: <InputText disabled /> },
      { label: "创建时间", name: "createTime", component: <InputText disabled /> },
      { label: "认证状态", name: "certStatusText", component: <InputText disabled /> },
      { label: "提交时间", name: "certSubmitTime", component: <InputText disabled /> },
      { label: "审核时间", name: "certAuditTime", component: <InputText disabled /> },
      { label: "家庭地址", name: "address", colProps: { span: 12 }, component: <InputText disabled /> },
      {
        label: "驳回原因",
        name: "certRejectReason",
        colProps: { span: 12 },
        component: <InputText textarea disabled autosize={{ minRows: 2, maxRows: 4 }} />,
      },
      {
        label: "备注信息",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText textarea disabled autosize={{ minRows: 2, maxRows: 4 }} />,
      },
    ],
    [],
  )

  const credentialFormConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "身份证正面",
        name: "idCardFrontUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="身份证正面" disabled />,
      },
      {
        label: "身份证反面",
        name: "idCardBackUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="身份证反面" disabled />,
      },
      {
        label: "驾驶证主页",
        name: "licenseFrontUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="驾驶证主页" disabled />,
      },
      {
        label: "驾驶证副页",
        name: "licenseBackUrl",
        colProps: { span: 3 },
        component: <FileUrlUpload theme="image" tip="驾驶证副页" disabled />,
      },
    ],
    [],
  )

  const vehicleFormConfig = useMemo(
    (): FormConfig[] => [
      { label: "车牌号码", name: "plateNo", component: <InputText disabled /> },
      { label: "车辆类型", name: "vehicleType", component: <InputText disabled /> },
      { label: "车辆长度", name: "vehicleLength", component: <InputText disabled /> },
      { label: "车辆颜色", name: "vehicleColor", component: <InputText disabled /> },
      { label: "车辆品牌", name: "vehicleBrand", component: <InputText disabled /> },
      { label: "核载重量", name: "ratedWeight", component: <InputText disabled suffix="kg" /> },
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

  const loadDetail = async () => {
    if (driverId == null) return
    setLoading(true)
    resetForms([baseInfoForm, credentialForm, vehicleForm])
    setBoundVehicle(null)
    try {
      const data = await getDriverDetail(driverId)
      const values = pickFormValues({ ...(data ?? {}), status: "0" }, data)
      values.status = `${values.status ?? "0"}`
      values.certStatusText =
        data?.certStatusText ||
        DRIVER_CERT_STATUS_OPTIONS.find((item) => item.value === data?.certStatus)?.label ||
        data?.certStatus ||
        "-"

      const vehiclePage = await vehiclePageQuery<VehicleDetail>({
        driverId,
        pageNum: 1,
        pageSize: 1,
      })
      const vehicle = vehiclePage?.rows?.[0] ?? null
      setBoundVehicle(vehicle)
      setFormsValues([
        { form: baseInfoForm, values },
        { form: credentialForm, values },
      ])
      if (vehicle) {
        setFormsValues([{ form: vehicleForm, values: vehicle }])
      }
      onLoaded?.(data ?? null)
    } catch {
      onLoaded?.(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!visible || driverId == null) return
    void loadDetail()
  }, [visible, driverId])

  return (
    <Loading loading={loading} showOverlay text="正在加载中...">
      <div className="flex flex-col gap-3">
        <LayoutTitle title="基础信息" className="rounded-none bg-transparent" isbodyPPadding="none">
          <BasicForm form={baseInfoForm} formConfig={basicFormConfig} labelWidth={110} gutter={[16, 16]} />
        </LayoutTitle>
        {boundVehicle ? (
          <LayoutTitle title="车辆信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm form={vehicleForm} formConfig={vehicleFormConfig} labelWidth={110} gutter={[16, 16]} />
          </LayoutTitle>
        ) : null}
        <LayoutTitle title="证件信息" className="rounded-none bg-transparent" isbodyPPadding="none">
          <BasicForm form={credentialForm} formConfig={credentialFormConfig} labelWidth={110} gutter={[16, 16]} />
        </LayoutTitle>
      </div>
    </Loading>
  )
}
