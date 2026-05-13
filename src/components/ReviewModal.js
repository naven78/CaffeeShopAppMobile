import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  FlatList, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { getReviews, submitReview } from '../api/api';

export default function ReviewModal({ product, onClose, username }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getReviews(product.id)
      .then(res => setReviews(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [product.id]);

  const handleSubmit = async () => {
    const trimmed = comment.trim();
    setError('');
    if (!trimmed) { setError('Vui lòng nhập nội dung đánh giá.'); return; }
    if (trimmed.length < 5) { setError('Nội dung phải có ít nhất 5 ký tự.'); return; }
    if (trimmed.length > 500) { setError('Nội dung không được vượt quá 500 ký tự.'); return; }

    setSubmitting(true);
    try {
      const res = await submitReview({ productId: product.id, customerName: username, rating, comment: trimmed });
      setReviews(prev => [res.data, ...prev]);
      setComment('');
      setRating(5);
      Alert.alert('✅', 'Đánh giá của bạn đã được gửi!');
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra khi gửi đánh giá.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>Đánh giá: {product.name}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            ListHeaderComponent={
              <View style={styles.formSection}>
                <Text style={styles.sectionTitle}>Gửi đánh giá của bạn</Text>
                {/* Stars */}
                <View style={styles.starsRow}>
                  {[1,2,3,4,5].map(star => (
                    <TouchableOpacity key={star} onPress={() => setRating(star)}>
                      <Text style={[styles.star, { color: star <= rating ? '#ffc107' : '#e4e5e9' }]}>★</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.textarea}
                  placeholder="Chia sẻ cảm nhận của bạn... (5-500 ký tự)"
                  placeholderTextColor="#bbb"
                  value={comment}
                  onChangeText={t => { setComment(t); setError(''); }}
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                />
                <View style={styles.countRow}>
                  {error ? <Text style={styles.errorText}>{error}</Text> : <View />}
                  <Text style={styles.charCount}>{comment.trim().length}/500</Text>
                </View>
                <TouchableOpacity style={[styles.submitBtn, (!comment.trim() || submitting) && styles.submitBtnDisabled]}
                  onPress={handleSubmit} disabled={!comment.trim() || submitting}>
                  {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>GỬI ĐÁNH GIÁ</Text>}
                </TouchableOpacity>

                <Text style={styles.reviewsTitle}>Khách hàng nói gì? ({reviews.length})</Text>
              </View>
            }
            data={reviews}
            keyExtractor={(item, idx) => String(item.id || idx)}
            renderItem={({ item }) => (
              <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewName}>{item.customerName}</Text>
                  <Text style={styles.reviewDate}>{new Date(item.createdAt).toLocaleDateString('vi-VN')}</Text>
                </View>
                <Text style={styles.reviewStars}>{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</Text>
                <Text style={styles.reviewComment}>{item.comment}</Text>
              </View>
            )}
            ListEmptyComponent={
              loading ? <ActivityIndicator style={{ marginTop: 20 }} color="#d38c44" /> :
              <Text style={styles.emptyText}>Chưa có đánh giá nào. Hãy là người đầu tiên!</Text>
            }
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          />
        </View>
      </View>
    </Modal>
  );
}

const DARK = '#4a3b32';

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%' },
  handle: { width: 40, height: 4, backgroundColor: '#ddd', borderRadius: 4, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0e8e0' },
  title: { fontSize: 17, fontWeight: '800', color: DARK, flex: 1, marginRight: 12 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0e8e0', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 14, color: '#888', fontWeight: '700' },
  formSection: { paddingTop: 20 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: DARK, marginBottom: 14 },
  starsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  star: { fontSize: 32 },
  textarea: { backgroundColor: '#f7f4f1', borderRadius: 14, padding: 14, fontSize: 14, color: '#333', borderWidth: 1.5, borderColor: '#e8ddd0', minHeight: 100, textAlignVertical: 'top', marginBottom: 8 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, alignItems: 'center' },
  errorText: { color: '#e74c3c', fontSize: 12, fontWeight: '600', flex: 1 },
  charCount: { color: '#aaa', fontSize: 12 },
  submitBtn: { backgroundColor: DARK, borderRadius: 50, paddingVertical: 14, alignItems: 'center', marginBottom: 24, elevation: 4 },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 1 },
  reviewsTitle: { fontSize: 15, fontWeight: '800', color: DARK, marginBottom: 12, borderTopWidth: 1, borderTopColor: '#f0e8e0', paddingTop: 16 },
  reviewCard: { backgroundColor: '#faf7f4', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#f0e8e0' },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewName: { fontWeight: '800', color: DARK, fontSize: 14 },
  reviewDate: { color: '#aaa', fontSize: 12 },
  reviewStars: { color: '#ffc107', fontSize: 16, marginBottom: 6 },
  reviewComment: { color: '#555', fontSize: 13, lineHeight: 20 },
  emptyText: { textAlign: 'center', color: '#aaa', marginTop: 24, fontSize: 14 },
});
