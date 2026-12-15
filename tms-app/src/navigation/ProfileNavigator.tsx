import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { ProfileStackParamList } from "../interface"
import { AboutScreen } from "../screens/profile/AboutScreen"
import { CertScreen } from "../screens/profile/CertScreen"
import { ChangePasswordScreen } from "../screens/profile/ChangePasswordScreen"
import { EditProfileScreen } from "../screens/profile/EditProfileScreen"
import { HelpScreen } from "../screens/profile/HelpScreen"
import { PersonalCenterScreen } from "../screens/profile/PersonalCenterScreen"
import { ProfileScreen } from "../screens/profile/ProfileScreen"
import { SettingsScreen } from "../screens/profile/SettingsScreen"

const Stack = createNativeStackNavigator<ProfileStackParamList>()

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="PersonalCenter" component={PersonalCenterScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Cert" component={CertScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
    </Stack.Navigator>
  )
}
