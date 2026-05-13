import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL } from '../api/api';
import { getItem } from '../utils/storage';

const HUB_URL = API_BASE_URL.replace('/api', '/paymentHub');

export default function OrderStatusNotifier() {
  const [notice, setNotice] = useState(null);
  const translateY = useRef(new Animated.Value(-90)).current;
  const timerRef = useRef(null);

  useEffect(() => {
    let conn;
    let cancelled = false;

    getItem('username').then(username => {
      if (!username || cancelled) return;
      conn = new signalR.HubConnectionBuilder()
        .withUrl(HUB_URL, { skipNegotiation: true, transport: signalR.HttpTransportType.WebSockets })
        .withAutomaticReconnect([0, 1500, 4000, 8000])
        .build();

      conn.on('OrderStatusChanged', data => {
        setNotice(data.message || `Đơn #${data.orderId} đã cập nhật trạng thái.`);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setNotice(null), 3800);
      });

      conn.onreconnected(() => conn.invoke('WatchUserOrders', username).catch(() => {}));
      conn.start()
        .then(() => conn.invoke('WatchUserOrders', username))
        .catch(() => {});
    });

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (conn && conn.state !== signalR.HubConnectionState.Disconnected) conn.stop().catch(() => {});
    };
  }, []);

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: notice ? 0 : -90,
      useNativeDriver: true,
      damping: 18,
      stiffness: 160,
    }).start();
  }, [notice, translateY]);

  if (!notice) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { transform: [{ translateY }] }]}>
      <View style={styles.card}>
        <View style={styles.icon}><Ionicons name="receipt" size={18} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Thông báo đơn hàng</Text>
          <Text numberOfLines={2} style={styles.body}>{notice}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 92, left: 14, right: 14, zIndex: 999 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2c2118',
    borderRadius: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 12,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#27ae60',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  title: { color: '#fff', fontSize: 13, fontWeight: '900' },
  body: { color: '#e7d7c6', fontSize: 12, marginTop: 2 },
});
