import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  ImageBackground, ActivityIndicator, RefreshControl, StatusBar,
  TextInput, ScrollView, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getProducts } from '../../api/api';
import { getItem } from '../../utils/storage';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/ProductCard';
import CustomizeModal from '../../components/CustomizeModal';
import ReviewModal from '../../components/ReviewModal';
import PromoPopup from '../../components/PromoPopup';
import styles from '../../styles/user/home.styles';


export default function HomeScreen({ navigation, route }) {
  const [products, setProducts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewProduct, setReviewProduct] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [priceMinInput, setPriceMinInput] = useState('');
  const [priceMaxInput, setPriceMaxInput] = useState('');
  const [sortBy, setSortBy] = useState('Nổi bật');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  const { setCart, cart } = useCart();
  const priceMin = parsePriceInput(priceMinInput);
  const priceMax = parsePriceInput(priceMaxInput);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProducts();
      setProducts(res.data);
      setFiltered(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getItem('username').then(u => setUsername(u || ''));
    getItem('role').then(r => setRole(r || ''));
    load();
  }, [load]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 520, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    const q = search.trim().toLowerCase();
    let next = products.filter(p => {
      const text = `${p.name} ${p.description || ''}`.toLowerCase();
      const matchSearch = !q || text.includes(q);
      const matchCategory = category === 'Tất cả' || getCategory(p) === category;
      const price = Number(p.price || 0);
      const matchPrice = (!priceMin || price >= priceMin) && (!priceMax || price <= priceMax);
      return matchSearch && matchCategory && matchPrice;
    });

    if (sortBy === 'Giá tăng') next = [...next].sort((a, b) => a.price - b.price);
    if (sortBy === 'Giá giảm') next = [...next].sort((a, b) => b.price - a.price);
    if (sortBy === 'Đánh giá') next = [...next].sort((a, b) => (b.reviews?.length || 0) - (a.reviews?.length || 0));

    setFiltered(next);
  }, [search, products, category, priceMin, priceMax, sortBy]);

  const categories = ['Tất cả', 'Cà phê', 'Trà', 'Matcha', 'Đá xay'];
  const sortOptions = ['Nổi bật', 'Giá tăng', 'Giá giảm', 'Đánh giá'];

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAddToCart = (item) => {
    setCart(prev => [...prev, item]);
  };

  if (loading) return (
    <View style={styles.loader}>
      <ActivityIndicator size="large" color="#d38c44" />
      <Text style={styles.loaderText}>Đang tải thực đơn...</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      <FlatList
        data={filtered}
        numColumns={2}
        keyExtractor={item => String(item.id)}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#d38c44" />}
        ListHeaderComponent={
          <>
            <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
              {/* Hero Banner */}
              <ImageBackground
                source={{ uri: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=2000&auto=format&fit=crop' }}
                style={styles.hero}
                resizeMode="cover"
              >
                <View style={styles.heroOverlay}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroBadge}>
                    <Text style={styles.heroBadgeText}>BREW HUB MOBILE</Text>
                  </View>
                  <View style={styles.heroPill}>
                    <Text style={styles.heroPillText}>{cart.reduce((a, i) => a + i.quantity, 0)} món</Text>
                  </View>
                </View>
                <Text style={styles.heroTitle}>
                  {username ? `Xin chào, ${username}! ☕` : 'Tuyệt Tác Cà Phê ☕'}
                </Text>
                <Text style={styles.heroSub}>
                  Mỗi giọt cà phê là một câu chuyện
                </Text>
                <View style={styles.quickStats}>
                  <View style={styles.quickStat}><Text style={styles.quickStatValue}>{products.length}</Text><Text style={styles.quickStatLabel}>món</Text></View>
                  <View style={styles.quickStat}><Text style={styles.quickStatValue}>4.8</Text><Text style={styles.quickStatLabel}>đánh giá</Text></View>
                  <View style={styles.quickStat}><Text style={styles.quickStatValue}>20%</Text><Text style={styles.quickStatLabel}>ưu đãi</Text></View>
                </View>
                </View>
              </ImageBackground>
            </Animated.View>

            {/* Search Bar */}
            <View style={styles.searchWrapper}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color="#aaa" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Tìm kiếm đồ uống..."
                  placeholderTextColor="#bbb"
                  value={search}
                  onChangeText={setSearch}
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color="#ccc" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Animated.View style={[styles.filterPanel, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <Text style={styles.filterTitle}>Bộ lọc nhanh</Text>
              <Text style={styles.filterLabel}>Danh mục</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {categories.map(item => (
                  <TouchableOpacity key={item} style={[styles.filterChip, category === item && styles.filterChipActive]} onPress={() => setCategory(item)}>
                    <Text style={[styles.filterChipText, category === item && styles.filterChipTextActive]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={styles.filterLabel}>Khoảng giá cụ thể</Text>
              <View style={styles.priceInputRow}>
                <View style={styles.priceInputBox}>
                  <Text style={styles.priceInputLabel}>Từ</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={priceMinInput}
                    onChangeText={setPriceMinInput}
                    placeholder="0"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.priceDivider} />
                <View style={styles.priceInputBox}>
                  <Text style={styles.priceInputLabel}>Đến</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={priceMaxInput}
                    onChangeText={setPriceMaxInput}
                    placeholder="50000"
                    keyboardType="numeric"
                  />
                </View>
                {(priceMinInput || priceMaxInput) ? (
                  <TouchableOpacity style={styles.clearPriceBtn} onPress={() => { setPriceMinInput(''); setPriceMaxInput(''); }}>
                    <Ionicons name="close" size={16} color="#8a7968" />
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text style={styles.filterLabel}>Sắp xếp</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {sortOptions.map(item => (
                  <TouchableOpacity key={item} style={[styles.filterChip, sortBy === item && styles.filterChipActive]} onPress={() => setSortBy(item)}>
                    <Text style={[styles.filterChipText, sortBy === item && styles.filterChipTextActive]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Animated.View>

            {/* Section Header */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionSub}>MENU CỦA CHÚNG TÔI</Text>
              <Text style={styles.sectionTitle}>
                {search ? `Kết quả: "${search}"` : 'Hương Vị Đặc Trưng'}
              </Text>
              <Text style={styles.resultCount}>{filtered.length} món phù hợp</Text>
              <View style={styles.sectionDivider} />
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <Animated.View style={[styles.cardWrapper, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <ProductCard
              product={item}
              onSelect={setSelectedProduct}
              onViewReviews={setReviewProduct}
              compact
            />
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyText}>
              {search ? `Không tìm thấy "${search}"` : 'Chưa có sản phẩm nào.'}
            </Text>
          </View>
        }
      />

      {/* Modals */}
      {selectedProduct && (
        <CustomizeModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={handleAddToCart}
        />
      )}
      {reviewProduct && (
        <ReviewModal
          product={reviewProduct}
          onClose={() => { setReviewProduct(null); load(); }}
          username={username}
        />
      )}

      <PromoPopup role={role} onAction={() => navigation.navigate('Cart')} />
    </View>
  );
}

function getCategory(product) {
  const text = `${product.name} ${product.description || ''}`.toLowerCase();
  if (text.includes('matcha')) return 'Matcha';
  if (text.includes('trà') || text.includes('tea')) return 'Trà';
  if (text.includes('đá xay') || text.includes('frappe') || text.includes('macchiato')) return 'Đá xay';
  return 'Cà phê';
}

function parsePriceInput(value) {
  const normalized = String(value || '').replace(/[^\d]/g, '');
  return normalized ? Number(normalized) : 0;
}
