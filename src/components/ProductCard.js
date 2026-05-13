import React, { useRef } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions, Animated } from 'react-native';
import { fixImageUrl } from '../utils/imageHelper';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = (SCREEN_W - 48) / 2;
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function ProductCard({ product, onSelect, onViewReviews, compact = false }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reviews = product.reviews || [];
  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;
  const pressIn = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, friction: 7, tension: 140 }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 120 }).start();

  if (compact) {
    // 2-column compact card
    return (
      <AnimatedTouchable
        style={[styles.compactCard, { transform: [{ scale }] }]}
        onPress={() => onSelect(product)}
        onPressIn={pressIn}
        onPressOut={pressOut}
        activeOpacity={0.9}
      >
        <View style={styles.compactImgWrapper}>
          {product.imageUrl ? (
            <Image source={{ uri: fixImageUrl(product.imageUrl) }} style={styles.compactImg} resizeMode="cover" />
          ) : (
            <View style={[styles.compactImg, styles.noImage]}>
              <Text style={styles.noImageText}>☕</Text>
            </View>
          )}
          {avgRating && (
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>⭐ {avgRating}</Text>
            </View>
          )}
        </View>

        <View style={styles.compactBody}>
          <Text style={styles.compactName} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.compactPrice}>{product.price.toLocaleString('vi-VN')} đ</Text>

          <View style={styles.compactFooter}>
            <TouchableOpacity
              style={styles.reviewChip}
              onPress={() => onViewReviews(product)}
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <Text style={styles.reviewChipText}>💬 {reviews.length}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => onSelect(product)}>
              <Text style={styles.addBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </AnimatedTouchable>
    );
  }

  // Full-width card (fallback)
  return (
    <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
      <View style={styles.imageContainer}>
        {product.imageUrl ? (
          <Image source={{ uri: fixImageUrl(product.imageUrl) }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.noImage]}>
            <Text style={styles.noImageText}>☕</Text>
          </View>
        )}
        {avgRating && (
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>⭐ {avgRating}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.desc} numberOfLines={2}>
          {product.description || 'Hương vị cà phê nguyên bản, đậm đà khó quên.'}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.price}>{product.price.toLocaleString('vi-VN')} đ</Text>
          <TouchableOpacity onPress={() => onViewReviews(product)} style={styles.reviewBtn}>
            <Text style={styles.reviewBtnText}>{reviews.length} đánh giá</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.orderBtn} onPress={() => onSelect(product)} onPressIn={pressIn} onPressOut={pressOut}>
          <Text style={styles.orderBtnText}>ĐẶT HÀNG</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // --- Compact (2-col) ---
  compactCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4a3b32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 12,
  },
  compactImgWrapper: { position: 'relative' },
  compactImg: { width: '100%', height: 130 },
  compactBody: { padding: 10 },
  compactName: { fontWeight: '800', color: '#2d1f0e', fontSize: 13, lineHeight: 18, marginBottom: 4 },
  compactPrice: { fontWeight: '900', color: '#d38c44', fontSize: 14, marginBottom: 8 },
  compactFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewChip: {
    backgroundColor: '#f5f0ea', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  reviewChipText: { fontSize: 11, color: '#888', fontWeight: '600' },
  addBtn: {
    width: 30, height: 30, borderRadius: 10,
    backgroundColor: '#4a3b32',
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '900', fontSize: 20, lineHeight: 26 },

  // --- Rating Badge (shared) ---
  ratingBadge: {
    position: 'absolute', top: 8, right: 8,
    backgroundColor: '#ffc107',
    borderRadius: 20, paddingHorizontal: 7, paddingVertical: 3,
    elevation: 2,
  },
  ratingText: { fontSize: 10, fontWeight: '800', color: '#2d1f0e' },

  // --- Full Card (fallback) ---
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#4a3b32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 16,
  },
  imageContainer: { position: 'relative' },
  image: { width: '100%', height: 180 },
  noImage: { backgroundColor: '#f5f0ea', alignItems: 'center', justifyContent: 'center' },
  noImageText: { fontSize: 48 },
  body: { padding: 16 },
  name: { fontSize: 16, fontWeight: '800', color: '#2d1f0e', marginBottom: 6, lineHeight: 22 },
  desc: { fontSize: 13, color: '#888', marginBottom: 12, lineHeight: 18 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  price: { fontSize: 18, fontWeight: '900', color: '#d38c44' },
  reviewBtn: {
    backgroundColor: '#f5f0ea', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: '#e8ddd0',
  },
  reviewBtnText: { fontSize: 12, color: '#888', fontWeight: '600' },
  orderBtn: {
    backgroundColor: '#4a3b32',
    borderRadius: 50, paddingVertical: 13,
    alignItems: 'center',
    elevation: 4,
  },
  orderBtnText: { color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 1.5 },
});
