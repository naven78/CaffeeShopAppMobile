import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  ScrollView, Image, TextInput,
} from 'react-native';
import { fixImageUrl } from '../utils/imageHelper';

const TOPPING_OPTIONS = [
  { name: 'Trân châu', price: 5000 },
  { name: 'Pudding', price: 7000 },
  { name: 'Thạch', price: 3000 },
  { name: 'Kem', price: 10000 },
];

const ICE_OPTIONS = ['Bình thường', 'Ít đá', 'Không đá'];
const SUGAR_OPTIONS = ['100%', '70%', '50%', '30%'];

export default function CustomizeModal({ product, onClose, onAdd }) {
  const [quantity, setQuantity] = useState(1);
  const [ice, setIce] = useState('Bình thường');
  const [sugar, setSugar] = useState('50%');
  const [toppings, setToppings] = useState([]);
  const [note, setNote] = useState('');

  const toggleTopping = (name) => {
    setToppings(prev => prev.includes(name) ? prev.filter(t => t !== name) : [...prev, name]);
  };

  const calculateTotal = () => {
    let price = product.price;
    TOPPING_OPTIONS.forEach(t => { if (toppings.includes(t.name)) price += t.price; });
    return price * quantity;
  };

  const handleAdd = () => {
    onAdd({
      ...product,
      quantity, ice, sugar,
      toppings: toppings.join(', '),
      note,
      price: calculateTotal() / quantity,
    });
    onClose();
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>{product.name}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Product Preview */}
            <View style={styles.preview}>
              {product.imageUrl
                ? <Image source={{ uri: fixImageUrl(product.imageUrl) }} style={styles.previewImg} />
                : <View style={[styles.previewImg, styles.previewNoImg]}><Text style={{ fontSize: 40 }}>☕</Text></View>
              }
              <View style={{ flex: 1 }}>
                <Text style={styles.previewPrice}>{product.price.toLocaleString('vi-VN')} đ</Text>
                <Text style={styles.previewDesc} numberOfLines={2}>
                  {product.description || 'Thưởng thức hương vị nguyên bản tuyệt hảo.'}
                </Text>
              </View>
            </View>

            {/* Quantity */}
            <Text style={styles.sectionTitle}>Số lượng</Text>
            <View style={styles.qtyRow}>
              <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity(q => Math.max(1, q - 1))}>
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.qtyNum}>{quantity}</Text>
              <TouchableOpacity style={styles.qtyBtn} onPress={() => setQuantity(q => q + 1)}>
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Ice */}
            <Text style={styles.sectionTitle}>Lượng đá</Text>
            <View style={styles.pillRow}>
              {ICE_OPTIONS.map(opt => (
                <TouchableOpacity key={opt} style={[styles.pill, ice === opt && styles.pillActive]} onPress={() => setIce(opt)}>
                  <Text style={[styles.pillText, ice === opt && styles.pillTextActive]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Sugar */}
            <Text style={styles.sectionTitle}>Độ ngọt</Text>
            <View style={styles.pillRow}>
              {SUGAR_OPTIONS.map(opt => (
                <TouchableOpacity key={opt} style={[styles.pill, sugar === opt && styles.pillActive]} onPress={() => setSugar(opt)}>
                  <Text style={[styles.pillText, sugar === opt && styles.pillTextActive]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Toppings */}
            <Text style={styles.sectionTitle}>Topping thêm</Text>
            {TOPPING_OPTIONS.map(t => (
              <TouchableOpacity key={t.name} style={[styles.toppingItem, toppings.includes(t.name) && styles.toppingItemActive]} onPress={() => toggleTopping(t.name)}>
                <View style={[styles.checkbox, toppings.includes(t.name) && styles.checkboxActive]}>
                  {toppings.includes(t.name) && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text>}
                </View>
                <Text style={styles.toppingName}>{t.name}</Text>
                <Text style={styles.toppingPrice}>+{t.price.toLocaleString('vi-VN')} đ</Text>
              </TouchableOpacity>
            ))}

            {/* Note */}
            <Text style={styles.sectionTitle}>Ghi chú (tuỳ chọn)</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Ví dụ: ít đá, không đường..."
              placeholderTextColor="#bbb"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />

            <View style={{ height: 100 }} />
          </ScrollView>

          {/* Footer CTA */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
              <Text style={styles.addBtnText}>Thêm vào giỏ  —  {calculateTotal().toLocaleString('vi-VN')} đ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const DARK = '#4a3b32';
const COFFEE = '#d38c44';

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '92%' },
  handle: { width: 40, height: 4, backgroundColor: '#ddd', borderRadius: 4, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0e8e0' },
  title: { fontSize: 18, fontWeight: '800', color: DARK, flex: 1, marginRight: 12 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0e8e0', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 14, color: '#888', fontWeight: '700' },
  body: { paddingHorizontal: 24 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#faf7f4', borderRadius: 16, padding: 16, marginVertical: 16 },
  previewImg: { width: 80, height: 80, borderRadius: 12, marginRight: 12 },
  previewNoImg: { backgroundColor: '#f0e8e0', alignItems: 'center', justifyContent: 'center' },
  previewPrice: { fontSize: 20, fontWeight: '900', color: COFFEE, marginBottom: 4 },
  previewDesc: { fontSize: 13, color: '#888', lineHeight: 18 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: DARK, marginTop: 20, marginBottom: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  qtyBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f0e8e0', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 22, fontWeight: '700', color: DARK },
  qtyNum: { fontSize: 24, fontWeight: '900', color: DARK, minWidth: 40, textAlign: 'center' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pill: { borderRadius: 50, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 1.5, borderColor: '#e0d0c0', backgroundColor: '#faf7f4' },
  pillActive: { backgroundColor: DARK, borderColor: DARK },
  pillText: { fontSize: 13, fontWeight: '700', color: '#888' },
  pillTextActive: { color: '#fff' },
  toppingItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, marginBottom: 8, backgroundColor: '#faf7f4', borderWidth: 1.5, borderColor: '#f0e8e0' },
  toppingItemActive: { borderColor: DARK, backgroundColor: '#f5eee5' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#ccc', marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: DARK, borderColor: DARK },
  toppingName: { flex: 1, fontSize: 14, fontWeight: '700', color: DARK },
  toppingPrice: { fontSize: 13, color: '#888', fontWeight: '600' },
  noteInput: { backgroundColor: '#faf7f4', borderRadius: 14, padding: 14, fontSize: 14, color: '#333', borderWidth: 1.5, borderColor: '#e8ddd0', minHeight: 80, textAlignVertical: 'top' },
  footer: { paddingHorizontal: 24, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#f0e8e0', backgroundColor: '#fff' },
  addBtn: { backgroundColor: DARK, borderRadius: 50, paddingVertical: 16, alignItems: 'center', elevation: 6, shadowColor: DARK, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
