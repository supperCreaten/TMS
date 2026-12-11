import type { TablePageResult } from "@/interface/common"

/** 用户详情 */
export interface UserDetail {
  deptId?: string | number
  deptName?: string
  phone?: string
  email?: string
  account?: string
  userName?: string
  userCode?: string
  sex?: string
  status?: string | number
  postId?: string | number
  roleIds?: Array<string | number>
  remark?: string
  companyType?: string
  companyId?: string | number
  companyName?: string
}

/** 头像上传结果 */
export interface UserAvatarResult {
  imgUrl?: string
  url?: string
}

/** 角色详情 */
export interface RoleDetail {
  roleCode?: string
  roleKey?: string
  roleName?: string
  status?: string | number
  roleSort?: number
  orderNum?: number
  remark?: string
  companyType?: string
  companyId?: string | number
  companyName?: string
}

/** 角色已勾选菜单 */
export interface RoleMenuConfig {
  checkedKeys?: Array<string | number>
  menus?: MenuTreeNode[]
}

/** 角色已关联用户（含授权用户列表行） */
export interface RoleUserRow {
  userId: string | number
  userName?: string
  account?: string
}

export type RoleUserConfig = TablePageResult<RoleUserRow> | RoleUserRow[]

/** 部门详情 */
export interface DeptDetail {
  parentId?: string | number
  parentName?: string
  deptName?: string
  orderNum?: number
  leader?: string
  phone?: string
  email?: string
  status?: string | number
  companyType?: string
  companyId?: string | number
  companyName?: string
}

/** 岗位详情 */
export interface PostDetail {
  postName?: string
  postCode?: string
  deptId?: string | number
  deptName?: string
  postSort?: number
  status?: string | number
  remark?: string
  companyType?: string
  companyId?: string | number
  companyName?: string
}

/** 菜单详情 */
export interface MenuDetail {
  parentId?: string | number
  parentName?: string
  menuType?: string
  icon?: string
  menuName?: string
  orderNum?: number
  path?: string
  perms?: string
  /** 按钮标识 btn_key（仅按钮类型） */
  btnKey?: string
  isFrame?: string | number
  visible?: string | number
  hidden?: string | number
  status?: string | number
  isCache?: string | number
  keepAlive?: string | number
}

/** 字典项（按编码查询，也用于字典详情里的明细） */
export interface DictItem {
  dictLabel?: string
  dictValue?: string
  status?: string | number
  id?: string | number
  dictId?: string | number
}

/** 字典详情 */
export interface DictDetail {
  dictId?: string | number
  dictName?: string
  dictCode?: string
  status?: string | number
  remark?: string
  items?: DictItem[]
  createTime?: string
}

/** 字典列表行 */
export interface DictRow {
  dictId: string | number
  dictName?: string
  dictCode?: string
  status?: string | number
  remark?: string
  createTime?: string
}

export interface DictDialogState {
  visible: boolean
  title: string
  dictId?: string
}

export interface AddDictProps {
  visible: boolean
  title: string
  dictId?: string
  onClose: (changed?: boolean) => void
}

/** 登录日志详情 / 列表行 */
export interface LoginLogDetail {
  infoId?: string | number
  userName?: string
  status?: string | number
  ipaddr?: string
  loginLocation?: string
  browser?: string
  os?: string
  userAgent?: string
  clientType?: string
  msg?: string
  loginTime?: string
}

/** 操作日志详情 / 列表行 */
export interface OperLogDetail {
  operId?: string | number
  title?: string
  businessType?: string | number
  method?: string
  requestMethod?: string
  operatorType?: string | number
  operName?: string
  deptName?: string
  operUrl?: string
  operIp?: string
  operLocation?: string
  operParam?: string
  jsonResult?: string
  changeDiff?: string
  status?: string | number
  errorMsg?: string
  operTime?: string
  costTime?: string | number
  userAgent?: string
}

/** 用户画像详情 */
export type UserProfileDetail = Record<string, unknown>

/** 库房详情 */
export type HouseDetail = Record<string, unknown>

/** 统一部门树节点 */
export interface DeptTreeNode {
  deptId: string
  deptName: string
  hasChildren?: boolean
  children?: DeptTreeNode[] | boolean
}

/** 统一菜单树节点 */
export interface MenuTreeNode {
  menuId: string | number
  menuName: string
  parentId?: string | number
  children?: MenuTreeNode[] | boolean
  [key: string]: unknown
}

/** 用户列表行 */
export interface UserRow {
  userId: string | number
  userName?: string
  account?: string
  userCode?: string
  deptName?: string
  postName?: string
  companyType?: string
  companyName?: string
  phone?: string
  status?: string | number
  createTime?: string
}

export interface UserDialogState {
  visible: boolean
  title: string
  userId?: string
  defaultDeptId?: string
  defaultDeptName?: string
}

export interface UserAuthDialogState {
  visible: boolean
  userId?: string
  userName?: string
}

