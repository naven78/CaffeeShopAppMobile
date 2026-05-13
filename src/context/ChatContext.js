import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL, getChatHistory } from '../api/api';
import { getItem } from '../utils/storage';

const ChatContext = createContext(null);
const HUB_URL = API_BASE_URL.replace('/api', '/chatHub');

export function ChatProvider({ children }) {
  const [username, setUsername] = useState('');
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestNotification, setLatestNotification] = useState(null);
  const connectionRef = useRef(null);
  const notifyTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([getItem('username'), getItem('role')]).then(([storedUsername, role]) => {
      if (!active) return;
      if (role === 'user' && storedUsername) setUsername(storedUsername);
    });
    return () => { active = false; };
  }, []);

  const showNotification = useCallback((message) => {
    setLatestNotification(message);
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current);
    notifyTimerRef.current = setTimeout(() => setLatestNotification(null), 3600);
  }, []);

  useEffect(() => {
    if (!username) return undefined;
    let cancelled = false;

    getChatHistory(username)
      .then(res => {
        if (!cancelled) setMessages(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {});

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, { skipNegotiation: true, transport: signalR.HttpTransportType.WebSockets })
      .withAutomaticReconnect([0, 1500, 4000, 8000])
      .configureLogging(signalR.LogLevel.Information)
      .build();

    conn.on('ReceiveMessage', msg => {
      const isMine = msg.senderUsername === username;
      const isForMe = msg.receiverUsername === username || msg.receiverUsername === 'all';
      if (!isMine && !isForMe) return;

      setMessages(prev => [...prev, msg]);
      if (!isMine) {
        setUnreadCount(prev => prev + 1);
        showNotification(msg);
      }
    });

    conn.onreconnecting(() => setConnected(false));
    conn.onreconnected(() => {
      setConnected(true);
      conn.invoke('JoinRoom', username).catch(() => {});
    });
    conn.onclose(() => setConnected(false));

    conn.start()
      .then(() => {
        if (cancelled) return;
        connectionRef.current = conn;
        setConnected(true);
        return conn.invoke('JoinRoom', username);
      })
      .catch(() => setConnected(false));

    return () => {
      cancelled = true;
      setConnected(false);
      if (connectionRef.current === conn) connectionRef.current = null;
      if (conn.state !== signalR.HubConnectionState.Disconnected) {
        conn.stop().catch(() => {});
      }
    };
  }, [showNotification, username]);

  useEffect(() => () => {
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current);
  }, []);

  const sendMessage = useCallback(async (text) => {
    const body = String(text || '').trim();
    const conn = connectionRef.current;
    if (!body || !username || !conn || conn.state !== signalR.HubConnectionState.Connected) {
      return false;
    }
    await conn.invoke('SendMessage', username, 'Admin', body, false);
    return true;
  }, [username]);

  const markRead = useCallback(() => {
    setUnreadCount(0);
    setLatestNotification(null);
  }, []);

  const value = useMemo(() => ({
    username,
    messages,
    connected,
    unreadCount,
    latestNotification,
    sendMessage,
    markRead,
  }), [connected, latestNotification, markRead, messages, sendMessage, unreadCount, username]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
}
