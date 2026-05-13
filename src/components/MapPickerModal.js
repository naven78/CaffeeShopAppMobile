import React, { useMemo, useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, StyleSheet,
  TextInput, ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

const HANOI = { lat: 21.0285, lng: 105.8542 };

export default function MapPickerModal({ visible, initialAddress = '', onClose, onConfirm }) {
  const [address, setAddress] = useState(initialAddress);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const html = useMemo(() => `
<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; }
    .hint { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 999;
      background: rgba(45,31,20,.86); color: white; border-radius: 999px; padding: 9px 14px; font-size: 13px;
      box-shadow: 0 8px 24px rgba(0,0,0,.25); white-space: nowrap; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="hint">Chạm bản đồ để chọn vị trí</div>
  <script>
    const map = L.map('map').setView([${HANOI.lat}, ${HANOI.lng}], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    let marker;
    async function reverse(lat, lng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'loading', loading: true }));
      try {
        const res = await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lng + '&zoom=18&addressdetails=1&accept-language=vi');
        const data = await res.json();
        const address = data && data.display_name ? data.display_name : lat.toFixed(6) + ', ' + lng.toFixed(6);
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'address', address, lat, lng }));
      } catch (e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'address', address: lat.toFixed(6) + ', ' + lng.toFixed(6), lat, lng }));
      }
    }
    function setPoint(lat, lng) {
      if (!marker) marker = L.marker([lat, lng]).addTo(map);
      marker.setLatLng([lat, lng]);
      map.flyTo([lat, lng], 17);
      reverse(lat, lng);
    }
    map.on('click', e => setPoint(e.latlng.lat, e.latlng.lng));
    document.addEventListener('message', e => handleMessage(e.data));
    window.addEventListener('message', e => handleMessage(e.data));
    async function handleMessage(raw) {
      try {
        const msg = JSON.parse(raw);
        if (msg.type === 'search' && msg.query) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'loading', loading: true }));
          const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&accept-language=vi&q=' + encodeURIComponent(msg.query));
          const data = await res.json();
          if (data && data.length) setPoint(parseFloat(data[0].lat), parseFloat(data[0].lon));
          else window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: 'Không tìm thấy địa chỉ.' }));
        }
        if (msg.type === 'locate') {
          navigator.geolocation.getCurrentPosition(
            pos => setPoint(pos.coords.latitude, pos.coords.longitude),
            () => window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: 'Không lấy được vị trí hiện tại.' })),
            { enableHighAccuracy: true, timeout: 10000 }
          );
        }
      } catch {}
    }
  </script>
</body>
</html>`, []);

  const sendToMap = (payload) => {
    const script = `window.dispatchEvent(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify(payload))} })); true;`;
    webRef.current?.injectJavaScript(script);
  };

  const webRef = React.useRef(null);

  const handleMessage = event => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'loading') setLoading(msg.loading);
      if (msg.type === 'address') {
        setLoading(false);
        setAddress(msg.address);
      }
      if (msg.type === 'error') {
        setLoading(false);
        setAddress(msg.message);
      }
    } catch {}
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Chọn địa chỉ giao hàng</Text>
            <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color="#4a3b32" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm địa chỉ, ví dụ: Hoàng Quốc Việt"
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              onSubmitEditing={() => search.trim() && sendToMap({ type: 'search', query: search.trim() })}
            />
            <TouchableOpacity style={styles.searchBtn} onPress={() => search.trim() && sendToMap({ type: 'search', query: search.trim() })}>
              <Ionicons name="search" size={19} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.locateBtn} onPress={() => sendToMap({ type: 'locate' })}>
              <Ionicons name="navigate" size={19} color="#0d6efd" />
            </TouchableOpacity>
          </View>

          <View style={styles.mapBox}>
            <WebView
              ref={webRef}
              originWhitelist={['*']}
              source={{ html }}
              onMessage={handleMessage}
              javaScriptEnabled
              domStorageEnabled
              geolocationEnabled
              startInLoadingState
            />
          </View>

          <View style={styles.addressBox}>
            <Text style={styles.addressLabel}>Địa chỉ đã chọn</Text>
            {loading ? <ActivityIndicator color="#d38c44" /> : <Text style={styles.addressText}>{address || 'Chưa chọn địa chỉ.'}</Text>}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, !address && styles.disabled]}
              disabled={!address}
              onPress={() => onConfirm(address)}
            >
              <Text style={styles.confirmText}>Dùng địa chỉ này</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { height: '92%', backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, backgroundColor: '#fff7ec', borderBottomWidth: 1, borderBottomColor: '#f0e8e0' },
  title: { color: '#2d1f14', fontSize: 17, fontWeight: '900' },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f1e6dc', alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#fff' },
  searchInput: { flex: 1, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: '#ecddd0', backgroundColor: '#f8f6f3', paddingHorizontal: 12, color: '#2d1f14' },
  searchBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#d38c44', alignItems: 'center', justifyContent: 'center' },
  locateBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: '#b8dcff', backgroundColor: '#eef7ff', alignItems: 'center', justifyContent: 'center' },
  mapBox: { flex: 1, backgroundColor: '#eee' },
  addressBox: { padding: 14, borderTopWidth: 1, borderTopColor: '#f0e8e0', backgroundColor: '#fdfbf9', minHeight: 84 },
  addressLabel: { color: '#27ae60', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 5 },
  addressText: { color: '#2d1f14', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  footer: { flexDirection: 'row', gap: 10, padding: 14, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f0e8e0' },
  cancelBtn: { flex: 1, borderRadius: 999, borderWidth: 1.5, borderColor: '#ddd', paddingVertical: 13, alignItems: 'center' },
  cancelText: { color: '#6d5a48', fontWeight: '900' },
  confirmBtn: { flex: 1.4, borderRadius: 999, backgroundColor: '#27ae60', paddingVertical: 13, alignItems: 'center' },
  confirmText: { color: '#fff', fontWeight: '900' },
  disabled: { opacity: 0.45 },
});
