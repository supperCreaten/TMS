import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { MessageStackParamList } from "../interface"
import { MessageDetailScreen } from "../screens/message/MessageDetailScreen"
import { MessageScreen } from "../screens/message/MessageScreen"

const Stack = createNativeStackNavigator<MessageStackParamList>()

export function MessageNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="MessageList" component={MessageScreen} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
    </Stack.Navigator>
  )
}
