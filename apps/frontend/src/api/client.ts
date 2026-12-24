import axios from 'axios';

/**
 * 全域 axios instance
 * - baseURL 對應 vite proxy：/api → http://localhost:3000/api
 * - 統一處理錯誤格式
 */
export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor：把後端錯誤訊息統一成字串
apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }
    return Promise.reject(new Error(readApiErrorMessage(error)));
  },
);

function readApiErrorMessage(error: {
  response?: { data?: { message?: unknown } };
  message?: string;
}): string {
  const message = error.response?.data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message)) return message.join('、');
  if (message && typeof message === 'object' && 'message' in message) {
    const nested = (message as { message?: unknown }).message;
    if (typeof nested === 'string' && nested.trim()) return nested;
    if (Array.isArray(nested)) return nested.join('、');
  }
  return error.message || '發生未知錯誤';
}
