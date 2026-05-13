import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL, getChatHistory, getChatUsers } from '../../api/api';

const HUB_URL = API_BASE_URL.replace('/api', '/chatHub');

export default function SupportChatScreen() {
  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [connected, setConnected] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const connectionRef = useRef(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    getChatUsers()
      .then(res => setUsers(res.data))
      .catch(console.error);

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, { skipNegotiation: true, transport: signalR.HttpTransportType.WebSockets })
      .withAutomaticReconnect([0, 1500, 4000, 8000])
      .build();

    conn.on('ReceiveMessage', (msg) => {
      if (!msg.isAdmin && msg.senderUsername) {
        setUsers(prev => prev.includes(msg.senderUsername) ? prev : [...prev, msg.senderUsername]);
      }
      setMessages(prev => [...prev, msg]);
    });

    conn.start()
      .then(async () => {
        await conn.invoke('JoinRoom', 'Admin');
        setConnected(true);
      })
      .catch(e => console.error('SignalR:', e));

    conn.onreconnecting(() => setConnected(false));
    conn.onreconnected(() => {
      setConnected(true);
      conn.invoke('JoinRoom', 'Admin').catch(() => {});
    });
    conn.onclose(() => setConnected(false));

    connectionRef.current = conn;
    return () => {
      if (conn.state !== signalR.HubConnectionState.Disconnected) conn.stop().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (activeUser) {
      setLoadingHistory(true);
      getChatHistory(activeUser)
        .then(res => setMessages(res.data))
        .catch(console.error)
        .finally(() => setLoadingHistory(false));
    }
  }, [activeUser]);

  const sendMessage = async () => {
    if (!messageText.trim() || !activeUser || !connected) return;
    try {
      await connectionRef.current.invoke('SendMessage', 'Admin', activeUser, messageText.trim(), true);
      setMessageText('');
    } catch (e) { console.error(e); }
  };

  const currentMessages = messages.filter(
    m => m.senderUsername === activeUser || m.receiverUsername === activeUser
  );

  // ---- USER LIST VIEW ----
  if (!activeUser) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Connection Status */}
        <View style={[styles.statusBar, { backgroundColor: connected ? '#e8f5e9' : '#fce4ec' }]}>
          <View style={[styles.statusDot, { backgroundColor: connected ? '#2e7d32' : '#c62828' }]} />
          <Text style={[styles.statusText, { color: connected ? '#2e7d32' : '#c62828' }]}>
            {connected ? 'Realtime đang hoạt động' : 'Mất kết nối máy chủ'}
          </Text>
        </View>

        <FlatList
          data={users}
          keyExtractor={item => item}
          contentContainerStyle={styles.userList}
          ListHeaderComponent={
            <Text style={styles.listHeader}>
              💬 Khách hàng cần hỗ trợ ({users.length})
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userCard}
              onPress={() => setActiveUser(item)}
              activeOpacity={0.7}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.substring(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{item}</Text>
                <Text style={styles.userHint}>Nhấn để xem cuộc trò chuyện</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>Chưa có khách hàng nhắn tin</Text>
              <Text style={styles.emptyHint}>Khi có khách gửi tin, họ sẽ xuất hiện tại đây</Text>
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  // ---- CHAT VIEW ----
  return (
    <SafeAreaView style={styles.container}>
      {/* Chat Header */}
      <View style={styles.chatTopBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setActiveUser(null)}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{activeUser.substring(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.chatUserName}>{activeUser}</Text>
          <Text style={styles.chatStatus}>{connected ? '🟢 Đang kết nối' : '🔴 Mất kết nối'}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        {loadingHistory ? (
          <ActivityIndicator style={{ flex: 1 }} color="#6c5ce7" size="large" />
        ) : (
          <FlatList
            ref={flatListRef}
            data={currentMessages}
            keyExtractor={(item, idx) => String(item.id || idx)}
            contentContainerStyle={styles.msgList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            renderItem={({ item }) => {
              const isMe = item.isAdmin;
              return (
                <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
                  {!isMe && (
                    <View style={[styles.msgAvatar]}>
                      <Text style={styles.msgAvatarText}>{activeUser.substring(0, 1).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                    <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>
                      {item.message}
                    </Text>
                    <Text style={[styles.msgTime, isMe ? styles.msgTimeMe : styles.msgTimeOther]}>
                      {new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!</Text>
              </View>
            }
          />
        )}

        {/* Input */}
        <View style={styles.inputArea}>
          <TextInput
            style={styles.input}
            placeholder={`Gửi tới ${activeUser}...`}
            placeholderTextColor="#aaa"
            value={messageText}
            onChangeText={setMessageText}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!messageText.trim() || !connected) && styles.sendBtnDisabled]}
            disabled={!messageText.trim() || !connected}
            onPress={sendMessage}
          >
            <Text style={styles.sendBtnText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5fa' },

  statusBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8, paddingHorizontal: 16, gap: 8,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },

  // User List
  userList: { padding: 16, paddingTop: 8 },
  listHeader: { fontSize: 16, fontWeight: '900', color: '#2c2c2c', marginBottom: 16, paddingHorizontal: 4 },
  userCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 10,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6,
    gap: 14,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '900', color: '#fff' },
  userName: { fontSize: 16, fontWeight: '800', color: '#2c2c2c', marginBottom: 2 },
  userHint: { fontSize: 12, color: '#aaa' },
  chevron: { fontSize: 24, color: '#ccc', fontWeight: '300' },

  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#555', marginBottom: 8 },
  emptyHint: { fontSize: 13, color: '#bbb', textAlign: 'center', paddingHorizontal: 40 },

  // Chat View
  chatTopBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 12, gap: 12,
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#f5f5fa', alignItems: 'center', justifyContent: 'center',
  },
  backBtnText: { fontSize: 24, color: '#6c5ce7', fontWeight: '700', lineHeight: 28 },
  chatUserName: { fontSize: 16, fontWeight: '800', color: '#2c2c2c' },
  chatStatus: { fontSize: 11, color: '#888', marginTop: 1 },

  msgList: { padding: 16, paddingBottom: 8 },
  msgRow: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end', gap: 8 },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  msgAvatar: {
    width: 30, height: 30, borderRadius: 10,
    backgroundColor: '#e0d9ff', alignItems: 'center', justifyContent: 'center',
  },
  msgAvatarText: { fontSize: 12, fontWeight: '800', color: '#6c5ce7' },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMe: { backgroundColor: '#6c5ce7', borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#eee', borderBottomLeftRadius: 4, elevation: 1 },
  msgText: { fontSize: 14, lineHeight: 20 },
  msgTextMe: { color: '#fff' },
  msgTextOther: { color: '#333' },
  msgTime: { fontSize: 10, marginTop: 4 },
  msgTimeMe: { color: 'rgba(255,255,255,0.65)', textAlign: 'right' },
  msgTimeOther: { color: '#bbb' },

  emptyChat: { flex: 1, alignItems: 'center', paddingTop: 60 },
  emptyChatText: { color: '#ccc', fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },

  inputArea: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 12, backgroundColor: '#fff',
    borderTopWidth: 1, borderTopColor: '#f0f0f0',
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: -1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  input: {
    flex: 1, backgroundColor: '#f5f5fa', borderRadius: 24,
    paddingHorizontal: 18, paddingVertical: 11, fontSize: 14, color: '#333',
    borderWidth: 1, borderColor: '#e8e8f0',
  },
  sendBtn: {
    width: 46, height: 46, borderRadius: 16,
    backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center',
    elevation: 3,
  },
  sendBtnDisabled: { backgroundColor: '#c5c0e8', elevation: 0 },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
