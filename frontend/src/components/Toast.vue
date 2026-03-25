<template>
  <teleport to="body">
    <div 
      class="toast-container"
      :class="[type, { show: visible }]"
      :style="{ top: `${top}px` }"
    >
      <div class="toast-icon" v-if="type === 'success'">✓</div>
      <div class="toast-icon" v-if="type === 'error'">✕</div>
      <div class="toast-text">{{ message }}</div>
    </div>
  </teleport>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';

const props = defineProps({
  // 提示消息
  message: {
    type: String,
    required: true
  },
  // 提示类型：success/error/info
  type: {
    type: String,
    default: 'info'
  },
  // 显示时长（毫秒）
  duration: {
    type: Number,
    default: 3000
  },
  // 距顶部距离
  top: {
    type: Number,
    default: 20
  }
});

const visible = ref(false);
let timer = null;

// 显示提示
const show = () => {
  visible.value = true;
  // 自动关闭
  if (props.duration > 0) {
    timer = setTimeout(() => {
      close();
    }, props.duration);
  }
};

// 关闭提示
const close = () => {
  visible.value = false;
  clearTimeout(timer);
  // 触发关闭事件
  emit('close');
};

const emit = defineEmits(['close']);

// 监听props变化，自动显示
watch(() => props.message, (newVal) => {
  if (newVal) {
    show();
  }
});

onMounted(() => {
  if (props.message) {
    show();
  }
});
</script>

<style scoped>
.toast-container {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 20px;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 9999;
  opacity: 0;
  transition: opacity 0.3s, transform 0.3s;
  transform: translateX(-50%) translateY(-20px);
}

.toast-container.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* 成功样式 */
.toast-container.success {
  background-color: #4cd964;
}

/* 失败样式 */
.toast-container.error {
  background-color: #ff3b30;
}

/* 普通信息样式 */
.toast-container.info {
  background-color: #007aff;
}

.toast-icon {
  font-size: 18px;
  font-weight: bold;
}

.toast-text {
  white-space: nowrap;
}
</style>