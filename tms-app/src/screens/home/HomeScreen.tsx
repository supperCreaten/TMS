import { BottomTabScreenProps } from "@react-navigation/bottom-tabs"
import { CompositeScreenProps } from "@react-navigation/native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { HomeStackParamList, MainTabParamList } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors } from "../../theme"
import { CompanyHomePanel } from "./CompanyHomePanel"
import { SocialHomePanel } from "./SocialHomePanel"

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, "HomeMain">,
  BottomTabScreenProps<MainTabParamList, "Home">
>

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const company = isCompanyDriver(user?.driverType)

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {company ? (
        <CompanyHomePanel
          navigation={navigation}
          userName={user?.name}
          companyName={user?.companyName}
        />
      ) : (
        <SocialHomePanel navigation={navigation} userName={user?.name} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
})
