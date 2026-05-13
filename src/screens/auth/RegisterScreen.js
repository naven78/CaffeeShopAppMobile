import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ImageBackground, KeyboardAvoidingView, Platform, ActivityIndicator,
  ScrollView, Alert,
} from 'react-native';
import { registerApi } from '../../api/api';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const pwStrength = password.length >= 8 ? 'Mạnh' : password.length >= 6 ? 'Trung bình' : password.length >= 4 ? 'Yếu' : '';
  const pwStrengthColor = password.length >= 8 ? '#27ae60' : password.length >= 6 ? '#e67e22' : '#e74c3c';

  const handleRegister = async () => {
    const trimUser = username.trim();
    const trimPw = password.trim();
    if (!trimUser || !trimPw || !confirmPw) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin.'); return;
    }
    if (trimUser.length < 3) {
      Alert.alert('Lỗi', 'Tên đăng nhập phải có ít nhất 3 ký tự.'); return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimUser)) {
      Alert.alert('Lỗi', 'Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới (_).'); return;
    }
    if (trimPw.length < 4) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 4 ký tự.'); return;
    }
    if (trimPw !== confirmPw) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp.'); return;
    }
    setLoading(true);
    try {
      await registerApi({ username: trimUser, password: trimPw });
      Alert.alert('🎉 Thành công', 'Đăng ký thành công! Đang chuyển về trang đăng nhập.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      Alert.alert('Lỗi đăng ký', err.response?.data?.message || 'Lỗi đăng ký. Vui lòng thử lại.');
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
      <View style={styles.overlay} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={styles.brandEmoji}>☕</Text>
            <Text style={styles.brandName}>BREW HUB</Text>
            <Text style={styles.brandSub}>Tạo tài khoản để trải nghiệm</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Đăng Ký</Text>

            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Tên đăng nhập</Text>
              <TextInput style={styles.input} placeholder="Ít nhất 3 ký tự, không dấu..." placeholderTextColor="#aaa"
                value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Mật khẩu</Text>
              <View style={styles.pwRow}>
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Ít nhất 4 ký tự..." placeholderTextColor="#aaa"
                  value={password} onChangeText={setPassword} secureTextEntry={!showPw} />
                <TouchableOpacity onPress={() => setShowPw(!showPw)} style={styles.eyeBtn}>
                  <Text style={styles.eyeText}>{showPw ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {password.length > 0 && (
                <View style={styles.strengthRow}>
                  {[1,2,3,4].map(i => (
                    <View key={i} style={[styles.strengthBar, { backgroundColor: password.length >= i * 2 ? pwStrengthColor : '#e0e0e0' }]} />
                  ))}
                  <Text style={[styles.strengthText, { color: pwStrengthColor }]}>{pwStrength}</Text>
                </View>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Xác nhận mật khẩu</Text>
              <TextInput style={styles.input} placeholder="Nhập lại mật khẩu..." placeholderTextColor="#aaa"
                value={confirmPw} onChangeText={setConfirmPw} secureTextEntry />
            </View>

            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>ĐĂNG KÝ</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.link}>
              <Text style={styles.linkText}>Đã có tài khoản? <Text style={styles.linkBold}>Đăng nhập ngay</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const COFFEE = '#d38c44';
const DARK = '#4a3b32';

const styles = StyleSheet.create({
  bg: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 48 },
  brand: { alignItems: 'center', marginBottom: 28 },
  brandEmoji: { fontSize: 48, marginBottom: 6 },
  brandName: { fontSize: 34, fontWeight: '900', color: '#fff', letterSpacing: 4 },
  brandSub: { color: 'rgba(255,255,255,0.72)', marginTop: 6, fontSize: 14 },
  card: { backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 24, padding: 28, elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 20 },
  title: { fontSize: 22, fontWeight: '800', color: DARK, marginBottom: 20 },
  inputWrapper: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: '#888', letterSpacing: 0.5, marginBottom: 6, textTransform: 'uppercase' },
  input: { backgroundColor: '#f7f4f1', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, color: '#333', borderWidth: 1.5, borderColor: '#ecddd0' },
  pwRow: { flexDirection: 'row', alignItems: 'center' },
  eyeBtn: { position: 'absolute', right: 14, padding: 4 },
  eyeText: { fontSize: 18 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
  strengthBar: { flex: 1, height: 3, borderRadius: 4 },
  strengthText: { fontSize: 11, marginLeft: 6, fontWeight: '700' },
  btn: { backgroundColor: DARK, borderRadius: 50, paddingVertical: 15, alignItems: 'center', marginTop: 8, elevation: 6, shadowColor: DARK, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 1.5 },
  link: { marginTop: 20, alignItems: 'center' },
  linkText: { color: '#888', fontSize: 14 },
  linkBold: { color: COFFEE, fontWeight: '700' },
});
