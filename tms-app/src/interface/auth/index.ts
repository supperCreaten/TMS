/** social=社会司机；company=公司自有司机 */
export type DriverRegisterType = 'social' | 'company';

export type SessionUser = {
  userId?: string;
  account?: string;
  userName?: string;
  phone?: string;
  email?: string;
  sex?: string;
  avatar?: string;
  fullAvatar?: string;
  /** social=社会司机；company=公司自有；无档案时 App 按 company 处理 */
  driverType?: DriverRegisterType | string;
  companyName?: string;
};

export type UserInfoRes = {
  permissions?: string[];
  roles?: string[];
  user?: SessionUser;
} & SessionUser;

export type RegisterPayload = {
  account: string;
  password: string;
  phone: string;
  idCard: string;
  email?: string;
  sex: '男' | '女';
  driverType: DriverRegisterType;
  /** 公司司机必填，需与后台承运商/公司名称一致 */
  companyName?: string;
};
