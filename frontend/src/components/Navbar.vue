<template>
  <nav class="navbar">
    <div class="container">
      <div class="logo">
        <router-link to="/">私有知识库</router-link>
      </div>
      <div class="nav-links">
        <router-link to="/" :class="{ 'active': currentPath === '/' }">首页</router-link>
        <router-link to="/documents/upload" v-if="isLogin"
          :class="{ 'active': currentPath === '/documents/upload' }">上传文档</router-link>
        <router-link to="/documents/list" v-if="isLogin"
          :class="{ 'active': currentPath === '/documents/list' }">文档列表</router-link>
        <router-link to="/ai-chat" v-if="isLogin" :class="{ 'active': currentPath === '/ai-chat' }">ai助手</router-link>
        <router-link to="/login" v-if="!isLogin" :class="{ 'active': currentPath === '/login' }">登录</router-link>
        <router-link to="/register" v-if="!isLogin" :class="{ 'active': currentPath === '/register' }">注册</router-link>
        <button @click="logout" v-if="isLogin" class="logout-btn">
          退出登录
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import toast from "../utils/toast";

const router = useRouter();
const route = useRoute();
const isLogin = ref(false);

// 计算当前路由路径
const currentPath = computed(() => route.path);

onMounted(() => {
  // 判断是否登录
  isLogin.value = !!localStorage.getItem("token");
});

const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  toast.success("退出登录成功");
  isLogin.value = false;
  setTimeout(() => {
    router.push("/login");
  }, 1500);
};
</script>

<style scoped>
.navbar {
  background-color: #2c3e50;
  padding: 1rem 0;
  color: white;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 2rem;
}

.logo a {
  color: white;
  font-size: 1.5rem;
  font-weight: bold;
  text-decoration: none;
}

.nav-links {
  display: flex;
  gap: 2rem;
  align-items: center;
}

.nav-links a {
  color: white;
  text-decoration: none;
  transition: color 0.3s;
}

.nav-links a:hover {
  color: #3498db;
}

.nav-links a.active {
  color: #3498db;
  font-weight: bold;
  border-bottom: 2px solid #3498db;
  padding-bottom: 0.3rem;
}

.logout-btn {
  background-color: #e74c3c;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.logout-btn:hover {
  background-color: #c0392b;
}
</style>
