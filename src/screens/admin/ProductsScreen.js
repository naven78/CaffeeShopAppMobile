import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, TextInput, Alert, Modal, ScrollView, Image, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getProducts, createProduct, updateProduct, deleteProduct, uploadImage } from '../../api/api';
import { fixImageUrl } from '../../utils/imageHelper';
import { validateProductForm } from '../../utils/validators';
import styles from '../../styles/admin/products.styles';

export default function ProductsScreen() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  const [formData, setFormData] = useState({ id: null, name: '', description: '', price: '0', imageUrl: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getProducts()
      .then(r => setProducts(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load() }, []);

  const openModal = (product = null) => {
    if (product) {
      setFormData({ ...product, price: String(product.price) });
    } else {
      setFormData({ id: null, name: '', description: '', price: '0', imageUrl: '' });
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    const err = validateProductForm(formData);
    if (err) { Alert.alert('Lỗi', err); return; }
    const data = { ...formData, price: Number(formData.price) };
    setSaving(true);
    try {
      if (formData.id) {
        await updateProduct(formData.id, data);
        Alert.alert('Thành công', 'Đã cập nhật sản phẩm');
      } else {
        await createProduct({ ...data, id: 0 });
        Alert.alert('Thành công', 'Đã thêm sản phẩm mới');
      }
      setModalVisible(false);
      load();
    } catch (e) {
      Alert.alert('Lỗi', 'Có lỗi xảy ra khi lưu sản phẩm');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Xác nhận', 'Bạn có chắc chắn muốn xóa sản phẩm này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive', onPress: async () => {
          try {
            await deleteProduct(id);
            Alert.alert('Thành công', 'Đã xóa sản phẩm');
            setProducts(prev => prev.filter(p => p.id !== id));
          } catch (e) {
            Alert.alert('Lỗi', 'Không thể xóa sản phẩm. Có thể sản phẩm đang nằm trong đơn hàng.');
          }
        }
      }
    ]);
  };

  const pickImage = async () => {
    // Web app backend uses local static files for uploads, so in mobile we might need to handle multipart/form-data
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const fileType = uri.substring(uri.lastIndexOf('.') + 1);
      const file = {
        uri: uri,
        name: `photo.${fileType}`,
        type: `image/${fileType}`,
      };

      setSaving(true);
      try {
        const res = await uploadImage(file);
        setFormData({ ...formData, imageUrl: res.data.imageUrl });
        Alert.alert('Thành công', 'Đã tải ảnh lên');
      } catch (e) {
        // Fallback for demo if backend upload fails
        console.error("Upload error", e);
        Alert.alert('Lỗi', 'Không thể tải ảnh lên server, sử dụng ảnh local tạm thời');
        setFormData({ ...formData, imageUrl: uri });
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>☕ QUẢN LÝ SẢN PHẨM</Text>
          <Text style={styles.subtitle}>{products.length} sản phẩm</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => openModal()}>
          <Text style={styles.addBtnText}>+ Thêm Mới</Text>
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator style={{ flex: 1 }} color="#0d6efd" /> : (
        <FlatList
          data={products}
          keyExtractor={p => String(p.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item: p }) => (
            <View style={styles.card}>
              {fixImageUrl(p.imageUrl) ? (
                <Image source={{ uri: fixImageUrl(p.imageUrl) }} style={styles.cardImg} />
              ) : (
                <View style={[styles.cardImg, styles.cardNoImg]}><Text style={{ fontSize: 24 }}>☕</Text></View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.cardPrice}>{p.price.toLocaleString('vi-VN')} đ</Text>
                <Text style={styles.cardDesc} numberOfLines={2}>{p.description}</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => openModal(p)}><Text>✏️</Text></TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(p.id)}><Text>🗑️</Text></TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Form Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{formData.id ? 'Sửa Sản Phẩm' : 'Thêm Sản Phẩm'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <TouchableOpacity style={styles.imgUploadArea} onPress={pickImage}>
                {formData.imageUrl ? (
                  <Image source={{ uri: formData.imageUrl }} style={styles.imgPreview} />
                ) : (
                  <View style={styles.imgPlaceholder}>
                    <Text style={styles.imgPlaceholderIcon}>📸</Text>
                    <Text style={styles.imgPlaceholderText}>Chọn ảnh</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>Tên sản phẩm</Text>
              <TextInput style={styles.input} value={formData.name} onChangeText={t => setFormData({ ...formData, name: t })} />

              <Text style={styles.label}>Giá bán (VNĐ)</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={formData.price} onChangeText={t => setFormData({ ...formData, price: t })} />

              <Text style={styles.label}>Mô tả</Text>
              <TextInput style={[styles.input, styles.textarea]} multiline numberOfLines={3} value={formData.description} onChangeText={t => setFormData({ ...formData, description: t })} />

              <Text style={styles.label}>URL Ảnh (Tùy chọn nếu không upload được)</Text>
              <TextInput style={styles.input} value={formData.imageUrl} onChangeText={t => setFormData({ ...formData, imageUrl: t })} placeholder="https://..." />

              <TouchableOpacity style={[styles.saveBtn, saving && styles.saveBtnDisabled]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>LƯU SẢN PHẨM</Text>}
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}


