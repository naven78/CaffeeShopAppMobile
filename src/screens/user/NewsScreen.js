import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  ActivityIndicator, RefreshControl, StyleSheet, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getNews } from '../../api/api';
import { fixImageUrl } from '../../utils/imageHelper';

export default function NewsScreen() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [expandedId, setExpandedId] = useState(null);

  const load = () => {
    getNews(false)
      .then(res => setPosts(res.data || []))
      .catch(console.error)
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(load, []);

  const categories = useMemo(() => ['Tất cả', ...new Set(posts.map(p => p.category).filter(Boolean))], [posts]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter(post => {
      const matchCat = category === 'Tất cả' || post.category === category;
      const matchSearch = !q || `${post.title} ${post.excerpt} ${post.category}`.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [posts, category, query]);

  if (loading) {
    return <View style={styles.loader}><ActivityIndicator color="#d38c44" size="large" /></View>;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#d38c44" />}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.kicker}>TIN TỨC & SỰ KIỆN</Text>
              <Text style={styles.title}>Bản tin Brew Hub</Text>
              <Text style={styles.subtitle}>Khuyến mãi, sản phẩm mới và câu chuyện từ quán.</Text>
            </View>
            <View style={styles.filterCard}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color="#aaa" />
                <TextInput style={styles.searchInput} placeholder="Tìm tin tức..." value={query} onChangeText={setQuery} />
              </View>
              <FlatList
                horizontal
                data={categories}
                keyExtractor={item => item}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
                renderItem={({ item }) => (
                  <TouchableOpacity style={[styles.chip, category === item && styles.chipActive]} onPress={() => setCategory(item)}>
                    <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </>
        }
        renderItem={({ item }) => {
          const expanded = expandedId === item.id;
          return (
            <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={() => setExpandedId(expanded ? null : item.id)}>
              <View style={styles.imageBox}>
                {item.imageUrl ? (
                  <Image source={{ uri: fixImageUrl(item.imageUrl) }} style={styles.image} />
                ) : (
                  <View style={[styles.image, styles.placeholder]}><Ionicons name="newspaper-outline" size={42} color="#fff" /></View>
                )}
                <View style={styles.categoryBadge}><Text style={styles.categoryText}>{item.category}</Text></View>
              </View>
              <View style={styles.body}>
                <Text style={styles.meta}>{new Date(item.publishedAt).toLocaleDateString('vi-VN')} · {item.author}</Text>
                <Text style={styles.postTitle}>{item.title}</Text>
                <Text style={styles.excerpt}>{item.excerpt}</Text>
                {expanded && item.content ? <Text style={styles.contentText}>{item.content}</Text> : null}
                <Text style={styles.readMore}>{expanded ? 'Thu gọn' : 'Đọc thêm'} →</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>Không có bài viết phù hợp.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdf9f5' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fdf9f5' },
  content: { padding: 16, paddingBottom: 40 },
  header: { paddingVertical: 18, alignItems: 'center' },
  kicker: { color: '#d38c44', fontWeight: '900', letterSpacing: 2, fontSize: 11 },
  title: { color: '#2d1f14', fontSize: 25, fontWeight: '900', marginTop: 6 },
  subtitle: { color: '#8a7968', textAlign: 'center', marginTop: 6 },
  filterCard: { backgroundColor: '#fff', borderRadius: 18, padding: 12, marginBottom: 16, elevation: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f8f6f3', borderRadius: 14, paddingHorizontal: 12, height: 44, marginBottom: 10 },
  searchInput: { flex: 1, color: '#2d1f14' },
  chipRow: { gap: 8 },
  chip: { backgroundColor: '#f5f0eb', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: '#d38c44' },
  chipText: { color: '#6d5a48', fontWeight: '800', fontSize: 12 },
  chipTextActive: { color: '#fff' },
  card: { backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden', marginBottom: 16, elevation: 3 },
  imageBox: { height: 170, position: 'relative' },
  image: { width: '100%', height: '100%' },
  placeholder: { backgroundColor: '#4a3b32', alignItems: 'center', justifyContent: 'center' },
  categoryBadge: { position: 'absolute', left: 12, top: 12, backgroundColor: '#d38c44', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  categoryText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  body: { padding: 16 },
  meta: { color: '#8a7968', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  postTitle: { color: '#2d1f14', fontSize: 17, fontWeight: '900', lineHeight: 23, marginBottom: 8 },
  excerpt: { color: '#6d5a48', fontSize: 13, lineHeight: 20 },
  contentText: { color: '#4a3b32', fontSize: 13, lineHeight: 21, marginTop: 10 },
  readMore: { color: '#d38c44', fontWeight: '900', marginTop: 12 },
  empty: { color: '#aaa', textAlign: 'center', marginTop: 40, fontWeight: '700' },
});
