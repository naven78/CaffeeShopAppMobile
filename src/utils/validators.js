/**
 * validators.js
 * Tập hợp các hàm validate dùng chung toàn app
 */

/** Kiểm tra tên - ít nhất 2 ký tự */
export const validateName = (name) => {
  const v = name?.trim();
  if (!v || v.length < 2) return 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).';
  return null;
};

/** Kiểm tra số điện thoại Việt Nam hợp lệ */
export const validatePhone = (phone) => {
  const v = phone?.trim();
  if (!v) return 'Vui lòng nhập số điện thoại.';
  if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(v))
    return 'Số điện thoại không hợp lệ! Phải là số Việt Nam 10 số (bắt đầu 03/05/07/08/09).';
  return null;
};

/** Kiểm tra email */
export const validateEmail = (email) => {
  const v = email?.trim();
  if (!v) return 'Vui lòng nhập email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email không hợp lệ.';
  return null;
};

/** Kiểm tra giá sản phẩm */
export const validatePrice = (price) => {
  const num = Number(price);
  if (!price && price !== 0) return 'Vui lòng nhập giá sản phẩm.';
  if (isNaN(num) || num < 0) return 'Giá không hợp lệ.';
  return null;
};

/** Kiểm tra tên sản phẩm */
export const validateProductName = (name) => {
  const v = name?.trim();
  if (!v) return 'Vui lòng nhập tên sản phẩm.';
  if (v.length < 2) return 'Tên sản phẩm phải có ít nhất 2 ký tự.';
  return null;
};

/** Validate toàn bộ form đặt hàng, trả về message lỗi đầu tiên hoặc null */
export const validateOrderForm = ({ name, phone, cart }) => {
  if (!cart || cart.length === 0) return 'Giỏ hàng đang trống!';
  return validateName(name) || validatePhone(phone);
};

/** Validate form sản phẩm admin */
export const validateProductForm = ({ name, price }) => {
  return validateProductName(name) || validatePrice(price);
};
