import { createRouter, createWebHistory } from 'vue-router';
import Home from '../pages/Home.vue';
import Login from '../pages/Login.vue';
import Register from '../pages/Register.vue';
import DocumentUpload from '../pages/DocumentUpload.vue';
import DocumentList from '../pages/DocumentList.vue';
import AIChat from "../pages/ai/AIChat.vue";

// 路由守卫：验证是否登录
const requireAuth = (to, from, next) => {
  const token = localStorage.getItem('token');
  if (token) {
    next();
  } else {
    next('/login');
  }
};

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/documents/upload',
    name: 'DocumentUpload',
    component: DocumentUpload,
    beforeEnter: requireAuth
  },
  {
    path: '/documents/list',
    name: 'DocumentList',
    component: DocumentList,
    beforeEnter: requireAuth
  },
  {
    path: "/ai-chat",
    component: AIChat,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;