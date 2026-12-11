import { BottomTabScreenProps } from "@react-navigation/bottom-tabs"
import { StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { MainTabParamList } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors } from "../../theme"
import { CompanyHomePanel } from "./CompanyHomePanel"
import { SocialHomePanel } from "./SocialHomePanel"

type Props = BottomTabScreenProps<MainTabParamList, "Home">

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
