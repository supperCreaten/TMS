/** 客户详情 */
export interface CustomerDetail {
  customerId?: number | string
  customerName?: string
  shortName?: string
  industry?: string
  customerLevel?: string
  customerTags?: string | string[]
  region?: string | string[]
  companyAddress?: string
  status?: string | number
  customerSource?: string
  salesUserName?: string
  businessLicenseNo?: string
  businessLicenseUrl?: string
  contactName?: string
  contactPhone?: string
  contactDept?: string
  contactTitle?: string
  contactEmail?: string
  contactWechat?: string
  settleType?: string
  creditLimit?: number
  payPeriodDays?: number
  invoiceTitle?: string
  taxNo?: string
  bankName?: string
  bankAccountName?: string
  bankAccountNo?: string
  remark?: string
}

/** 承运商详情 */
export interface CarrierDetail {
  carrierId?: number | string
  carrierName?: string
  shortName?: string
  legalPerson?: string
  carrierType?: string
  carrierLevel?: string
  taxRegNo?: string
  region?: string | string[]
  companyAddress?: string
  companyEmail?: string
  status?: string | number
  businessLicenseNo?: string
  businessLicenseUrl?: string
  roadPermitNo?: string
  roadPermitUrl?: string
  contactName?: string
  contactPhone?: string
  contactDept?: string
  contactTitle?: string
  contactEmail?: string
  contactWechat?: string
  settleType?: string
  invoiceTitle?: string
  taxNo?: string
  bankName?: string
  bankAccountName?: string
  bankAccountNo?: string
  contractSigned?: string
  contractFileUrl?: string
  contractExpireDate?: string
  remark?: string
}

export interface CustomerRow {
  customerId: string | number
  customerNo?: string
  customerName?: string
  shortName?: string
  industry?: string
  customerLevel?: string
  status?: string | number
  contactName?: string
  contactPhone?: string
  createTime?: string
}

export interface CustomerDialogState {
  visible: boolean
  title: string
  customerId?: string
}

export interface CustomerFormValues extends CustomerDetail {}

export interface AddCustomerProps {
  visible: boolean
  title: string
  customerId?: string
  onClose: (changed?: boolean) => void
}

export interface CarrierRow {
  carrierId: string | number
  carrierNo?: string
  carrierName?: string
  shortName?: string
  carrierType?: string
  carrierLevel?: string
  status?: string | number
  contactName?: string
  contactPhone?: string
  createTime?: string
}

export interface CarrierDialogState {
  visible: boolean
  title: string
  carrierId?: string
}

export interface CarrierFormValues extends CarrierDetail {}

export interface AddCarrierProps {
  visible: boolean
  title: string
  carrierId?: string
  onClose: (changed?: boolean) => void
}

/** 含税价计算结果 */
export interface TaxPriceCalcResult {
  taxExclusiveUnitPrice?: number | string
  taxAmount?: number | string
  taxInclusiveUnitPrice?: number | string
}

/** 司机详情 */
export interface DriverDetail {
  driverId?: number | string
  driverNo?: string
  driverName?: string
  driverType?: string
  idCardNo?: string
  gender?: string
  phone?: string
  licenseType?: string
  /** InputText 录入时为字符串，详情回填可能为数字 */
  drivingYears?: number | string
  emergencyContact?: string
  emergencyPhone?: string
  carrierId?: number | string
  carrierName?: string
  companyId?: number | string
  companyName?: string
  address?: string
  idCardFrontUrl?: string
  idCardBackUrl?: string
  licenseFrontUrl?: string
  licenseBackUrl?: string
  certStatus?: string
  certStatusText?: string
  certRejectReason?: string
  certSubmitTime?: string
  certAuditTime?: string
  certAuditBy?: string
  status?: string | number
  remark?: string
}

export interface DriverRow {
  driverId: string | number
  driverNo?: string
  driverName?: string
  driverType?: string
  phone?: string
  gender?: string
  licenseType?: string
  drivingYears?: number | string
  address?: string
  carrierName?: string
  companyId?: number | string
  companyName?: string
  certStatus?: string
  certStatusText?: string
  status?: string | number
  statusText?: string
  createTime?: string
}

/** 司机新增/修改弹窗状态 */
export interface DriverDialogState {
  visible: boolean
  title: string
  driverId?: string | number
}

/** 司机详情弹窗状态 */
export interface DriverDetailDialogState {
  visible: boolean
  driverId?: string | number
}

export interface DriverFormValues extends DriverDetail {}

/** 司机新增/修改（共用） */
export interface AddDriverProps {
  visible: boolean
  title: string
  driverId?: string | number
  onClose: (changed?: boolean) => void
}

/** 司机详情 */
export interface DriverDetailDialogProps {
  visible: boolean
  driverId: string | number
  onClose: (changed?: boolean) => void
}

/** 车辆详情 */
export interface VehicleDetail {
  vehicleId?: number | string
  vehicleNo?: string
  plateNo?: string
  vehicleType?: string
  vehicleLength?: string
  /** InputText 录入时为字符串，详情回填可能为数字 */
  ratedPassengers?: number | string
  vehicleColor?: string
  vehicleBrand?: string
  ratedVolume?: number | string
  ratedWeight?: number | string
  manufactureDate?: string
  serviceYears?: number | string
  manufacturer?: string
  driverId?: number | string
  driverName?: string
  carrierId?: number | string
  carrierName?: string
  companyId?: number | string
  companyName?: string
  vehiclePhotoUrl?: string
  /** 道路运输证/营运证主证 */
  roadPermitUrl?: string
  /** 道路运输证/营运证副证 */
  roadPermitBackUrl?: string
  status?: string | number
  remark?: string
}

export interface VehicleRow {
  vehicleId: string | number
  plateNo?: string
  driverId?: string | number
  driverName?: string
  driverPhone?: string
  /** 绑定司机状态：0 启用 */
  driverStatus?: string | number
  vehicleType?: string
  vehicleLength?: string
  ratedPassengers?: number | string
  ratedVolume?: number | string
  ratedWeight?: number | string
  carrierName?: string
  companyId?: number | string
  companyName?: string
  createTime?: string
}

/** 车辆新增/修改弹窗状态 */
export interface VehicleDialogState {
  visible: boolean
  title: string
  vehicleId?: string | number
}

/** 车辆详情弹窗状态 */
export interface VehicleDetailDialogState {
  visible: boolean
  vehicleId?: string | number
}

export interface VehicleFormValues extends VehicleDetail {}

/** 车辆新增/修改（共用） */
export interface AddVehicleProps {
  visible: boolean
  title: string
  vehicleId?: string | number
  onClose: (changed?: boolean) => void
}

/** 车辆详情 */
export interface VehicleDetailDialogProps {
  visible: boolean
  vehicleId: string | number
  onClose: () => void
}
