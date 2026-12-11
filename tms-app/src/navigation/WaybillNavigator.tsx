import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { WaybillStackParamList } from "../interface"
import { WaybillDetailScreen } from "../screens/waybill/WaybillDetailScreen"
import { WaybillScreen } from "../screens/waybill/WaybillScreen"

const Stack = createNativeStackNavigator<WaybillStackParamList>()

export function WaybillNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="WaybillList" component={WaybillScreen} />
      <Stack.Screen name="WaybillDetail" component={WaybillDetailScreen} />
    </Stack.Navigator>
  )
}
