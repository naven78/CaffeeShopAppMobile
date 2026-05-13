import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, StyleSheet,
} from 'react-native';
import {
  createPromoCode, deletePromoCode, getPromoCodes, updatePromoCode,
} from '../../api/api';

const EMPTY_FORM = { code: '', type: 'percent', value: '', minOrder: '0', maxUses: '0', expiresAt: '' };
const fmt = value => Number(value || 0).toLocaleString('vi-VN');

export default function PromoManagementScreen() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () => {
    setLoading(true);
    getPromoCodes()
      .then(res => setPromos(res.data || []))
      .catch(() => Alert.alert('Lỗi', 'Không thể tải danh sách mã giảm giá.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (promo) => {
    setEditingId(promo.id);
    setForm({
      code: promo.code,
      type: promo.type,
      value: String(promo.value),
      minOrder: String(promo.minOrder),
      maxUses: String(promo.maxUses),
      expiresAt: promo.expiresAt ? new Date(promo.expiresAt).toISOString().slice(0, 16) : '',
    });
  };

  const save = async () => {
    if (!form.code.trim()) {
      Alert.alert('Lỗi', 'Mã giảm giá không được trống.');
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      type: form.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(0, parseInt(form.value, 10) || 0),
      minOrder: Math.max(0, parseInt(form.minOrder, 10) || 0),
      maxUses: Math.max(0, parseInt(form.maxUses, 10) || 0),
      expiresAt: form.expiresAt.trim() || null,
      isActive: true,
    };

    setSaving(true);
    try {
      if (editingId) await updatePromoCode(editingId, payload);
      else await createPromoCode(payload);
      Alert.alert('Thành công', editingId ? 'Đã cập nhật mã giảm giá.' : 'Đã tạo mã giảm giá.');
      resetForm();
      load();
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể lưu mã giảm giá.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (promo) => {
    Alert.alert('Xóa mã giảm giá', `Xóa mã ${promo.code}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePromoCode(promo.id);
            setPromos(prev => prev.filter(item => item.id !== promo.id));
          } catch (err) {
            Alert.alert('Lỗi', err.response?.data?.message || 'Không thể xóa mã giảm giá.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Quản lý khuyến mãi</Text>
        <Text style={styles.subtitle}>{promos.length} mã trong hệ thống</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{editingId ? 'Sửa mã giảm giá' : 'Thêm mã giảm giá'}</Text>
        <Text style={styles.label}>Mã code</Text>
        <TextInput
          style={styles.input}
          value={form.code}
          onChangeText={value => setForm({ ...form, code: value.toUpperCase() })}
          placeholder="VD: GIAM20"
          autoCapitalize="characters"
        />

        <Text style={styles.label}>Loại giảm giá</Text>
        <View style={styles.segment}>
          {[
            { value: 'percent', label: 'Theo %' },
            { value: 'fixed', label: 'Cố định' },
          ].map(item => (
            <TouchableOpacity
              key={item.value}
              style={[styles.segmentBtn, form.type === item.value && styles.segmentBtnActive]}
              onPress={() => setForm({ ...form, type: item.value })}
            >
              <Text style={[styles.segmentText, form.type === item.value && styles.segmentTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Giá trị giảm</Text>
        <TextInput style={styles.input} value={form.value} onChangeText={value => setForm({ ...form, value })} keyboardType="numeric" />

        <View style={styles.twoCols}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Đơn tối thiểu</Text>
            <TextInput style={styles.input} value={form.minOrder} onChangeText={value => setForm({ ...form, minOrder: value })} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Giới hạn dùng</Text>
            <TextInput style={styles.input} value={form.maxUses} onChangeText={value => setForm({ ...form, maxUses: value })} keyboardType="numeric" />
          </View>
        </View>

        <Text style={styles.label}>Hết hạn (YYYY-MM-DDTHH:mm)</Text>
        <TextInput style={styles.input} value={form.expiresAt} onChangeText={value => setForm({ ...form, expiresAt: value })} placeholder="2026-12-31T23:59" />

        <TouchableOpacity style={[styles.saveBtn, saving && styles.disabled]} onPress={save} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Lưu mã giảm giá</Text>}
        </TouchableOpacity>
        {editingId ? (
          <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
            <Text style={styles.cancelText}>Hủy chỉnh sửa</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.listTitle}>Danh sách mã</Text>
      {loading ? <ActivityIndicator color="#6c5ce7" style={{ marginTop: 24 }} /> : promos.map(promo => (
        <View key={promo.id} style={styles.promoCard}>
          <View style={{ flex: 1 }}>
            <View style={styles.codeRow}>
              <Text style={styles.code}>{promo.code}</Text>
              <Text style={[styles.typeBadge, promo.type === 'fixed' && styles.fixedBadge]}>
                {promo.type === 'percent' ? `${promo.value}%` : `${fmt(promo.value)} đ`}
              </Text>
            </View>
            <Text style={styles.promoMeta}>Đơn tối thiểu: {fmt(promo.minOrder)} đ</Text>
            <Text style={styles.promoMeta}>Đã dùng: {promo.usedCount}/{promo.maxUses || '∞'}</Text>
            <Text style={styles.promoMeta}>
              Hết hạn: {promo.expiresAt ? new Date(promo.expiresAt).toLocaleDateString('vi-VN') : 'Vô hạn'}
            </Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.editBtn} onPress={() => startEdit(promo)}>
              <Text style={styles.editText}>Sửa</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => remove(promo)}>
              <Text style={styles.deleteText}>Xóa</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5fa' },
  content: { padding: 16, paddingBottom: 40 },
  header: { marginBottom: 16 },
  title: { color: '#2d1f14', fontSize: 22, fontWeight: '900' },
  subtitle: { color: '#8a7968', marginTop: 4, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 18, marginBottom: 18, elevation: 2 },
  cardTitle: { color: '#2d1f14', fontSize: 17, fontWeight: '900', marginBottom: 14 },
  label: { color: '#8a7968', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.8 },
  input: { backgroundColor: '#f8f6f3', borderWidth: 1, borderColor: '#ecddd0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, color: '#2d1f14', marginBottom: 12 },
  segment: { flexDirection: 'row', backgroundColor: '#f8f6f3', borderRadius: 12, padding: 4, marginBottom: 12 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  segmentBtnActive: { backgroundColor: '#6c5ce7' },
  segmentText: { color: '#8a7968', fontWeight: '800' },
  segmentTextActive: { color: '#fff' },
  twoCols: { flexDirection: 'row', gap: 10 },
  saveBtn: { backgroundColor: '#6c5ce7', borderRadius: 999, alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  saveText: { color: '#fff', fontWeight: '900' },
  cancelBtn: { borderWidth: 1, borderColor: '#ddd', borderRadius: 999, alignItems: 'center', paddingVertical: 12, marginTop: 8 },
  cancelText: { color: '#8a7968', fontWeight: '800' },
  disabled: { opacity: 0.65 },
  listTitle: { color: '#2d1f14', fontSize: 16, fontWeight: '900', marginBottom: 10 },
  promoCard: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2 },
  codeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 },
  code: { color: '#d38c44', backgroundColor: '#fef9e7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, fontWeight: '900' },
  typeBadge: { color: '#155724', backgroundColor: '#d4edda', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, fontSize: 12, fontWeight: '900' },
  fixedBadge: { color: '#084298', backgroundColor: '#cfe2ff' },
  promoMeta: { color: '#8a7968', fontSize: 12, marginBottom: 3 },
  actions: { justifyContent: 'center', gap: 8 },
  editBtn: { backgroundColor: '#e8f4ff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  editText: { color: '#0984e3', fontWeight: '900' },
  deleteBtn: { backgroundColor: '#fdecea', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  deleteText: { color: '#c0392b', fontWeight: '900' },
});
