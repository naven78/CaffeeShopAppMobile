import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  FlatList, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL, getChatHistory } from '../api/api';

const HUB_URL = API_BASE_URL.replace('/api', '/chatHub');

export default function ChatWidget({ username }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const connectionRef = useRef(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    if (!username || username === 'Guest') return undefined;

    if (username && username !== 'Guest') {
      getChatHistory(username)
        .then(res => setMessages(res.data || []))
        .catch(console.error);
    }

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect()
      .build();

    conn.on('ReceiveMessage', (msg) => {
      if (msg.senderUsername === username || msg.receiverUsername === username || msg.receiverUsername === 'All') {
        setMessages(prev => [...prev, msg]);
      }
    });

    let cancelled = false;
    conn.start()
      .then(async () => {
        if (cancelled) return;
        if (username) await conn.invoke('JoinRoom', username);
        setConnected(true);
      })
      .catch(e => {
        if (!cancelled) console.error('SignalR connection failed:', e);
      });

    connectionRef.current = conn;
    return () => {
      cancelled = true;
      setConnected(false);
      if (conn.state !== signalR.HubConnectionState.Disconnected) {
        conn.stop().catch(() => {});
      }
    };
  }, [username]);

  const sendMessage = async () => {
    if (!text.trim() || !connected) return;
    const conn = connectionRef.current;
    if (!conn || conn.state !== signalR.HubConnectionState.Connected) return;
    try {
      await conn.invoke('SendMessage', username, 'Admin', text.trim(), false);
      setText('');
    } catch (e) {
      console.error('Send message error:', e);
    }
  };

  if (!isOpen) {
    return (
      <TouchableOpacity style={styles.fabButton} onPress={() => setIsOpen(true)}>
        <Text style={styles.fabIcon}>💬</Text>
        {!connected && <View style={styles.offlineDot} />}
      </TouchableOpacity>
    );
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={() => setIsOpen(false)}>
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setIsOpen(false)} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.chatContainer}
        >
          {/* Header */}
          <View style={styles.chatHeader}>
            <Text style={styles.chatHeaderEmoji}>☕</Text>
            <View>
              <Text style={styles.chatHeaderTitle}>CSKH - Brew Hub</Text>
              <Text style={styles.chatHeaderSub}>{connected ? '🟢 Đang kết nối' : '🔴 Đang kết nối...'}</Text>
            </View>
            <TouchableOpacity onPress={() => setIsOpen(false)} style={styles.chatCloseBtn}>
              <Text style={styles.chatCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item, idx) => String(item.id || idx)}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            style={styles.msgList}
            ListHeaderComponent={<Text style={styles.chatStartText}>-- Bắt đầu trò chuyện --</Text>}
            renderItem={({ item }) => {
              const isMe = item.senderUsername === username;
              return (
                <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
                  <View style={[styles.msgBubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                    <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>{item.message}</Text>
                    <Text style={[styles.msgTime, isMe ? styles.msgTimeMe : styles.msgTimeOther]}>
                      {new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            }}
          />

          {/* Input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.chatInput}
              placeholder="Nhập tin nhắn..."
              placeholderTextColor="#aaa"
              value={text}
              onChangeText={setText}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!text.trim() || !connected) && styles.sendBtnDisabled]}
              onPress={sendMessage}
              disabled={!text.trim() || !connected}
            >
              <Text style={styles.sendBtnText}>➤</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const COFFEE = '#d38c44';
const DARK = '#4a3b32';

const styles = StyleSheet.create({
  fabButton: {
    position: 'absolute', bottom: 24, right: 24,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: DARK,
    alignItems: 'center', justifyContent: 'center',
    elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  fabIcon: { fontSize: 26 },
  offlineDot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: '#e74c3c', borderWidth: 2, borderColor: '#fff' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  chatContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    height: 480,
    overflow: 'hidden',
    elevation: 16,
  },
  chatHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingVertical: 16,
    backgroundColor: DARK,
  },
  chatHeaderEmoji: { fontSize: 28 },
  chatHeaderTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  chatHeaderSub: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 1 },
  chatCloseBtn: { marginLeft: 'auto', width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  chatCloseText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  msgList: { flex: 1, paddingHorizontal: 16, backgroundColor: '#f8f9fa' },
  chatStartText: { textAlign: 'center', color: '#aaa', fontSize: 12, marginVertical: 16 },
  msgRow: { flexDirection: 'row', marginBottom: 12 },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  msgBubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMe: { backgroundColor: DARK, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: '#fff', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#e8e8e8' },
  msgText: { fontSize: 14, lineHeight: 20 },
  msgTextMe: { color: '#fff' },
  msgTextOther: { color: '#333' },
  msgTime: { fontSize: 10, marginTop: 4 },
  msgTimeMe: { color: 'rgba(255,255,255,0.6)', textAlign: 'right' },
  msgTimeOther: { color: '#aaa' },
  inputRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#eee', backgroundColor: '#fff', gap: 10 },
  chatInput: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: '#333' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: DARK, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
