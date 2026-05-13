import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, View } from 'react-native';

import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import UserTabs from './src/navigation/UserTabs';
import AdminDrawer from './src/navigation/AdminDrawer';
import { getItem } from './src/utils/storage';

import { CartProvider } from './src/context/CartContext';

const Stack = createStackNavigator();


export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const username = await getItem('username');
      const role = await getItem('role');

      if (username) {
        if (role === 'admin') setInitialRoute('AdminDrawer');
        else setInitialRoute('UserTabs');
      } else {
        setInitialRoute('Login');
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#d38c44" />
      </View>
    );
  }

  return (
    <CartProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false, animationEnabled: true }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="UserTabs" component={UserTabs} />
          <Stack.Screen name="AdminDrawer" component={AdminDrawer} />
        </Stack.Navigator>
      </NavigationContainer>
    </CartProvider>
  );
}
