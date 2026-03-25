<template>
  <div class="layout-container">
    <!-- 左侧菜单 -->
    <div class="sidebar">
      <div class="sidebar-header">📌 功能菜单</div>
      <div class="menu-list">
        <div class="menu-item active">💬 AI 聊天助手</div>
        <div class="menu-item">📁 文档管理</div>
        <div class="menu-item">👤 个人中心</div>
        <div class="menu-item">⚙️ 系统设置</div>
      </div>
    </div>

    <!-- 右侧聊天 -->
    <div class="chat-main">
      <div class="chat-container">
        <div class="chat-header">
          <h2>💬 你的专属AI小助手</h2>
        </div>

        <!-- 对话区域 -->
        <div class="chat-body" ref="chatBody">
          <div v-for="(item, index) in messages" :key="index" class="msg-item">
            <div v-if="item.role === 'user'" class="msg-user">
              <span class="msg-content">{{ item.content }}</span>
            </div>
            <div v-else class="msg-ai">
              <span class="msg-content">{{ item.content }}</span>
            </div>
          </div>
          <div v-if="loading" class="loading">
            <el-icon class="el-icon-loading" /> 思考中...
          </div>
        </div>

        <!-- 输入框区域 → 现在完整显示！-->
        <div class="chat-footer">
          <!-- 上传图片/附件 -->
          <label class="upload-btn">
            <input type="file" accept="image/*" hidden @change="uploadImage" />
            <el-button icon="el-icon-upload" circle />
          </label>

          <!-- 输入框 -->
          <el-input v-model="inputText" type="textarea" :rows="2" placeholder="随便问我什么都可以~" @keyup.enter="sendMessage" />

          <!-- 发送按钮 -->
          <el-button type="primary" :loading="loading" @click="sendMessage">
            发送
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from "vue";
import axios from "axios";
import { ElMessage } from "element-plus";

const chatBody = ref(null);
const inputText = ref("");
const messages = ref([]);
const loading = ref(false);

// 发送消息
const sendMessage = async () => {
  const text = inputText.value.trim();
  if (!text) return;

  messages.value.push({ role: "user", content: text });
  inputText.value = "";
  loading.value = true;

  try {
    const { data } = await axios.post("/api/ai/chat", { message: text });
    messages.value.push({ role: "assistant", content: data.answer });
  } catch (err) {
    ElMessage.error("出错了：" + (err.response?.data?.error || "请求失败"));
  } finally {
    loading.value = false;
    nextTick(scrollToBottom);
  }
};

// 上传图片
const uploadImage = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  ElMessage.success("已选择图片：" + file.name);
};

// 滚动到底
const scrollToBottom = () => {
  const dom = chatBody.value;
  dom.scrollTop = dom.scrollHeight;
};

onMounted(() => {
  messages.value.push({
    role: "assistant",
    content: "哈喽～我是你的专属AI小助手，随时待命，有问题尽管问我呀！",
  });
});
</script>

<style scoped>
.layout-container {
  display: flex;
  width: 100vw;
  height: 100vh;
  background: #f5f7fa;
}

.sidebar {
  width: 220px;
  background: #fff;
  border-right: 1px solid #eee;
}

.sidebar-header {
  padding: 20px;
  font-weight: bold;
  background: #fafbfc;
}

.menu-item {
  padding: 12px 18px;
  cursor: pointer;
  border-radius: 8px;
  margin: 4px 10px;
}

.menu-item.active {
  background: #409eff;
  color: #fff;
}

.chat-main {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}

.chat-container {
  width: 100%;
  max-width: 900px;
  height: 100%;
  background: #fff;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chat-header {
  padding: 16px 20px;
  background: #409eff;
  color: #fff;
}

.chat-body {
  flex: 1;
  padding: 20px;
  background: #fafbfc;
  overflow-y: auto;
}

.msg-user {
  display: flex;
  justify-content: flex-end;
  margin: 8px 0;
}

.msg-ai {
  display: flex;
  justify-content: flex-start;
  margin: 8px 0;
}

.msg-content {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 12px;
}

.msg-user .msg-content {
  background: #409eff;
  color: white;
}

.msg-ai .msg-content {
  background: white;
  border: 1px solid #eee;
}

/* 输入框区域 - 现在正常显示！*/
.chat-footer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid #eee;
}

.upload-btn {
  cursor: pointer;
}
</style>