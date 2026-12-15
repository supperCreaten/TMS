import type { NavigatorScreenParams } from "@react-navigation/native"

export type AuthStackParamList = {
  Login: undefined
  Register: undefined
  ForgotPassword: undefined
}

export type WaybillStackParamList = {
  WaybillList: undefined
  WaybillDetail: {
    waybillId: number | string
    waybillNo?: string
  }
}

export type MessageStackParamList = {
  MessageList: undefined
  MessageDetail: {
    messageId: number | string
    title?: string
  }
}

export type ProfileStackParamList = {
  ProfileHome: undefined
  PersonalCenter: undefined
  Settings: undefined
  EditProfile: undefined
  ChangePassword: undefined
  Cert: undefined
  Help: undefined
  About: undefined
}

export type HomeStackParamList = {
  HomeMain: undefined
  Hall: {
    /** all=全部货源；nearby=附近货源 */
    mode?: "all" | "nearby"
    /** 运输类型筛选 */
    transportType?: "ftl" | "ltl" | "cold_chain"
    title?: string
  } | undefined
  HallDetail: {
    orderId: number | string
  }
}

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList> | undefined
  Waybill: NavigatorScreenParams<{ WaybillList: undefined; WaybillDetail: { waybillId: number | string; waybillNo?: string } }> | undefined
  Message: NavigatorScreenParams<{ MessageList: undefined; MessageDetail: { messageId: number | string; title?: string } }> | undefined
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined
}

export type RootStackParamList = {
  Onboarding: undefined
  Auth: undefined
  Main: undefined
}
