import type store from "@/store"
import type { SessionUser } from "@/interface/common"
import type { MenuItemType } from "@/interface/menu"

export type AppDispatch = typeof store.dispatch

export type { RootState } from "@/store/modules"

export interface MenuInitialState {
  wholeMenus: MenuItemType[]
  isAccessChecked: boolean
}

export interface UserInfoPayload {
  userInfo: SessionUser
  permissions: string[]
  roles: string[]
}
