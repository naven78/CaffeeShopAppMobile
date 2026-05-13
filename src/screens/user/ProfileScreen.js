import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getProfile, updateProfile } from '../../api/api';
import { clearAll, getItem } from '../../utils/storage';

const ROLE_INFO = {
  admin: { label: 'Quản trị viên', color: '#c0392b', bg: '#fdecea' },
  user: { label: 'Khách hàng', color: '#155724', bg: '#d4edda' },
};

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getItem('username').then(u => {
      if (!u) {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        return;
      }
      setUsername(u);
      getProfile(u)
        .then(res => setProfile(res.data))
        .catch(() => navigation.reset({ index: 0, routes: [{ name: 'Login' }] }))
        .finally(() => setLoading(false));
    });
  }, [navigation]);

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin.');
      return;
    }
    if (newPw.length < 4) {
      Alert.alert('Lỗi', 'Mật khẩu mới phải có ít nhất 4 ký tự.');
      return;
    }
    if (newPw !== confirmPw) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      await updateProfile(username, { currentPassword: currentPw, newPassword: newPw });
      Alert.alert('Thành công', 'Đổi mật khẩu thành công.');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất không?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await clearAll();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  if (loading) return <ActivityIndicator style={styles.loader} color="#d38c44" size="large" />;

  const roleInfo = ROLE_INFO[profile?.role] || ROLE_INFO.user;
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.profileCard}>
          <View style={styles.profileBanner} />
          <View style={styles.avatarRow}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{profile?.username}</Text>
              <View style={[styles.roleBadge, { backgroundColor: roleInfo.bg }]}>
                <Text style={[styles.roleBadgeText, { color: roleInfo.color }]}>{roleInfo.label}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Thông tin tài khoản</Text>
          {[
            { label: 'Tên đăng nhập', value: profile?.username },
            { label: 'Phân quyền', value: roleInfo.label },
            { label: 'ID tài khoản', value: `#${profile?.id}` },
            { label: 'Trạng thái', value: 'Đang hoạt động' },
          ].map(item => (
            <View key={item.label} style={styles.infoItem}>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Đổi mật khẩu</Text>
          {[
            { key: 'currentPw', val: currentPw, set: setCurrentPw, ph: 'Nhập mật khẩu hiện tại' },
            { key: 'newPw', val: newPw, set: setNewPw, ph: 'Mật khẩu mới, ít nhất 4 ký tự' },
            { key: 'confirmPw', val: confirmPw, set: setConfirmPw, ph: 'Xác nhận mật khẩu mới' },
          ].map(field => (
            <TextInput key={field.key} style={styles.input} placeholder={field.ph} placeholderTextColor="#999" value={field.val} onChangeText={field.set} secureTextEntry />
          ))}
          <TouchableOpacity style={[styles.btn, submitting && styles.btnDisabled]} onPress={handleChangePassword} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Lưu thay đổi</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={[styles.cardTitle, { color: '#c0392b' }]}>Vùng nguy hiểm</Text>
          <View style={styles.dangerRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.dangerLabel}>Đăng xuất khỏi hệ thống</Text>
              <Text style={styles.dangerHint}>Phiên đăng nhập hiện tại sẽ bị kết thúc.</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutBtnText}>Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: '#faf9f8' },
  container: { flex: 1, backgroundColor: '#faf9f8' },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', marginBottom: 16, elevation: 3 },
  profileBanner: { height: 80, backgroundColor: '#d38c44' },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, paddingBottom: 20, marginTop: -36 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#c0392b', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff', marginRight: 16 },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 28 },
  profileInfo: { paddingTop: 40 },
  profileName: { fontSize: 20, fontWeight: '900', color: '#4a3b32', marginBottom: 6 },
  roleBadge: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, alignSelf: 'flex-start' },
  roleBadgeText: { fontWeight: '800', fontSize: 12 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 3 },
  cardTitle: { fontSize: 16, fontWeight: '900', color: '#4a3b32', marginBottom: 16 },
  infoItem: { backgroundColor: '#f8f6f3', borderRadius: 12, padding: 14, marginBottom: 10 },
  infoLabel: { fontSize: 10, fontWeight: '900', color: '#999', letterSpacing: 1, marginBottom: 4, textTransform: 'uppercase' },
  infoValue: { fontSize: 15, fontWeight: '800', color: '#4a3b32' },
  input: { backgroundColor: '#f7f4f1', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 14, color: '#333', borderWidth: 1.5, borderColor: '#ecddd0', marginBottom: 12 },
  btn: { backgroundColor: '#d38c44', borderRadius: 50, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  dangerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff5f5', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#fbd3d0' },
  dangerLabel: { fontWeight: '800', color: '#4a3b32', fontSize: 14, marginBottom: 2 },
  dangerHint: { color: '#999', fontSize: 12 },
  logoutBtn: { backgroundColor: '#e74c3c', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  logoutBtnText: { color: '#fff', fontWeight: '900', fontSize: 13 },
});
