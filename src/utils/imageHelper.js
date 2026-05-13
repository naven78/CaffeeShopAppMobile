import { SERVER_IP } from '../api/api';

/**
 * Thay thế 'localhost' hoặc IP cũ trong URL ảnh bằng IP thực của server.
 * Dùng SERVER_IP từ api.js – được tự detect từ Expo hostUri.
 * Không cần đổi tay khi chuyển máy mới!
 */
export const fixImageUrl = (url) => {
  if (!url) return null;
  // Thay localhost hoặc 127.0.0.1 → IP thực
  return url
    .replace(/localhost/g, SERVER_IP)
    .replace(/127\.0\.0\.1/g, SERVER_IP);
};
