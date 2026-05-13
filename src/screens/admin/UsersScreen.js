import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, TextInput, Modal, KeyboardAvoidingView,
} from 'react-native';
import { getAllUsers, updateUserRole, resetUserPassword, deleteUser } from '../../api/api';

export default function UsersScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resetModal, setResetModal] = useState({ visible: false, user: null, newPw: '' });

  const load = () => {
    setLoading(true);
    getAllUsers()
      .then(r => setUsers(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load() }, []);

  const handleRoleToggle = (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    Alert.alert('Đổi quyền', `Đổi quyền của ${user.username} thành ${newRole.toUpperCase()}?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đồng ý', onPress: async () => {
        try {
          await updateUserRole(user.id, newRole);
          setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u));
        } catch (e) {
          Alert.alert('Lỗi', 'Không thể đổi quyền');
        }
      }}
    ]);
  };

  const handleResetPassword = async () => {
    if (resetModal.newPw.length < 4) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 4 ký tự'); return;
    }
    try {
      await resetUserPassword(resetModal.user.id, resetModal.newPw);
      Alert.alert('Thành công', 'Đã đặt lại mật khẩu');
      setResetModal({ visible: false, user: null, newPw: '' });
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể đặt lại mật khẩu');
    }
  };

  const handleDelete = (id, username) => {
    Alert.alert('Xóa tài khoản', `Bạn có chắc chắn xóa user ${username}? Hành động này không thể hoàn tác.`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: async () => {
        try {
          await deleteUser(id);
          setUsers(prev => prev.filter(u => u.id !== id));
        } catch (e) {
          Alert.alert('Lỗi', 'Không thể xóa user');
        }
      }}
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>👥 QUẢN LÝ TÀI KHOẢN</Text>
          <Text style={styles.subtitle}>Tổng số: {users.length} tài khoản</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={load}><Text>🔄</Text></TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statBox, { borderColor: '#198754' }]}>
          <Text style={styles.statBoxVal}>{users.filter(u=>u.role!=='admin').length}</Text>
          <Text style={styles.statBoxLabel}>Khách hàng</Text>
        </View>
        <View style={[styles.statBox, { borderColor: '#dc3545' }]}>
          <Text style={[styles.statBoxVal, { color: '#dc3545' }]}>{users.filter(u=>u.role==='admin').length}</Text>
          <Text style={styles.statBoxLabel}>Admin</Text>
        </View>
      </View>

      {loading ? <ActivityIndicator style={{ flex: 1 }} color="#0d6efd" /> : (
        <FlatList
          data={users}
          keyExtractor={u => String(u.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item: u }) => (
            <View style={styles.card}>
              <View style={styles.cardInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{u.username.substring(0,2).toUpperCase()}</Text>
                </View>
                <View>
                  <Text style={styles.username}>{u.username}</Text>
                  <View style={[styles.roleBadge, { backgroundColor: u.role === 'admin' ? '#f8d7da' : '#d1e7dd' }]}>
                    <Text style={[styles.roleText, { color: u.role === 'admin' ? '#dc3545' : '#198754' }]}>
                      {u.role.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleRoleToggle(u)}>
                  <Text style={styles.actionBtnText}>🔄 Quyền</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#e2e3e5'}]} onPress={() => setResetModal({ visible: true, user: u, newPw: '' })}>
                  <Text style={[styles.actionBtnText, {color: '#383d41'}]}>🔑 Đổi MK</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#ffeeba'}]} onPress={() => handleDelete(u.id, u.username)}>
                  <Text style={[styles.actionBtnText, {color: '#856404'}]}>🗑️ Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Reset PW Modal */}
      <Modal visible={resetModal.visible} transparent animationType="fade">
        <View style={styles.modalBg}>
          <KeyboardAvoidingView behavior="padding" style={styles.modalContent}>
            <Text style={styles.modalTitle}>Khôi phục mật khẩu</Text>
            <Text style={styles.modalSub}>Tài khoản: {resetModal.user?.username}</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Nhập mật khẩu mới..."
              value={resetModal.newPw}
              onChangeText={t => setResetModal({...resetModal, newPw: t})}
              secureTextEntry
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setResetModal({visible:false, user:null, newPw:''})}>
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleResetPassword}>
                <Text style={styles.saveBtnText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  title: { fontSize: 18, fontWeight: '900', color: '#2c2c2c' },
  subtitle: { fontSize: 13, color: '#888', marginTop: 4 },
  refreshBtn: { width: 40, height: 40, backgroundColor: '#fff', borderRadius: 8, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 16, gap: 12 },
  statBox: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, borderLeftWidth: 4, elevation: 1 },
  statBoxVal: { fontSize: 24, fontWeight: '900', color: '#198754' },
  statBoxLabel: { fontSize: 12, color: '#888', fontWeight: '700', marginTop: 4 },
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16, elevation: 2 },
  cardInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', paddingBottom: 16 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e9ecef', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  avatarText: { fontSize: 18, fontWeight: '900', color: '#6c757d' },
  username: { fontSize: 16, fontWeight: '800', color: '#333', marginBottom: 6 },
  roleBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roleText: { fontSize: 11, fontWeight: '800' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { flex: 1, backgroundColor: '#cfe2ff', paddingVertical: 8, alignItems: 'center', borderRadius: 8, marginHorizontal: 4 },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#084298' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', width: '100%', borderRadius: 16, padding: 24, elevation: 5 },
  modalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
  modalSub: { fontSize: 14, color: '#555', marginBottom: 20 },
  input: { backgroundColor: '#f8f9fa', borderWidth: 1, borderColor: '#ced4da', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, marginBottom: 20 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, backgroundColor: '#e9ecef', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  cancelBtnText: { fontWeight: '800', color: '#555' },
  saveBtn: { flex: 1, backgroundColor: '#0d6efd', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { fontWeight: '800', color: '#fff' },
});
