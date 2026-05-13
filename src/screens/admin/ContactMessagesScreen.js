import React, { useEffect, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { deleteContactMessage, getContactMessages, markContactMessageRead } from '../../api/api';

export default function ContactMessagesScreen() {
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getContactMessages();
      setMessages(res.data || []);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const visible = useMemo(() => messages.filter(m => filter === 'all' || (filter === 'unread' ? !m.isRead : m.isRead)), [filter, messages]);

  const markRead = id => markContactMessageRead(id).then(load).catch(() => Alert.alert('Lỗi', 'Không thể cập nhật liên hệ.'));
  const remove = id => {
    Alert.alert('Xoá liên hệ', 'Bạn chắc chắn muốn xoá?', [
      { text: 'Huỷ' },
      { text: 'Xoá', style: 'destructive', onPress: () => deleteContactMessage(id).then(load).catch(() => Alert.alert('Lỗi', 'Không thể xoá liên hệ.')) },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
      <Text style={styles.title}>Liên hệ khách hàng</Text>
      <Text style={styles.sub}>Tin nhắn gửi từ web app và mobile app</Text>
      <View style={styles.tabs}>
        {[
          ['all', `Tất cả ${messages.length}`],
          ['unread', `Mới ${messages.filter(m => !m.isRead).length}`],
          ['read', `Đã đọc ${messages.filter(m => m.isRead).length}`],
        ].map(([value, label]) => (
          <TouchableOpacity key={value} style={[styles.tab, filter === value && styles.tabActive]} onPress={() => setFilter(value)}>
            <Text style={[styles.tabText, filter === value && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {visible.map(item => (
        <View key={item.id} style={[styles.card, !item.isRead && styles.unreadCard]}>
          <View style={styles.cardTop}>
            <View style={styles.avatar}><Ionicons name="mail" size={20} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.time}>{new Date(item.createdAt).toLocaleString('vi-VN')}</Text>
            </View>
            <Text style={[styles.badge, item.isRead ? styles.read : styles.unread]}>{item.isRead ? 'Đã đọc' : 'Mới'}</Text>
          </View>
          <Text style={styles.line}>Email: {item.email}</Text>
          {item.phone ? <Text style={styles.line}>SĐT: {item.phone}</Text> : null}
          {item.subject ? <Text style={styles.line}>Vấn đề: {item.subject}</Text> : null}
          <Text style={styles.message}>{item.message || 'Không có nội dung.'}</Text>
          <View style={styles.actions}>
            {!item.isRead && <TouchableOpacity style={styles.primaryBtn} onPress={() => markRead(item.id)}><Text style={styles.primaryText}>Đã đọc</Text></TouchableOpacity>}
            <TouchableOpacity style={styles.deleteBtn} onPress={() => remove(item.id)}><Text style={styles.deleteText}>Xoá</Text></TouchableOpacity>
          </View>
        </View>
      ))}
      {visible.length === 0 && <View style={styles.empty}><Text style={styles.emptyText}>Chưa có liên hệ phù hợp.</Text></View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f3fb' },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: '#1a1033', fontSize: 24, fontWeight: '900' },
  sub: { color: '#7b6f92', marginTop: 4, marginBottom: 16, fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#fff' },
  tabActive: { backgroundColor: '#6c5ce7' },
  tabText: { color: '#6d607d', fontWeight: '800', fontSize: 12 },
  tabTextActive: { color: '#fff' },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 12, elevation: 2 },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: '#f39c12' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  avatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center' },
  name: { color: '#1a1033', fontSize: 16, fontWeight: '900' },
  time: { color: '#9b90aa', fontSize: 12, marginTop: 2 },
  badge: { overflow: 'hidden', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, fontSize: 11, fontWeight: '900' },
  read: { backgroundColor: '#edf0f2', color: '#6d7378' },
  unread: { backgroundColor: '#fff4d6', color: '#9a6200' },
  line: { color: '#5c526c', fontSize: 13, marginBottom: 5, fontWeight: '700' },
  message: { color: '#2b2338', lineHeight: 20, marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  primaryBtn: { backgroundColor: '#00b894', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  primaryText: { color: '#fff', fontWeight: '900' },
  deleteBtn: { backgroundColor: '#fde8e8', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  deleteText: { color: '#c0392b', fontWeight: '900' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#8b809a', fontWeight: '800' },
});
