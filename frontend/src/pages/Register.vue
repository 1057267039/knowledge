<template>
  <div class="register-page">
    <Navbar />
    <main class="register-container">
      <div class="register-card">
        <h2>用户注册</h2>
        <form @submit.prevent="handleRegister">
          <div class="form-group">
            <label for="username">用户名</label>
            <input type="text" id="username" v-model="form.username" required placeholder="请输入用户名" />
          </div>
          <div class="form-group">
            <label for="email">邮箱</label>
            <input type="email" id="email" v-model="form.email" required placeholder="请输入邮箱" />
          </div>
          <div class="form-group">
            <label for="password">密码</label>
            <input type="password" id="password" v-model="form.password" required placeholder="请输入密码" />
          </div>
          <div class="form-group">
            <label for="confirmPassword">再次输入密码</label>
            <input type="password" id="confirmPassword" v-model="form.confirmPassword" required placeholder="请再次输入密码" />
          </div>
          <button type="submit" class="register-btn" :disabled="loading">
            <span v-if="loading">注册中...</span>
            <span v-else>注册</span>
          </button>
        </form>
        <p class="login-link">
          已有账号？<router-link to="/login">立即登录</router-link>
        </p>
      </div>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.register-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
}

.register-card {
  width: 100%;
  max-width: 400px;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
}

.register-card h2 {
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

.register-btn {
  width: 100%;
  padding: 0.8rem;
  background-color: #2ecc71;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
}

.register-btn:disabled {
  background-color: #95a5a6;
  cursor: not-allowed;
}

.login-link {
  text-align: center;
  margin-top: 1rem;
}

.login-link a {
  color: #2ecc71;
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
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const handleRegister = async () => {
  // 表单验证
  if (!form.value.username) {
    toast.error('请输入用户名');
    return;
  }
  if (!form.value.email) {
    toast.error('请输入邮箱');
    return;
  }
  if (!form.value.password) {
    toast.error('请输入密码');
    return;
  }
  if (form.value.password !== form.value.confirmPassword) {
    toast.error('两次输入的密码不一致');
    return;
  }

  try {
    loading.value = true;
    await request.post('/auth/register', {
      username: form.value.username,
      email: form.value.email,
      password: form.value.password
    });

    toast.success('注册成功，即将跳转到登录页');

    // 延迟跳转
    setTimeout(() => {
      router.push('/login');
    }, 1500);
  } catch (err) {
    toast.error(err.response?.data?.message || '注册失败，请重试');
  } finally {
    loading.value = false;
  }
};
</script>