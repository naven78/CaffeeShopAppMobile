import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, ActivityIndicator,
  RefreshControl, StyleSheet,
} from 'react-native';
import { getLoyaltyLeaderboard } from '../../api/api';

export default function LoyaltyLeaderboardScreen() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = () => {
    getLoyaltyLeaderboard()
      .then(res => setRows(res.data || []))
      .catch(console.error)
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(load, []);

  const stats = useMemo(() => ({
    users: rows.length,
    points: rows.reduce((sum, item) => sum + Number(item.balance || 0), 0),
    earned: rows.reduce((sum, item) => sum + Number(item.earned || 0), 0),
  }), [rows]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color="#6c5ce7" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Điểm thưởng</Text>
          <Text style={styles.subtitle}>Bảng xếp hạng khách hàng thân thiết</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={() => { setRefreshing(true); load(); }}>
          <Text style={styles.refreshText}>↻</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.users}</Text>
          <Text style={styles.statLabel}>Khách hàng</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#d38c44' }]}>{stats.points}</Text>
          <Text style={styles.statLabel}>Điểm hiện có</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#27ae60' }]}>{stats.earned}</Text>
          <Text style={styles.statLabel}>Điểm đã tạo</Text>
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item, index) => `${item.username}-${index}`}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#6c5ce7" />}
        renderItem={({ item, index }) => (
          <View style={styles.rowCard}>
            <View style={[styles.rank, index < 3 && styles.topRank]}>
              <Text style={[styles.rankText, index < 3 && styles.topRankText]}>{index + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.username}>{item.username}</Text>
              <Text style={styles.meta}>Đã tích: {item.earned} · Đã dùng: {item.redeemed}</Text>
            </View>
            <View style={styles.balanceBox}>
              <Text style={styles.balance}>{item.balance}</Text>
              <Text style={styles.balanceLabel}>điểm</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Chưa có dữ liệu điểm thưởng</Text>
            <Text style={styles.emptyHint}>Điểm sẽ được tạo khi khách đặt đơn có username.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5fa' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 12 },
  title: { color: '#2d1f14', fontSize: 22, fontWeight: '900' },
  subtitle: { color: '#8a7968', marginTop: 4, fontWeight: '600', fontSize: 12 },
  refreshBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  refreshText: { color: '#6c5ce7', fontSize: 20, fontWeight: '900' },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 12, elevation: 2 },
  statValue: { color: '#6c5ce7', fontSize: 20, fontWeight: '900' },
  statLabel: { color: '#8a7968', fontSize: 11, fontWeight: '700', marginTop: 4 },
  list: { padding: 16, paddingBottom: 40 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2 },
  rank: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#f0eefc', alignItems: 'center', justifyContent: 'center' },
  topRank: { backgroundColor: '#fff4d6' },
  rankText: { color: '#6c5ce7', fontSize: 16, fontWeight: '900' },
  topRankText: { color: '#d38c44' },
  username: { color: '#2d1f14', fontSize: 16, fontWeight: '900', marginBottom: 4 },
  meta: { color: '#8a7968', fontSize: 12 },
  balanceBox: { alignItems: 'center', minWidth: 58 },
  balance: { color: '#27ae60', fontSize: 22, fontWeight: '900' },
  balanceLabel: { color: '#8a7968', fontSize: 11, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { color: '#2d1f14', fontWeight: '900', fontSize: 16 },
  emptyHint: { color: '#8a7968', marginTop: 6, textAlign: 'center' },
});
