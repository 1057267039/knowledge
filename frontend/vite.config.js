import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173, // 前端运行端口（默认）
    open: true, // 启动时自动打开浏览器
    // 配置代理解决跨域
    proxy: {
      // 匹配所有以 /api 开头的请求
      "/api": {
        target: "http://localhost:3001", // 后端Express服务器地址
        changeOrigin: true, // 开启跨域（关键）
      },
      // 匹配所有以 /uploads 开头的请求，用于访问上传的文件
      "/uploads": {
        target: "http://localhost:3001", // 后端Express服务器地址
        changeOrigin: true, // 开启跨域
      },
    },
  },
});
