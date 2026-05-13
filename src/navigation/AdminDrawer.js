import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, TouchableOpacity, Alert, StatusBar, ScrollView } from 'react-native';

import DashboardScreen from '../screens/admin/DashboardScreen';
import OrdersScreen from '../screens/admin/OrdersScreen';
import ProductsScreen from '../screens/admin/ProductsScreen';
import UsersScreen from '../screens/admin/UsersScreen';
import SupportChatScreen from '../screens/admin/SupportChatScreen';
import PromoManagementScreen from '../screens/admin/PromoManagementScreen';
import PopupSettingsScreen from '../screens/admin/PopupSettingsScreen';
import LoyaltyLeaderboardScreen from '../screens/admin/LoyaltyLeaderboardScreen';
import NewsManagementScreen from '../screens/admin/NewsManagementScreen';
import ContactMessagesScreen from '../screens/admin/ContactMessagesScreen';
import { clearAll } from '../utils/storage';

const Drawer = createDrawerNavigator();

const NAV_ITEMS = [
  { name: 'Dashboard', title: 'Tổng quan', icon: 'grid', color: '#6c5ce7' },
  { name: 'Orders', title: 'Đơn hàng', icon: 'receipt', color: '#00b894' },
  { name: 'Products', title: 'Sản phẩm', icon: 'cafe', color: '#fdcb6e' },
  { name: 'Promo', title: 'Khuyến mãi', icon: 'pricetags', color: '#d38c44' },
  { name: 'Popup', title: 'Popup', icon: 'megaphone', color: '#e84393' },
  { name: 'Loyalty', title: 'Điểm thưởng', icon: 'star', color: '#f1c40f' },
  { name: 'News', title: 'Tin tức', icon: 'newspaper', color: '#00cec9' },
  { name: 'Contacts', title: 'Liên hệ', icon: 'mail', color: '#74b9ff' },
  { name: 'Users', title: 'Tài khoản', icon: 'people', color: '#0984e3' },
  { name: 'SupportChat', title: 'Chat hỗ trợ', icon: 'chatbubbles', color: '#e17055' },
];

function CustomDrawerContent({ navigation, state }) {
  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có muốn đăng xuất khỏi trang admin?', [
      { text: 'Hủy' },
      {
        text: 'Đăng xuất', style: 'destructive', onPress: async () => {
          await clearAll();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#1a1033' }}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1033" />

      {/* Brand Header */}
      <View style={{
        paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
      }}>
        <View style={{
          width: 56, height: 56, borderRadius: 18,
          backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center', marginBottom: 14,
        }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>BH</Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 }}>BREW HUB</Text>
        <Text style={{ color: '#9f8fd4', fontSize: 12, marginTop: 3, fontWeight: '600' }}>
          Admin Dashboard
        </Text>
      </View>

      {/* Nav Items */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 12, paddingHorizontal: 12, paddingBottom: 12 }}>
        {NAV_ITEMS.map((item, index) => {
          const isFocused = state.index === index;
          return (
            <TouchableOpacity
              key={item.name}
              onPress={() => navigation.navigate(item.name)}
              style={{
                flexDirection: 'row', alignItems: 'center',
                paddingVertical: 14, paddingHorizontal: 16,
                borderRadius: 16, marginBottom: 4,
                backgroundColor: isFocused ? 'rgba(108,92,231,0.18)' : 'transparent',
              }}
              activeOpacity={0.7}
            >
              <View style={{
                width: 38, height: 38, borderRadius: 12,
                backgroundColor: isFocused ? item.color : 'rgba(255,255,255,0.07)',
                alignItems: 'center', justifyContent: 'center', marginRight: 14,
              }}>
                <Ionicons name={item.icon} size={18} color={isFocused ? '#fff' : '#7a6a9a'} />
              </View>
              <Text style={{
                color: isFocused ? '#fff' : '#8a7ab0',
                fontSize: 15, fontWeight: isFocused ? '800' : '600',
              }}>
                {item.title}
              </Text>
              {isFocused && (
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: item.color }} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Logout */}
      <TouchableOpacity
        onPress={handleLogout}
        style={{
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 28, paddingVertical: 20,
          borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)',
          marginBottom: 8,
        }}
        activeOpacity={0.7}
      >
        <View style={{
          width: 38, height: 38, borderRadius: 12,
          backgroundColor: 'rgba(225,62,62,0.15)',
          alignItems: 'center', justifyContent: 'center', marginRight: 14,
        }}>
          <Ionicons name="log-out-outline" size={20} color="#e17055" />
        </View>
        <Text style={{ color: '#e17055', fontSize: 15, fontWeight: '800' }}>Đăng xuất</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AdminDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: '#1a1033',
          elevation: 0, shadowOpacity: 0,
        },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800', fontSize: 16, color: '#fff' },
        drawerType: 'front',
        drawerStyle: { width: 280 },
        overlayColor: 'rgba(0,0,0,0.6)',
      }}
    >
      {NAV_ITEMS.map(item => (
        <Drawer.Screen
          key={item.name}
          name={item.name}
          options={{ title: item.title }}
          component={
            item.name === 'Dashboard'    ? DashboardScreen :
            item.name === 'Orders'       ? OrdersScreen :
            item.name === 'Products'     ? ProductsScreen :
            item.name === 'Promo'        ? PromoManagementScreen :
            item.name === 'Popup'        ? PopupSettingsScreen :
            item.name === 'Loyalty'      ? LoyaltyLeaderboardScreen :
            item.name === 'News'         ? NewsManagementScreen :
            item.name === 'Contacts'     ? ContactMessagesScreen :
            item.name === 'Users'        ? UsersScreen :
            SupportChatScreen
          }
        />
      ))}
    </Drawer.Navigator>
  );
}


