import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, StyleSheet, Switch, Image,
} from 'react-native';
import { createNews, deleteNews, getNews, updateNews } from '../../api/api';
import { fixImageUrl } from '../../utils/imageHelper';

const EMPTY = { title: '', excerpt: '', content: '', category: 'Tin tức', imageUrl: '', author: 'Admin', isPublished: true };

export default function NewsManagementScreen() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    getNews(true).then(res => setPosts(res.data || [])).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const edit = post => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      excerpt: post.excerpt,
      content: post.content || '',
      category: post.category || 'Tin tức',
      imageUrl: post.imageUrl || '',
      author: post.author || 'Admin',
      isPublished: post.isPublished,
    });
  };

  const save = async () => {
    if (!form.title.trim() || !form.excerpt.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tiêu đề và tóm tắt.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) await updateNews(editingId, form);
      else await createNews(form);
      reset();
      load();
      Alert.alert('Thành công', 'Đã lưu bài viết.');
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể lưu bài viết.');
    } finally {
      setSaving(false);
    }
  };

  const remove = post => {
    Alert.alert('Xóa bài viết', `Xóa "${post.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await deleteNews(post.id);
          setPosts(prev => prev.filter(item => item.id !== post.id));
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Quản lý tin tức</Text>
        <Text style={styles.subtitle}>{posts.length} bài viết</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{editingId ? 'Sửa bài viết' : 'Thêm bài viết'}</Text>
        {[
          ['title', 'Tiêu đề'],
          ['category', 'Chuyên mục'],
          ['imageUrl', 'Ảnh URL'],
          ['author', 'Tác giả'],
        ].map(([key, label]) => (
          <View key={key}>
            <Text style={styles.label}>{label}</Text>
            <TextInput style={styles.input} value={form[key]} onChangeText={value => setForm({ ...form, [key]: value })} />
          </View>
        ))}

        <Text style={styles.label}>Tóm tắt</Text>
        <TextInput style={[styles.input, styles.textarea]} value={form.excerpt} onChangeText={excerpt => setForm({ ...form, excerpt })} multiline numberOfLines={3} />
        <Text style={styles.label}>Nội dung</Text>
        <TextInput style={[styles.input, styles.textareaLarge]} value={form.content} onChangeText={content => setForm({ ...form, content })} multiline numberOfLines={5} />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Hiển thị bài viết</Text>
          <Switch value={form.isPublished} onValueChange={isPublished => setForm({ ...form, isPublished })} />
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.disabled]} onPress={save} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Lưu bài viết</Text>}
        </TouchableOpacity>
        {editingId ? <TouchableOpacity style={styles.cancelBtn} onPress={reset}><Text style={styles.cancelText}>Hủy</Text></TouchableOpacity> : null}
      </View>

      <Text style={styles.listTitle}>Danh sách bài viết</Text>
      {loading ? <ActivityIndicator color="#6c5ce7" /> : posts.map(post => (
        <View key={post.id} style={styles.postCard}>
          {post.imageUrl ? <Image source={{ uri: fixImageUrl(post.imageUrl) }} style={styles.thumb} /> : <View style={[styles.thumb, styles.placeholder]}><Text style={{ color: '#fff' }}>📰</Text></View>}
          <View style={{ flex: 1 }}>
            <View style={styles.postTop}>
              <Text style={styles.postTitle} numberOfLines={2}>{post.title}</Text>
              {!post.isPublished && <Text style={styles.draftBadge}>Ẩn</Text>}
            </View>
            <Text style={styles.postMeta}>{post.category} · {new Date(post.publishedAt).toLocaleDateString('vi-VN')}</Text>
            <Text style={styles.postExcerpt} numberOfLines={2}>{post.excerpt}</Text>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.editBtn} onPress={() => edit(post)}><Text style={styles.editText}>Sửa</Text></TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => remove(post)}><Text style={styles.deleteText}>Xóa</Text></TouchableOpacity>
            </View>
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
  textarea: { minHeight: 86, textAlignVertical: 'top' },
  textareaLarge: { minHeight: 130, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8f6f3', borderRadius: 12, padding: 12, marginBottom: 14 },
  switchText: { color: '#2d1f14', fontWeight: '800' },
  saveBtn: { backgroundColor: '#6c5ce7', borderRadius: 999, alignItems: 'center', paddingVertical: 14 },
  saveText: { color: '#fff', fontWeight: '900' },
  cancelBtn: { borderWidth: 1, borderColor: '#ddd', borderRadius: 999, alignItems: 'center', paddingVertical: 12, marginTop: 8 },
  cancelText: { color: '#8a7968', fontWeight: '800' },
  disabled: { opacity: 0.65 },
  listTitle: { color: '#2d1f14', fontSize: 16, fontWeight: '900', marginBottom: 10 },
  postCard: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, elevation: 2 },
  thumb: { width: 84, height: 84, borderRadius: 12 },
  placeholder: { backgroundColor: '#4a3b32', alignItems: 'center', justifyContent: 'center' },
  postTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  postTitle: { flex: 1, color: '#2d1f14', fontWeight: '900', fontSize: 14 },
  draftBadge: { color: '#777', backgroundColor: '#eee', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontSize: 10, fontWeight: '900' },
  postMeta: { color: '#d38c44', fontSize: 11, fontWeight: '800', marginTop: 4 },
  postExcerpt: { color: '#8a7968', fontSize: 12, lineHeight: 17, marginTop: 5 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  editBtn: { backgroundColor: '#e8f4ff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  editText: { color: '#0984e3', fontWeight: '900' },
  deleteBtn: { backgroundColor: '#fdecea', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  deleteText: { color: '#c0392b', fontWeight: '900' },
});
