import { useEffect, useMemo, useState } from "react"
import { Button, DialogPlugin, Form, Input, Loading, Select, Space, Tag } from "tdesign-react"
import { approveDriverCert, getDriverDetail, rejectDriverCert } from "@/api/driver"
import { vehiclePageQuery } from "@/api/vehicle"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { DriverDetail, DriverDetailDialogProps, FormConfig, VehicleDetail } from "@/interface"
import { pickFormValues, resetForms, setFormsValues } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import FileUrlUpload from "../../components/FileUrlUpload"
import {
  DRIVER_CERT_STATUS_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  GENDER_OPTIONS,
  LICENSE_TYPE_OPTIONS,
  getDriverCertStatusTagTheme,
} from "../../constants"

export type { DriverDetailDialogProps } from "@/interface"

/**
 * 司机详情弹窗（只读 + 待审核时可审核）
 */
export default function DriverDetailDialog(props: DriverDetailDialogProps) {
  const { visible, driverId, onClose } = props
  const [baseInfoForm] = Form.useForm()
  const [credentialForm] = Form.useForm()
  const [vehicleForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [auditing, setAuditing] = useState(false)
  const [detail, setDetail] = useState<DriverDetail | null>(null)
  const [boundVehicle, setBoundVehicle] = useState<VehicleDetail | null>(null)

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
      {
        label: "行驶证",
        name: "vehiclePhotoUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="行驶证正页" disabled />,
      },
      {
        label: "营运证主证",
        name: "roadPermitUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="道路运输证主证" disabled />,
      },
      {
        label: "营运证副证",
        name: "roadPermitBackUrl",
        colProps: { span: 6 },
        component: <FileUrlUpload theme="image" tip="道路运输证副证" disabled />,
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
      setDetail(data ?? null)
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
        {
          form: credentialForm,
          values: {
            ...values,
            vehiclePhotoUrl: vehicle?.vehiclePhotoUrl,
            roadPermitUrl: vehicle?.roadPermitUrl,
            roadPermitBackUrl: vehicle?.roadPermitBackUrl,
          },
        },
      ])
      if (vehicle) {
        setFormsValues([{ form: vehicleForm, values: vehicle }])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!visible || driverId == null) return
    void loadDetail()
  }, [visible, driverId])

  const canAudit = detail?.certStatus === "pending"

  const handleApprove = () => {
    const dialogInstance = DialogPlugin.confirm({
      header: "审核通过",
      body: `确认通过司机「${detail?.driverName || ""}」的资质认证？`,
      onConfirm: async () => {
        setAuditing(true)
        try {
          await approveDriverCert(driverId)
          showMessage("已通过认证", "success")
          dialogInstance.hide?.()
          onClose(true)
        } catch {
          /* 请求层已提示 */
        } finally {
          setAuditing(false)
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }

  const handleReject = () => {
    let reason = ""
    const dialogInstance = DialogPlugin.confirm({
      header: "驳回认证",
      body: (
        <div className="flex flex-col gap-2 py-2">
          <div>请填写驳回原因：</div>
          <Input
            placeholder="例如：证件模糊、车牌不符等"
            maxlength={200}
            onChange={(value) => {
              reason = `${value ?? ""}`
            }}
          />
        </div>
      ),
      onConfirm: async () => {
        if (!reason.trim()) {
          showMessage("请填写驳回原因", "warning")
          return
        }
        setAuditing(true)
        try {
          await rejectDriverCert({ driverId, rejectReason: reason.trim() })
          showMessage("已驳回", "success")
          dialogInstance.hide?.()
          onClose(true)
        } catch {
          /* 请求层已提示 */
        } finally {
          setAuditing(false)
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }

  return (
    <BasicDialog
      visible={visible}
      header={
        <Space align="center" size={8}>
          <span>司机详情</span>
          {detail?.certStatus ? (
            <Tag theme={getDriverCertStatusTagTheme(detail.certStatus)} variant="light">
              {detail.certStatusText ||
                DRIVER_CERT_STATUS_OPTIONS.find((item) => item.value === detail.certStatus)?.label ||
                detail.certStatus}
            </Tag>
          ) : null}
        </Space>
      }
      width={1200}
      footer={
        <Space>
          {canAudit ? (
            <>
              <Button theme="success" loading={auditing} onClick={handleApprove}>
                通过
              </Button>
              <Button theme="danger" variant="outline" loading={auditing} onClick={handleReject}>
                驳回
              </Button>
            </>
          ) : null}
          <Button variant="outline" onClick={() => onClose()}>
            关闭
          </Button>
        </Space>
      }
      onClose={() => onClose()}
    >
      <Loading loading={loading} showOverlay text="正在加载中...">
        <div className="flex flex-col gap-3">
          <LayoutTitle title="基础信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm form={baseInfoForm} formConfig={basicFormConfig} labelWidth={110} gutter={[16, 0]} />
          </LayoutTitle>
          <LayoutTitle title="证件信息" className="rounded-none bg-transparent" isbodyPPadding="none">
            <BasicForm form={credentialForm} formConfig={credentialFormConfig} labelWidth={110} gutter={[16, 0]} />
          </LayoutTitle>
          {boundVehicle ? (
            <LayoutTitle title="绑定车辆" className="rounded-none bg-transparent" isbodyPPadding="none">
              <BasicForm form={vehicleForm} formConfig={vehicleFormConfig} labelWidth={110} gutter={[16, 0]} />
            </LayoutTitle>
          ) : null}
        </div>
      </Loading>
    </BasicDialog>
  )
}
