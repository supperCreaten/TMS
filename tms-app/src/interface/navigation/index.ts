export type AuthStackParamList = {
  Login: undefined
  Register: undefined
}

export type WaybillStackParamList = {
  WaybillList: undefined
  WaybillDetail: {
    waybillId: number | string
    waybillNo?: string
  }
}

export type MainTabParamList = {
  Home: undefined
  Waybill: undefined
  Message: undefined
  Profile: undefined
}

export type RootStackParamList = {
  Onboarding: undefined
  Auth: undefined
  Main: undefined
}
