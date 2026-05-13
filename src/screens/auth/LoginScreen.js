import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ImageBackground, KeyboardAvoidingView, Platform, ActivityIndicator,
  StatusBar, Alert,
} from 'react-native';
import { loginApi } from '../../api/api';
import { setItem } from '../../utils/storage';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tên tài khoản và mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const res = await loginApi({ username: username.trim(), password });
      await setItem('role', res.data.role);
      await setItem('username', res.data.username);
      if (res.data.role === 'admin') {
        navigation.reset({ index: 0, routes: [{ name: 'AdminDrawer' }] });
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'UserTabs' }] });
      }
    } catch (err) {
      const msg = err?.response?.data?.message
        || err?.message
        || 'Không thể kết nối đến server.';
      Alert.alert('Lỗi đăng nhập', `${msg}\n\n(URL: ${require('../../api/api').API_BASE_URL})`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={{ uri: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=2000&auto=format&fit=crop' }}
      style={styles.bg}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.overlay} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        {/* Brand */}
        <View style={styles.brand}>
          <Text style={styles.brandEmoji}>☕</Text>
          <Text style={styles.brandName}>BREW HUB</Text>
          <Text style={styles.brandSub}>Đăng nhập để khám phá hương vị</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <Text style={styles.title}>Chào mừng trở lại</Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Tên tài khoản</Text>
            <TextInput
              style={styles.input}
              placeholder="Nhập tên đăng nhập..."
              placeholderTextColor="#aaa"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Mật khẩu</Text>
            <View style={styles.pwRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Nhập mật khẩu..."
                placeholderTextColor="#aaa"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
              />
              <TouchableOpacity onPress={() => setShowPw(!showPw)} style={styles.eyeBtn}>
                <Text style={styles.eyeText}>{showPw ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleLogin} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>ĐĂNG NHẬP</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.link}>
            <Text style={styles.linkText}>Chưa có tài khoản? <Text style={styles.linkBold}>Đăng ký ngay</Text></Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const COFFEE = '#d38c44';
const DARK = '#4a3b32';

const styles = StyleSheet.create({
  bg: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.58)' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  brand: { alignItems: 'center', marginBottom: 32 },
  brandEmoji: { fontSize: 52, marginBottom: 8 },
  brandName: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: 4 },
  brandSub: { color: 'rgba(255,255,255,0.72)', marginTop: 6, fontSize: 14 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: DARK, marginBottom: 24 },
  inputWrapper: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: '#888', letterSpacing: 0.5, marginBottom: 6, textTransform: 'uppercase' },
  input: {
    backgroundColor: '#f7f4f1',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: '#333',
    borderWidth: 1.5,
    borderColor: '#ecddd0',
  },
  pwRow: { flexDirection: 'row', alignItems: 'center' },
  eyeBtn: { position: 'absolute', right: 14, padding: 4 },
  eyeText: { fontSize: 18 },
  btn: {
    backgroundColor: DARK,
    borderRadius: 50,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 1.5 },
  link: { marginTop: 20, alignItems: 'center' },
  linkText: { color: '#888', fontSize: 14 },
  linkBold: { color: COFFEE, fontWeight: '700' },
});
