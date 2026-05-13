import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  Image, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Switch, Modal, Linking,
} from 'react-native';
import { createOrder, getLoyaltyBalance, getServerInfo, SERVER_IP, validatePromoCode } from '../../api/api';
import { useCart } from '../../context/CartContext';
import { fixImageUrl } from '../../utils/imageHelper';
import { validateOrderForm } from '../../utils/validators';
import { getItem } from '../../utils/storage';
import MapPickerModal from '../../components/MapPickerModal';
import styles from '../../styles/user/cart.styles';

export default function CartScreen({ route, navigation }) {
  const { cart, setCart } = useCart();
  const [info, setInfo] = useState({ name: '', phone: '', address: '', note: '' });
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [promoInput, setPromoInput] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [loyaltyBalance, setLoyaltyBalance] = useState(0);
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [qrPayment, setQrPayment] = useState(null);

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const promoDiscount = promoResult?.discount || 0;
  const maxLoyaltyPoints = Math.max(0, Math.floor((subtotal - promoDiscount) / 1000));
  const loyaltyPointsUsed = useLoyalty ? Math.min(loyaltyBalance, maxLoyaltyPoints) : 0;
  const loyaltyDiscount = loyaltyPointsUsed * 1000;
  const totalDiscount = promoDiscount + loyaltyDiscount;
  const total = Math.max(0, subtotal - totalDiscount);

  useEffect(() => {
    getItem('username').then(name => {
      setUsername(name || '');
      if (name) {
        getLoyaltyBalance(name)
          .then(res => setLoyaltyBalance(res.data?.balance || 0))
          .catch(() => setLoyaltyBalance(0));
      }
    });
  }, []);

  const removeItem = (index) => {
    const updated = [...cart];
    updated.splice(index, 1);
    setCart(updated);
  };

  const applyPromo = async () => {
    if (!promoInput.trim()) return;
    if (!cart.length) {
      Alert.alert('Lỗi', 'Giỏ hàng đang trống.');
      return;
    }

    setPromoLoading(true);
    setPromoError('');
    setPromoResult(null);
    try {
      const res = await validatePromoCode(promoInput.trim().toUpperCase(), subtotal);
      setPromoResult(res.data);
    } catch (err) {
      setPromoError(err.response?.data?.message || 'Mã giảm giá không hợp lệ.');
    } finally {
      setPromoLoading(false);
    }
  };

  const removePromo = () => {
    setPromoInput('');
    setPromoResult(null);
    setPromoError('');
  };

  const submit = async () => {
    const err = validateOrderForm({ name: info.name, phone: info.phone, cart });
    if (err) { Alert.alert('Lỗi', err); return; }
    setLoading(true);
    try {
      const res = await createOrder({
        username,
        customerName: info.name.trim(),
        phone: info.phone.trim(),
        address: info.address.trim(),
        note: info.note.trim(),
        paymentMethod,
        promoCode: promoResult?.code || '',
        loyaltyPointsUsed,
        items: cart.map(item => ({
          productId: item.id,
          quantity: item.quantity,
          ice: item.ice,
          sugar: item.sugar,
          toppings: item.toppings,
          note: item.note,
        })),
      });

      const orderId = res.data?.id;
      setCart([]);
      setInfo({ name: '', phone: '', address: '', note: '' });
      setPromoInput('');
      setPromoResult(null);
      setUseLoyalty(false);

      if (paymentMethod === 'qr' && orderId) {
        let ip = SERVER_IP;
        try {
          const infoRes = await getServerInfo();
          ip = infoRes.data?.ip || ip;
        } catch {}
        setQrPayment({
          orderId,
          amount: res.data?.finalTotal || res.data?.total || total,
          url: `http://${ip}:5230/confirm-payment/${orderId}`,
        });
      } else {
        Alert.alert('🎉 Đặt hàng thành công!', 'Cảm ơn bạn đã tin tưởng Brew Hub!', [
          { text: 'Xem đơn hàng', onPress: () => navigation.navigate('Orders', { newOrderId: orderId }) },
        ]);
      }
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Cart Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛒 Giỏ Hàng ({cart.length} món)</Text>
          {cart.length === 0 ? (
            <View style={styles.emptyCart}>
              <Text style={styles.emptyIcon}>🛍️</Text>
              <Text style={styles.emptyText}>Giỏ hàng đang trống</Text>
              <Text style={styles.emptyHint}>Vào trang chủ để chọn đồ uống nhé!</Text>
            </View>
          ) : (
            cart.map((item, idx) => (
              <View key={idx} style={styles.cartItem}>
                {item.imageUrl
                  ? <Image source={{ uri: fixImageUrl(item.imageUrl) }} style={styles.itemImg} />
                  : <View style={[styles.itemImg, styles.itemNoImg]}><Text style={{ fontSize: 28 }}>☕</Text></View>
                }
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.itemOpts}>Đá: {item.ice} | Ngọt: {item.sugar}</Text>
                  {item.toppings ? <Text style={styles.itemTopping}>+ {item.toppings}</Text> : null}
                  {item.note ? <Text style={styles.itemNote}>📝 {item.note}</Text> : null}
                  <View style={styles.itemBottom}>
                    <Text style={styles.itemPrice}>{(item.price * item.quantity).toLocaleString('vi-VN')} đ</Text>
                    <Text style={styles.itemQty}>×{item.quantity}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => removeItem(idx)} style={styles.removeBtn}>
                  <Text style={styles.removeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Checkout Form */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Thông tin nhận hàng</Text>
          {[ 
            { key: 'name', placeholder: 'Họ và tên *', keyboardType: 'default' },
            { key: 'phone', placeholder: 'Số điện thoại *', keyboardType: 'phone-pad' },
            { key: 'address', placeholder: 'Địa chỉ giao hàng (tùy chọn)', keyboardType: 'default' },
          ].map(field => (
            <TextInput
              key={field.key}
              style={styles.input}
              placeholder={field.placeholder}
              placeholderTextColor="#bbb"
              value={info[field.key]}
              onChangeText={val => setInfo({ ...info, [field.key]: val })}
              keyboardType={field.keyboardType}
            />
          ))}
          <TouchableOpacity style={styles.mapPickBtn} onPress={() => setShowMap(true)}>
            <Text style={styles.mapPickText}>📍 Chọn địa chỉ trên bản đồ</Text>
          </TouchableOpacity>
          <TextInput
            style={[styles.input, styles.textarea]}
            placeholder="Ghi chú đơn hàng..."
            placeholderTextColor="#bbb"
            value={info.note}
            onChangeText={val => setInfo({ ...info, note: val })}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Promo Code */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💎 Mã giảm giá</Text>
          {promoResult ? (
            <View style={styles.appliedPromo}>
              <View style={{ flex: 1 }}>
                <Text style={styles.appliedPromoCode}>✓ {promoResult.code}</Text>
                <Text style={styles.appliedPromoText}>{promoResult.message}</Text>
              </View>
              <TouchableOpacity onPress={removePromo} style={styles.smallGhostBtn}>
                <Text style={styles.smallGhostText}>Hủy</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.promoRow}>
              <TextInput
                style={[styles.input, styles.promoInput]}
                placeholder="Nhập mã VD: GIAM20"
                placeholderTextColor="#bbb"
                value={promoInput}
                onChangeText={text => {
                  setPromoInput(text.toUpperCase());
                  setPromoError('');
                }}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={[styles.applyBtn, (!promoInput.trim() || promoLoading) && styles.orderBtnDisabled]}
                onPress={applyPromo}
                disabled={!promoInput.trim() || promoLoading}
              >
                {promoLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.applyBtnText}>Áp dụng</Text>}
              </TouchableOpacity>
            </View>
          )}
          {promoError ? <Text style={styles.errorText}>{promoError}</Text> : null}
        </View>

        {/* Loyalty */}
        {loyaltyBalance > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⭐ Điểm thưởng</Text>
            <View style={styles.loyaltyRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.loyaltyTitle}>Bạn có {loyaltyBalance} điểm</Text>
                <Text style={styles.loyaltyHint}>
                  {loyaltyPointsUsed > 0
                    ? `Dùng ${loyaltyPointsUsed} điểm, giảm ${loyaltyDiscount.toLocaleString('vi-VN')} đ`
                    : '1 điểm = 1.000 đ giảm giá'}
                </Text>
              </View>
              <Switch
                value={useLoyalty}
                onValueChange={setUseLoyalty}
                disabled={maxLoyaltyPoints <= 0}
                trackColor={{ false: '#e8ddd0', true: '#f2c98d' }}
                thumbColor={useLoyalty ? '#d38c44' : '#fff'}
              />
            </View>
          </View>
        )}

        {/* Payment Method */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💳 Phương thức thanh toán</Text>
          <View style={styles.paymentRow}>
            {[
              { value: 'cod', title: 'COD', desc: 'Trả khi nhận hàng' },
              { value: 'qr', title: 'QR', desc: 'Chuyển khoản' },
            ].map(method => (
              <TouchableOpacity
                key={method.value}
                style={[styles.paymentOption, paymentMethod === method.value && styles.paymentOptionActive]}
                onPress={() => setPaymentMethod(method.value)}
              >
                <Text style={[styles.paymentTitle, paymentMethod === method.value && styles.paymentTitleActive]}>{method.title}</Text>
                <Text style={[styles.paymentDesc, paymentMethod === method.value && styles.paymentDescActive]}>{method.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Total & Submit */}
        <View style={styles.totalSection}>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryLabel}>Tạm tính:</Text>
            <Text style={styles.summaryValue}>{subtotal.toLocaleString('vi-VN')} đ</Text>
          </View>
          {totalDiscount > 0 && (
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Giảm giá:</Text>
              <Text style={styles.summaryDiscount}>-{totalDiscount.toLocaleString('vi-VN')} đ</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán:</Text>
            <Text style={styles.totalAmount}>{total.toLocaleString('vi-VN')} đ</Text>
          </View>
          <TouchableOpacity
            style={[styles.orderBtn, (cart.length === 0 || loading) && styles.orderBtnDisabled]}
            onPress={submit}
            disabled={cart.length === 0 || loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.orderBtnText}>🚀  ĐẶT HÀNG NGAY</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <MapPickerModal
        visible={showMap}
        initialAddress={info.address}
        onClose={() => setShowMap(false)}
        onConfirm={(address) => {
          setInfo(prev => ({ ...prev, address }));
          setShowMap(false);
        }}
      />

      <Modal visible={!!qrPayment} transparent animationType="fade" onRequestClose={() => setQrPayment(null)}>
        <View style={styles.qrBackdrop}>
          <View style={styles.qrCard}>
            <Text style={styles.qrTitle}>Thanh toán QR</Text>
            <Text style={styles.qrDesc}>Quét mã hoặc mở liên kết trên điện thoại để xác nhận thanh toán như web app.</Text>
            {qrPayment && (
              <>
                <Image
                  style={styles.qrImage}
                  source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrPayment.url)}` }}
                />
                <Text style={styles.qrAmount}>{Number(qrPayment.amount).toLocaleString('vi-VN')} đ</Text>
                <Text style={styles.qrLink} selectable>{qrPayment.url}</Text>
                <TouchableOpacity style={styles.openLinkBtn} onPress={() => Linking.openURL(qrPayment.url)}>
                  <Text style={styles.openLinkText}>Mở trang xác nhận thanh toán</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.afterPayBtn}
                  onPress={() => {
                    const id = qrPayment.orderId;
                    setQrPayment(null);
                    navigation.navigate('Orders', { newOrderId: id });
                  }}
                >
                  <Text style={styles.afterPayText}>Xem đơn hàng</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
