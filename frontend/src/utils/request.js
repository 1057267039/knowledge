import axios from 'axios';
import toast from "./toast";

// 创建axios实例
const request = axios.create({
  baseURL: '/api', // 后端API基础地址
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 可以在这里添加token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    // 统一错误处理
    if (error.response) {
      console.error('请求错误:', error.response.data);
      toast.error(error.response.data.message || '请求失败');
    } else {
      console.error('网络错误:', error.message);
      toast.error('网络错误，请检查连接');
    }
    return Promise.reject(error);
  }
);

export default request;