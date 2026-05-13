import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, StyleSheet, Switch, Image,
} from 'react-native';
import { getPopupConfig, updatePopupConfig } from '../../api/api';
import { fixImageUrl } from '../../utils/imageHelper';

const DEFAULT_CONFIG = {
  enabled: false,
  title: '',
  message: '',
  buttonText: '',
  buttonUrl: '/menu',
  bgColor: '#2d1f14',
  accent: '#d4943a',
  imageUrl: '',
  delaySeconds: 3,
  showOnce: true,
};

export default function PopupSettingsScreen() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getPopupConfig()
      .then(res => setConfig({ ...DEFAULT_CONFIG, ...res.data }))
      .catch(() => Alert.alert('Lỗi', 'Không thể tải cấu hình popup.'))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...config,
        delaySeconds: Math.max(0, parseInt(config.delaySeconds, 10) || 0),
      };
      const res = await updatePopupConfig(payload);
      setConfig({ ...DEFAULT_CONFIG, ...res.data });
      Alert.alert('Thành công', 'Đã lưu cấu hình popup.');
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể lưu cấu hình popup.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color="#6c5ce7" size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Cấu hình popup</Text>
        <Text style={styles.subtitle}>Popup khuyến mãi hiển thị cho khách hàng</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.toggleBox, config.enabled ? styles.toggleOn : styles.toggleOff]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.toggleTitle, { color: config.enabled ? '#155724' : '#721c24' }]}>
              {config.enabled ? 'Popup đang bật' : 'Popup đang tắt'}
            </Text>
            <Text style={styles.toggleHint}>Khách hàng sẽ thấy popup ở trang chủ mobile.</Text>
          </View>
          <Switch
            value={config.enabled}
            onValueChange={enabled => setConfig({ ...config, enabled })}
            trackColor={{ false: '#e5b8bd', true: '#a8d5b2' }}
            thumbColor={config.enabled ? '#27ae60' : '#c0392b'}
          />
        </View>

        <Text style={styles.label}>Tiêu đề</Text>
        <TextInput style={styles.input} value={config.title} onChangeText={title => setConfig({ ...config, title })} />

        <Text style={styles.label}>Nội dung</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          value={config.message}
          onChangeText={message => setConfig({ ...config, message })}
          multiline
          numberOfLines={4}
        />

        <View style={styles.twoCols}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Text nút</Text>
            <TextInput style={styles.input} value={config.buttonText} onChangeText={buttonText => setConfig({ ...config, buttonText })} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>URL nút</Text>
            <TextInput style={styles.input} value={config.buttonUrl} onChangeText={buttonUrl => setConfig({ ...config, buttonUrl })} />
          </View>
        </View>

        <Text style={styles.label}>Ảnh banner URL</Text>
        <TextInput style={styles.input} value={config.imageUrl} onChangeText={imageUrl => setConfig({ ...config, imageUrl })} placeholder="https://..." />

        <View style={styles.twoCols}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Màu nền</Text>
            <TextInput style={styles.input} value={config.bgColor} onChangeText={bgColor => setConfig({ ...config, bgColor })} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Màu nút</Text>
            <TextInput style={styles.input} value={config.accent} onChangeText={accent => setConfig({ ...config, accent })} />
          </View>
        </View>

        <View style={styles.twoCols}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Delay giây</Text>
            <TextInput style={styles.input} value={String(config.delaySeconds)} onChangeText={delaySeconds => setConfig({ ...config, delaySeconds })} keyboardType="numeric" />
          </View>
          <View style={styles.showOnceBox}>
            <Text style={styles.showOnceText}>Chỉ hiện 1 lần</Text>
            <Switch
              value={config.showOnce}
              onValueChange={showOnce => setConfig({ ...config, showOnce })}
              trackColor={{ false: '#e8ddd0', true: '#f2c98d' }}
              thumbColor={config.showOnce ? '#d38c44' : '#fff'}
            />
          </View>
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.disabled]} onPress={save} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Lưu cấu hình</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.previewTitle}>Xem trước</Text>
      <View style={[styles.previewCard, { backgroundColor: config.bgColor || '#2d1f14' }]}>
        {config.imageUrl ? (
          <Image source={{ uri: fixImageUrl(config.imageUrl) }} style={styles.previewImage} resizeMode="cover" />
        ) : (
          <Text style={styles.previewIcon}>☕</Text>
        )}
        <View style={styles.previewBody}>
          <Text style={styles.previewHeading}>{config.title || 'Tiêu đề popup'}</Text>
          <Text style={styles.previewMessage}>{config.message || 'Nội dung popup...'}</Text>
          {config.buttonText ? (
            <View style={[styles.previewButton, { backgroundColor: config.accent || '#d4943a' }]}>
              <Text style={styles.previewButtonText}>{config.buttonText}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5fa' },
  content: { padding: 16, paddingBottom: 40 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { marginBottom: 16 },
  title: { color: '#2d1f14', fontSize: 22, fontWeight: '900' },
  subtitle: { color: '#8a7968', marginTop: 4, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 18, marginBottom: 18, elevation: 2 },
  toggleBox: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 16 },
  toggleOn: { backgroundColor: '#d4edda' },
  toggleOff: { backgroundColor: '#f8d7da' },
  toggleTitle: { fontWeight: '900', marginBottom: 3 },
  toggleHint: { color: '#6d5a48', fontSize: 12 },
  label: { color: '#8a7968', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.8 },
  input: { backgroundColor: '#f8f6f3', borderWidth: 1, borderColor: '#ecddd0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, color: '#2d1f14', marginBottom: 12 },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  twoCols: { flexDirection: 'row', gap: 10 },
  showOnceBox: { flex: 1, backgroundColor: '#f8f6f3', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  showOnceText: { color: '#2d1f14', fontWeight: '800', fontSize: 12 },
  saveBtn: { backgroundColor: '#6c5ce7', borderRadius: 999, alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  saveText: { color: '#fff', fontWeight: '900' },
  disabled: { opacity: 0.65 },
  previewTitle: { color: '#2d1f14', fontSize: 16, fontWeight: '900', marginBottom: 10 },
  previewCard: { borderRadius: 20, overflow: 'hidden', elevation: 4, marginBottom: 20 },
  previewImage: { width: '100%', height: 150 },
  previewIcon: { color: '#fff', fontSize: 48, textAlign: 'center', marginTop: 26 },
  previewBody: { padding: 24, alignItems: 'center' },
  previewHeading: { color: '#fff', fontSize: 19, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
  previewMessage: { color: 'rgba(255,255,255,0.78)', lineHeight: 21, textAlign: 'center', marginBottom: 18 },
  previewButton: { borderRadius: 999, paddingHorizontal: 26, paddingVertical: 11 },
  previewButtonText: { color: '#fff', fontWeight: '900' },
});
