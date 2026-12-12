export type ProfileUser = {
  userId?: string | number
  account?: string
  userName?: string
  phone?: string
  email?: string
  sex?: string
  avatar?: string
  fullAvatar?: string
  companyName?: string
  driverType?: string
  createTime?: string
}

export type DriverCertStatus = "none" | "pending" | "approved" | "rejected" | string

export type DriverProfile = {
  driverId?: number | string
  userId?: number | string
  driverType?: string
  driverNo?: string
  driverName?: string
  idCardNo?: string
  gender?: string
  phone?: string
  licenseType?: string
  drivingYears?: number
  emergencyContact?: string
  emergencyPhone?: string
  carrierName?: string
  companyName?: string
  address?: string
  idCardFrontUrl?: string
  idCardBackUrl?: string
  licenseFrontUrl?: string
  licenseBackUrl?: string
  certStatus?: DriverCertStatus
  certStatusText?: string
  certRejectReason?: string
  certSubmitTime?: string
  certAuditTime?: string
  status?: string
  statusText?: string
}

export type DriverCertSubmitPayload = {
  driverName: string
  licenseType: string
  drivingYears?: number
  emergencyContact: string
  emergencyPhone: string
  address?: string
  idCardFrontUrl: string
  idCardBackUrl: string
  licenseFrontUrl: string
  licenseBackUrl: string
  plateNo: string
  vehicleType: string
  vehicleLength: string
  vehicleColor: string
  vehicleBrand?: string
  ratedWeight?: number
  ratedVolume?: number
  manufactureDate?: string
  serviceYears?: number
  vehiclePhotoUrl?: string
  /** 道路运输证/营运证主证 */
  roadPermitUrl: string
  /** 道路运输证/营运证副证 */
  roadPermitBackUrl: string
}

export type VehicleItem = {
  vehicleId: number | string
  vehicleNo?: string
  plateNo?: string
  vehicleType?: string
  vehicleLength?: string
  vehicleColor?: string
  vehicleBrand?: string
  ratedVolume?: number | string
  ratedWeight?: number | string
  vehiclePhotoUrl?: string
  roadPermitUrl?: string
  roadPermitBackUrl?: string
  status?: string
  statusText?: string
  driverName?: string
}
