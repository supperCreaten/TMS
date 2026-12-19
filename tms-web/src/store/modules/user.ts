import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import type { SessionUser, UserInfoPayload, UserInfoRes } from "@/interface";
import type { RootState } from "@/store";
import { getUserInfo as fetchUserInfo } from "@/api/common";
import { logout } from "@/utils/auth";
import { unwrapData } from "@/utils/service";

export type { UserInfoPayload } from "@/interface";

/** 兼容若依结构 { permissions, roles, user } 与旧版扁平 user */
export function normalizeUserInfoRes(res?: unknown): UserInfoPayload {
  const data = unwrapData<UserInfoRes>(res);
  if (data?.user != null) {
    return {
      userInfo: data?.user ?? {},
      permissions: data.permissions ?? [],
      roles: data.roles ?? [],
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
    userInfo: {} as SessionUser,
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
export const selectUserScope: (state: RootState) => UserScope = createSelector(
  (state: RootState) => state.user,
  (user): UserScope => ({
    permissions: user.permissions,
    companyType: user.userInfo?.companyType,
    companyId: user.userInfo?.companyId,
  }),
);
