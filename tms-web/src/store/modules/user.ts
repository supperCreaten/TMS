import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import type { UserInfoPayload } from "@/interface";
import { getUserInfo as fetchUserInfo } from "@/api/common";
import { logout } from "@/utils/auth";
import { unwrapRecord } from "@/utils/service";

export type { UserInfoPayload } from "@/interface";

/** 兼容若依结构 { permissions, roles, user } 与旧版扁平 user */
export function normalizeUserInfoRes(res?: unknown): UserInfoPayload {
  const data = unwrapRecord(res);
  if (data && typeof data === "object" && data.user && typeof data.user === "object") {
    return {
      userInfo: data.user as Record<string, unknown>,
      permissions: Array.isArray(data.permissions) ? (data.permissions as string[]) : [],
      roles: Array.isArray(data.roles) ? (data.roles as string[]) : [],
    };
  }
  return {
    userInfo: data ?? {},
    permissions: [],
    roles: [],
  };
}

export const getUserInfo = createAsyncThunk("menu/getUserInfo", async () => {
  const res = await fetchUserInfo();
  return normalizeUserInfoRes(res);
});

/** 清理本地态并跳转登录页；接口失败时 logout 仍会执行本地清理 */
export const userLogout = createAsyncThunk("menu/userLogout", async () => {
  await logout();
});

const userSlice = createSlice({
  name: "user",
  initialState: {
    userInfo: {} as Record<string, unknown>,
    permissions: [] as string[],
    roles: [] as string[],
    avatar: "https://avatars.githubusercontent.com/u/47056890",
  },
  reducers: {
    setUserInfo(state, action) {
      const payload = normalizeUserInfoRes(action.payload);
      state.userInfo = payload.userInfo;
      state.permissions = payload.permissions;
      state.roles = payload.roles;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getUserInfo.fulfilled, (state, action) => {
        state.userInfo = action.payload?.userInfo ?? {};
        state.permissions = action.payload?.permissions ?? [];
        state.roles = action.payload?.roles ?? [];
      })
      .addCase(getUserInfo.rejected, (state) => {
        state.userInfo = {};
        state.permissions = [];
        state.roles = [];
      });
  },
});

export const { setUserInfo } = userSlice.actions;
export default userSlice.reducer;

export type UserScope = {
  permissions: string[];
  companyType?: string;
  companyId?: string | number;
};

/** 登录用户权限与组织范围。结果按 user slice 记忆化，避免每次返回新对象触发重复渲染。 */
export const selectUserScope = createSelector(
  (state: { user: { permissions: string[]; userInfo?: Record<string, unknown> } }) => state.user,
  (user): UserScope => {
    const rawType = user.userInfo?.companyType;
    const rawId = user.userInfo?.companyId;
    return {
      permissions: user.permissions,
      companyType: typeof rawType === "string" ? rawType : undefined,
      companyId: typeof rawId === "string" || typeof rawId === "number" ? rawId : undefined,
    };
  },
);
