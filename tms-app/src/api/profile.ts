import { ProfileUser } from "../interface"
import { http } from "../utils/http"

/** 个人中心资料 */
export async function getProfileApi() {
  return http.get<ProfileUser>("/user/profile", { auth: true, showLoading: false })
}

/** 修改资料：手机 / 邮箱 / 性别 */
export async function updateProfileApi(data: { phone: string; email: string; sex: string }) {
  return http.put("/user/profile", data, { auth: true, showLoading: true })
}

/** 修改密码 */
export async function updatePasswordApi(data: { oldPassword: string; newPassword: string }) {
  return http.put("/user/profile/updatePwd", data, { auth: true, showLoading: true })
}
