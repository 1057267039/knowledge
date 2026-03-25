<template>
  <div class="home-page">
    <Navbar />
    <main class="hero">
      <div class="container">
        <h1>欢迎使用我们的系统</h1>
        <p>简单、高效、安全的解决方案</p>
        <div class="buttons">
          <router-link to="/login" class="btn primary">立即登录</router-link>
          <router-link to="/register" class="btn secondary">免费注册</router-link>
        </div>
      </div>
    </main>
    <section class="features">
      <div class="container">
        <h2>核心功能</h2>
        <div class="feature-cards">
          <div class="card">
            <h3>安全可靠</h3>
            <p>采用加密技术保护您的账户安全</p>
          </div>
          <div class="card">
            <h3>简单易用</h3>
            <p>简洁的界面设计，操作简单上手快</p>
          </div>
          <div class="card">
            <h3>高效性能</h3>
            <p>轻量级架构，响应速度快</p>
          </div>
        </div>
      </div>
    </section>
    <Footer />
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.hero {
  background: linear-gradient(135deg, #3498db, #2980b9);
  color: white;
  padding: 6rem 0;
  text-align: center;
}

.hero h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.hero p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
}

.buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.btn {
  padding: 0.8rem 2rem;
  border-radius: 4px;
  text-decoration: none;
  font-weight: bold;
  transition: all 0.3s;
}

.primary {
  background-color: white;
  color: #2980b9;
}

.secondary {
  background-color: transparent;
  color: white;
  border: 1px solid white;
}

.features {
  padding: 4rem 0;
}

.features h2 {
  text-align: center;
  font-size: 2rem;
  margin-bottom: 3rem;
}

.feature-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}

.card {
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.card h3 {
  font-size: 1.5rem;
  margin-bottom: 1rem;
}
</style>

<script setup>
import Navbar from '../components/Navbar.vue';
import Footer from '../components/Footer.vue';
</script>