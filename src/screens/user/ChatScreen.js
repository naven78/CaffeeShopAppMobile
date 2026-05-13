import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useChat } from '../../context/ChatContext';

export default function ChatScreen() {
  const { username, messages, connected, sendMessage, markRead } = useChat();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(React.useCallback(() => {
    markRead();
    Animated.timing(fadeAnim, { toValue: 1, duration: 360, useNativeDriver: true }).start();
    return undefined;
  }, [fadeAnim, markRead]));

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd?.({ animated: true });
    }, 80);
    return () => clearTimeout(timer);
  }, [messages.length]);

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    const body = text;
    setText('');
    setSending(true);
    try {
      const ok = await sendMessage(body);
      if (!ok) setText(body);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }) => {
    const mine = item.senderUsername === username;
    return (
      <View style={[styles.messageRow, mine ? styles.mineRow : styles.theirRow]}>
        <View style={[styles.bubble, mine ? styles.mineBubble : styles.theirBubble]}>
          <Text style={[styles.messageText, mine ? styles.mineText : styles.theirText]}>{item.message}</Text>
          <Text style={[styles.timeText, mine ? styles.mineTime : styles.theirTime]}>
            {formatTime(item.sentAt || item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons name="cafe" size={23} color="#fff" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.title}>Brew Hub Support</Text>
            <Text style={styles.subtitle}>{connected ? 'Đang hỗ trợ realtime' : 'Đang kết nối lại...'}</Text>
          </View>
          <View style={[styles.statusDot, connected ? styles.online : styles.offline]} />
        </View>

        <View style={styles.notice}>
          <Ionicons name="notifications" size={17} color="#a96a2f" />
          <Text style={styles.noticeText}>Bạn sẽ thấy thông báo trong app khi nhân viên phản hồi.</Text>
        </View>

        {!username ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color="#d38c44" />
            <Text style={styles.emptyText}>Đang tải tài khoản chat...</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item, index) => String(item.id || `${item.sentAt || 'msg'}-${index}`)}
            renderItem={renderMessage}
            contentContainerStyle={messages.length ? styles.list : styles.emptyList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={46} color="#d9c7b3" />
                <Text style={styles.emptyTitle}>Bắt đầu cuộc trò chuyện</Text>
                <Text style={styles.emptyText}>Nhắn cho nhân viên nếu bạn cần hỗ trợ đơn hàng, thanh toán hoặc khuyến mãi.</Text>
              </View>
            }
          />
        )}

        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor="#ad9b88"
            multiline
          />
          <TouchableOpacity
            onPress={handleSend}
            activeOpacity={0.85}
            disabled={!text.trim() || sending || !connected}
            style={[styles.sendBtn, (!text.trim() || sending || !connected) && styles.sendBtnDisabled]}
          >
            {sending ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="send" size={19} color="#fff" />}
          </TouchableOpacity>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

function formatTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f2ec' },
  inner: { flex: 1 },
  header: {
    paddingTop: 54,
    paddingHorizontal: 18,
    paddingBottom: 18,
    backgroundColor: '#2c2118',
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#d38c44',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: { flex: 1 },
  title: { color: '#fff', fontSize: 20, fontWeight: '900' },
  subtitle: { color: '#e8d4c0', fontSize: 12, marginTop: 3 },
  statusDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  online: { backgroundColor: '#27ae60' },
  offline: { backgroundColor: '#e67e22' },
  notice: {
    margin: 16,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#fff8ef',
    borderWidth: 1,
    borderColor: '#f1dfca',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: { flex: 1, color: '#765a43', fontSize: 12, fontWeight: '700' },
  list: { paddingHorizontal: 14, paddingBottom: 18 },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26 },
  messageRow: { marginVertical: 5, flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mineBubble: { backgroundColor: '#d38c44', borderBottomRightRadius: 5 },
  theirBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 5, borderWidth: 1, borderColor: '#eadbcc' },
  messageText: { fontSize: 14, lineHeight: 20 },
  mineText: { color: '#fff', fontWeight: '700' },
  theirText: { color: '#3f3025', fontWeight: '600' },
  timeText: { fontSize: 10, marginTop: 5, alignSelf: 'flex-end' },
  mineTime: { color: 'rgba(255,255,255,0.75)' },
  theirTime: { color: '#a99682' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emptyTitle: { color: '#3d2b1f', fontSize: 18, fontWeight: '900', marginTop: 12 },
  emptyText: { color: '#9a8571', textAlign: 'center', lineHeight: 20, marginTop: 8 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eadbcc',
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 20,
    backgroundColor: '#f6efe8',
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: '#3d2b1f',
    fontSize: 14,
    fontWeight: '600',
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#d38c44',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  sendBtnDisabled: { backgroundColor: '#d9c7b3' },
});