export interface ResetPwdDialogState {
  visible: boolean
  userId?: string
  userName?: string
  account?: string
}

export interface UserPageState {
  deptKeyword: string
  deptTree: DeptTreeNode[]
  selectedDeptId?: string
  selectedKeys: Array<string | number>
  userDialog: UserDialogState
  authDialog: UserAuthDialogState
  resetPwdDialog: ResetPwdDialogState
}

export interface OptionItem {
  label: string
  value: string | number
}

export interface UserFormValues {
  deptId?: string | number
  deptName?: string
  phone?: string
  email?: string
  account?: string
  userCode?: string
  sex?: string
  status?: string | number
  postId?: string | number
  roleIds?: Array<string | number>
  remark?: string
  password?: string
  companyType?: string
  companyId?: string
  companyName?: string
}

export interface AddUserState {
  loading: boolean
  deptTree: DeptTreeNode[]
  postOptions: OptionItem[]
  roleOptions: OptionItem[]
}

export interface AddUserProps {
  visible: boolean
  title: string
  userId?: string
  defaultDeptId?: string
  defaultDeptName?: string
  onClose: (changed?: boolean) => void
}

export interface RoleOption {
  roleId: string | number
  roleName?: string
  roleKey?: string
}

export interface AuthRoleProps {
  visible: boolean
  userId?: string
  userName?: string
  onClose: (changed?: boolean) => void
}

export interface AuthRoleState {
  loading: boolean
  roleIds: Array<string | number>
  roleOptions: RoleOption[]
}

export interface ResetPwdFormValues {
  password?: string
  confirmPassword?: string
}

export interface ResetPwdProps {
  visible: boolean
  userId?: string
  userName?: string
  account?: string
  onClose: (changed?: boolean) => void
}

export interface DeptRow {
  deptId: string | number
  deptName?: string
  orderNum?: number
  status?: string | number
  createTime?: string
  children?: DeptRow[]
  [key: string]: unknown
}

export interface DeptDialogState {
  visible: boolean
  title: string
  deptId?: string
  parentId?: string
  parentName?: string
}

export interface DeptFormValues {
  parentId?: string | number
  parentName?: string
  deptName?: string
  orderNum?: number
  leader?: string
  phone?: string
  email?: string
  status?: string | number
  companyType?: string
  companyId?: string
  companyName?: string
}

export interface AddDeptProps {
  visible: boolean
  title: string
  deptId?: string
  parentId?: string
  parentName?: string
  onClose: (changed?: boolean) => void
}

export interface MenuRow {
  menuId: string | number
  menuName?: string
  orderNum?: number
  path?: string
  menuType?: string
  status?: string | number
  icon?: string
  perms?: string
  btnKey?: string
  children?: MenuRow[]
  [key: string]: unknown
}

export interface MenuDialogState {
  visible: boolean
  title: string
  menuId?: string
  parentId?: string
  parentName?: string
}

export interface MenuFormValues {
  parentId?: string | number
  parentName?: string
  menuType?: string
  icon?: string
  menuName?: string
  orderNum?: number
  path?: string
  perms?: string
  btnKey?: string
  isFrame?: string
  hidden?: string
  keepAlive?: string
  status?: string
}

export interface AddMenuProps {
  visible: boolean
  title: string
  menuId?: string
  parentId?: string
  parentName?: string
  onClose: (changed?: boolean) => void
}

export interface PostRow {
  postId: string | number
  postName?: string
  postCode?: string
  deptName?: string
  postSort?: number
  status?: string | number
  createTime?: string
  companyType?: string
  companyName?: string
}

export interface PostDialogState {
  visible: boolean
  title: string
  postId?: string
}

export interface PostFormValues {
  postName?: string
  postCode?: string
  deptId?: string | number
  deptName?: string
  postSort?: number
  status?: string | number
  remark?: string
  companyType?: string
  companyId?: string
  companyName?: string
}

export interface AddPostProps {
  visible: boolean
  title: string
  postId?: string
  onClose: (changed?: boolean) => void
}

export interface RoleRow {
  roleId: string | number
  roleName?: string
  roleKey?: string
  roleSort?: number
  status?: string | number
  createTime?: string
  remark?: string
  [key: string]: unknown
}

export interface RoleDialogState {
  visible: boolean
  title: string
  roleId?: string
}

export interface RoleAuthDialogState {
  visible: boolean
  roleId?: string
  roleName?: string
}

export interface AddRoleProps {
  visible: boolean
  title: string
  roleId?: string
  onClose: (changed?: boolean) => void
}

export interface AddRoleState {
  loading: boolean
  menuTree: MenuTreeNode[]
  checkedKeys: Array<string | number>
}

export interface AuthUserProps {
  visible: boolean
  roleId?: string
  roleName?: string
  onClose: (changed?: boolean) => void
}

/** @deprecated 请使用 RoleUserRow */
export type AuthUserRow = RoleUserRow
