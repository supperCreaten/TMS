import { DriverCertSubmitPayload, DriverProfile } from "../interface"
import { http } from "../utils/http"

/** 当前登录用户绑定的司机档案（含认证状态） */
export async function getMyDriverProfile(options?: { showLoading?: boolean }) {
  return http.get<DriverProfile>("/driver/myProfile", {
    auth: true,
    showLoading: options?.showLoading ?? false,
  })
}

/** 社会司机提交资质认证（证件 + 车辆） */
export async function submitDriverCert(data: DriverCertSubmitPayload) {
  return http.post("/driver/cert/submit", data, { auth: true, showLoading: true })
}
