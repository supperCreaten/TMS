import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';
import { HomeScreen } from '../screens/home/HomeScreen';
import { MessageScreen } from '../screens/message/MessageScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { colors } from '../theme';
import { AppTabBar } from './AppTabBar';
import { WaybillNavigator } from './WaybillNavigator';
import { MainTabParamList } from '../interface';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      safeAreaInsets={{ top: 0, right: 0, bottom: 0, left: 0 }}
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        sceneStyle: styles.scene,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Waybill" component={WaybillNavigator} />
      <Tab.Screen name="Message" component={MessageScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  scene: {
    backgroundColor: colors.backgroundSoft,
  },
});
