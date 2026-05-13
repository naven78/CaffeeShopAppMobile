import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useChat } from '../context/ChatContext';

export default function InAppNotification() {
  const { latestNotification, markRead } = useChat();
  const translateY = useRef(new Animated.Value(-90)).current;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: latestNotification ? 0 : -90,
      useNativeDriver: true,
      damping: 18,
      stiffness: 160,
    }).start();
  }, [latestNotification, translateY]);

  if (!latestNotification) return null;

  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { transform: [{ translateY }] }]}>
      <TouchableOpacity activeOpacity={0.9} onPress={markRead} style={styles.card}>
        <View style={styles.icon}>
          <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
        </View>
        <View style={styles.textBox}>
          <Text style={styles.title}>Tin nhắn mới từ Brew Hub</Text>
          <Text numberOfLines={1} style={styles.body}>{latestNotification.message}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 42,
    left: 14,
    right: 14,
    zIndex: 1000,
  },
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
    backgroundColor: '#d38c44',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textBox: { flex: 1 },
  title: { color: '#fff', fontSize: 13, fontWeight: '900' },
  body: { color: '#e7d7c6', fontSize: 12, marginTop: 2 },
});
