import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { HomeStackParamList } from "../interface"
import { HallDetailScreen } from "../screens/home/HallDetailScreen"
import { HallScreen } from "../screens/home/HallScreen"
import { HomeScreen } from "../screens/home/HomeScreen"

const Stack = createNativeStackNavigator<HomeStackParamList>()

export function HomeNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="Hall" component={HallScreen} />
      <Stack.Screen name="HallDetail" component={HallDetailScreen} />
    </Stack.Navigator>
  )
}
