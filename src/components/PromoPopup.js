import React, { useEffect, useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, StyleSheet, Image,
} from 'react-native';
import { getPopupConfig } from '../api/api';
import { fixImageUrl } from '../utils/imageHelper';

let popupSeenThisSession = false;

export default function PromoPopup({ role, onAction }) {
  const [config, setConfig] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timeoutId;
    let mounted = true;

    const load = async () => {
      if (role === 'admin') return;
      if (popupSeenThisSession) return;

      try {
        const res = await getPopupConfig();
        const cfg = res.data;
        if (!cfg?.enabled || !mounted) return;
        setConfig(cfg);
        timeoutId = setTimeout(() => {
          if (mounted) setVisible(true);
        }, Math.max(0, cfg.delaySeconds || 0) * 1000);
      } catch {
        // Popup is optional; failing silently keeps the home screen usable.
      }
    };

    load();
    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [role]);

  const close = async () => {
    setVisible(false);
    if (config?.showOnce) {
      popupSeenThisSession = true;
    }
  };

  const handleAction = async () => {
    await close();
    onAction?.(config?.buttonUrl);
  };

  if (!visible || !config) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: config.bgColor || '#2d1f14' }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={close}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>

          {config.imageUrl ? (
            <Image source={{ uri: fixImageUrl(config.imageUrl) }} style={styles.banner} resizeMode="cover" />
          ) : (
            <Text style={styles.icon}>☕</Text>
          )}

          <View style={styles.body}>
            <Text style={styles.title}>{config.title}</Text>
            <Text style={styles.message}>{config.message}</Text>
            {config.buttonText ? (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: config.accent || '#d4943a' }]}
                onPress={handleAction}
              >
                <Text style={styles.actionText}>{config.buttonText}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 420, borderRadius: 22, overflow: 'hidden', elevation: 16, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } },
  closeBtn: { position: 'absolute', top: 10, right: 10, zIndex: 5, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#fff', fontSize: 24, lineHeight: 28, fontWeight: '700' },
  banner: { width: '100%', height: 180 },
  icon: { color: '#fff', fontSize: 48, textAlign: 'center', marginTop: 30 },
  body: { padding: 28, alignItems: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', textAlign: 'center', marginBottom: 12 },
  message: { color: 'rgba(255,255,255,0.82)', fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 22 },
  actionBtn: { borderRadius: 999, paddingHorizontal: 28, paddingVertical: 13, minWidth: 150, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '900', fontSize: 14 },
});
