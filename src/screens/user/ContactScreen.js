import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { submitContactMessage } from '../../api/api';

const BRANCHES = {
  1: {
    label: 'Cơ sở 1',
    address: '235 Hoàng Quốc Việt, Bắc Từ Liêm, Hà Nội',
    lat: 21.038,
    lng: 105.77643,
    mapsUrl: 'https://maps.google.com/?q=21.038,105.77643',
  },
  2: {
    label: 'Cơ sở 2',
    address: 'Km 35, Quốc lộ 2, Tân Minh, Sóc Sơn, Hà Nội',
    lat: 21.21,
    lng: 105.83,
    mapsUrl: 'https://maps.google.com/?q=21.21,105.83',
  },
};

const INFO_CARDS = [
  { icon: '📞', label: 'Điện thoại', value: '1800 1570', link: 'tel:18001570' },
  { icon: '✉️', label: 'Email', value: 'brewhub@gmail.com', link: 'mailto:brewhub@gmail.com' },
  { icon: '🌐', label: 'Website', value: 'brewhub.vn', link: 'https://brewhub.vn' },
  { icon: '🕐', label: 'Giờ mở cửa', value: 'T2-T6: 07:00-22:00\nT7-CN: 08:00-23:00', link: null },
];

export default function ContactScreen() {
  const [activeBranch, setActiveBranch] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const branch = BRANCHES[activeBranch];

  // OpenStreetMap embed – không cần API key
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${branch.lng - 0.005},${branch.lat - 0.003},${branch.lng + 0.005},${branch.lat + 0.003}&layer=mapnik&marker=${branch.lat},${branch.lng}`;

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert('Lỗi', 'Vui lòng điền tên và email.'); return;
    }
    try {
      await submitContactMessage({ ...form, subject: 'Liên hệ từ mobile' });
      Alert.alert('✅ Cảm ơn bạn!', 'Chúng tôi sẽ phản hồi trong thời gian sớm nhất.');
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể gửi liên hệ.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Title */}
      <View style={styles.pageTitle}>
        <Text style={styles.titleText}>LIÊN HỆ BREW HUB</Text>
        <Text style={styles.titleSub}>Chúng tôi luôn sẵn lòng phục vụ bạn</Text>
      </View>

      {/* Info Cards */}
      <View style={styles.infoGrid}>
        {INFO_CARDS.map((card, i) => (
          <TouchableOpacity
            key={i}
            style={styles.infoCard}
            onPress={() => card.link && Linking.openURL(card.link)}
            disabled={!card.link}
          >
            <View style={styles.infoIcon}><Text style={styles.infoIconText}>{card.icon}</Text></View>
            <Text style={styles.infoLabel}>{card.label}</Text>
            <Text style={styles.infoValue}>{card.value}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Branch Map */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📍 Địa chỉ chi nhánh</Text>

        {/* Branch Switcher */}
        <View style={styles.branchRow}>
          {[1, 2].map(n => (
            <TouchableOpacity
              key={n}
              style={[styles.branchBtn, activeBranch === n && styles.branchBtnActive]}
              onPress={() => setActiveBranch(n)}
            >
              <Text style={[styles.branchBtnText, activeBranch === n && styles.branchBtnTextActive]}>
                Cơ sở {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.branchAddress}>📍 {branch.address}</Text>

        {/* OpenStreetMap embed */}
        <View style={styles.mapContainer}>
          <WebView
            source={{ uri: osmEmbedUrl }}
            style={styles.map}
            javaScriptEnabled
            scrollEnabled={false}
            startInLoadingState
          />
        </View>

        {/* Open in Maps button */}
        <TouchableOpacity
          style={styles.openMapBtn}
          onPress={() => Linking.openURL(branch.mapsUrl)}
        >
          <Text style={styles.openMapBtnText}>🗺️ Mở trong Google Maps</Text>
        </TouchableOpacity>
      </View>

      {/* Contact Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💬 Gửi tin nhắn cho chúng tôi</Text>
        <Text style={styles.cardDesc}>
          Để lại thông tin bên dưới để được hỗ trợ nhanh chóng và miễn phí.
        </Text>
        {[
          { key: 'name', ph: 'Họ và tên *', keyboard: 'default' },
          { key: 'email', ph: 'Email *', keyboard: 'email-address' },
          { key: 'phone', ph: 'Số điện thoại', keyboard: 'phone-pad' },
        ].map(f => (
          <TextInput key={f.key} style={styles.input} placeholder={f.ph} placeholderTextColor="#bbb"
            value={form[f.key]} onChangeText={v => setForm({ ...form, [f.key]: v })} keyboardType={f.keyboard} />
        ))}
        <TextInput style={[styles.input, styles.textarea]} placeholder="Nội dung..." placeholderTextColor="#bbb"
          value={form.message} onChangeText={v => setForm({ ...form, message: v })} multiline numberOfLines={4} />
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitBtnText}>GỬI LIÊN HỆ  ›</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f7f4' },
  content: { paddingBottom: 40 },
  pageTitle: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24, backgroundColor: '#fff' },
  titleText: { fontSize: 24, fontWeight: '900', color: '#c0392b', letterSpacing: 2 },
  titleSub: { color: '#888', marginTop: 6, fontSize: 14 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 12 },
  infoCard: { width: '46%', backgroundColor: '#fff', borderRadius: 18, padding: 16, alignItems: 'center', elevation: 2 },
  infoIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff5e0', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  infoIconText: { fontSize: 24 },
  infoLabel: { fontSize: 12, fontWeight: '800', color: '#c0392b', marginBottom: 4 },
  infoValue: { fontSize: 12, color: '#555', textAlign: 'center', lineHeight: 18 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, margin: 16, marginTop: 0, elevation: 3 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#4a3b32', marginBottom: 14 },
  cardDesc: { color: '#888', fontSize: 13, lineHeight: 20, marginBottom: 16 },
  branchRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  branchBtn: { flex: 1, borderRadius: 50, paddingVertical: 12, alignItems: 'center', borderWidth: 2, borderColor: '#c0392b' },
  branchBtnActive: { backgroundColor: '#c0392b' },
  branchBtnText: { color: '#c0392b', fontWeight: '800', fontSize: 14 },
  branchBtnTextActive: { color: '#fff' },
  branchAddress: { color: '#666', fontSize: 13, marginBottom: 14, lineHeight: 20 },
  mapContainer: { height: 220, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: '#f0e8e0', marginBottom: 12 },
  map: { flex: 1 },
  openMapBtn: {
    backgroundColor: '#4a3b32', borderRadius: 14, paddingVertical: 13,
    alignItems: 'center', elevation: 2,
  },
  openMapBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  input: { backgroundColor: '#f7f4f1', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 14, color: '#333', borderWidth: 1.5, borderColor: '#ecddd0', marginBottom: 12 },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  submitBtn: { backgroundColor: '#c0392b', borderRadius: 50, paddingVertical: 15, alignItems: 'center', marginTop: 4, elevation: 4 },
  submitBtnText: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 1 },
});
