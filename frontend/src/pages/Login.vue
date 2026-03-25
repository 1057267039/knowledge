<template>
  <div class="login-page">
    <Navbar />
    <main class="login-container">
      <div class="login-card">
        <h2>用户登录</h2>
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label for="email">邮箱</label>
            <input
              type="email"
              id="email"
              v-model="form.email"
              required
              placeholder="请输入邮箱"
            />
          </div>
          <div class="form-group">
            <label for="password">密码</label>
            <input
              type="password"
              id="password"
              v-model="form.password"
              required
              placeholder="请输入密码"
            />
          </div>
          <button type="submit" class="login-btn" :disabled="loading">
            <span v-if="loading">登录中...</span>
            <span v-else>登录</span>
          </button>
        </form>
        <p class="register-link">
          还没有账号？<router-link to="/register">立即注册</router-link>
        </p>
      </div>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.login-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
}

.login-card {
  width: 100%;
  max-width: 400px;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
}

.login-card h2 {
  text-align: center;
  margin-bottom: 2rem;
  color: #2c3e50;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #34495e;
}

.form-group input {
  width: 100%;
  padding: 0.8rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.login-btn {
  width: 100%;
  padding: 0.8rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
}

.login-btn:disabled {
  background-color: #95a5a6;
  cursor: not-allowed;
}

.register-link {
  text-align: center;
  margin-top: 1rem;
}

.register-link a {
  color: #3498db;
  text-decoration: none;
}
</style>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import request from '../utils/request';
import Navbar from '../components/Navbar.vue';
import Footer from '../components/Footer.vue';
import toast from '../utils/toast';

const router = useRouter();
const loading = ref(false);
const form = ref({
  email: '',
  password: ''
});

const handleLogin = async () => {
  if (!form.value.email || !form.value.password) {
    toast.error('请输入邮箱和密码');
    return;
  }

  try {
    loading.value = true;
    const res = await request.post('/auth/login', form.value);
    
    localStorage.setItem('token', res.token);
    localStorage.setItem('user', JSON.stringify(res.user));
    
    toast.success('登录成功，即将跳转到首页');
    
    // 延迟跳转，让用户看到提示
    setTimeout(() => {
      router.push('/');
    }, 1500);
  } catch (err) {
    toast.error(err.response?.data?.message || '登录失败，请检查账号密码');
  } finally {
    loading.value = false;
  }
};
</script>