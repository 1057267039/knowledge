<template>
  <div class="preview-modal" v-if="visible">
    <div class="modal-mask" @click="close"></div>
    <div class="modal-content">
      <div class="modal-header">
        <h3>{{ documentInfo?.original_name }}</h3>
        <button @click="close" class="close-btn">×</button>
      </div>
      <div class="modal-body">
        <!-- 加载中 -->
        <div v-if="loading" class="loading">加载中...</div>

        <!-- 解析失败 -->
        <div v-else-if="content.error" class="error">
          {{ content.error }}
        </div>

        <!-- 图片预览 -->
        <div v-else-if="documentInfo?.file_type === 'images'" class="image-preview">
          <img :src="imageUrl" alt="图片预览" />
          <div class="image-info">
            <p>格式：{{ content.ext.slice(1) }}</p>
            <p>大小：{{ content.sizeFormatted }}</p>
          </div>
        </div>

        <!-- PDF预览 -->
        <div v-else-if="documentInfo?.file_type === 'pdf'" class="pdf-content">
          <div class="pdf-iframe-container">
            <iframe :src="pdfUrl" class="pdf-iframe" frameborder="0"></iframe>
          </div>
          <div class="pdf-meta">
            <span v-if="content.info?.sizeFormatted">
              大小：{{ content.info.sizeFormatted }}
            </span>
          </div>
        </div>

        <!-- Excel预览 -->
        <div v-else-if="documentInfo?.file_type === 'excel'" class="excel-content">
          <div class="sheet-selector">
            <select v-model="activeSheet" @change="changeSheet">
              <option v-for="sheet in content.sheetNames" :key="sheet" :value="sheet">
                {{ sheet }}
              </option>
            </select>
          </div>
          <div class="table-container">
            <table v-if="activeSheetData.length">
              <tbody>
                <!-- 直接遍历每一行 -->
                <tr v-for="(row, rowIndex) in activeSheetData" :key="rowIndex">
                  <!-- 遍历每一格 -->
                  <td v-for="(cell, colIndex) in row" :key="colIndex">
                    {{ cell === null || cell === undefined ? "" : cell }}
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-else>该工作表无数据</p>
          </div>
        </div>

        <!-- Word预览 -->
        <div v-else-if="documentInfo?.file_type === 'word'" class="word-content">
          <pre>{{ content.text }}</pre>
        </div>

        <!-- 其他类型 -->
        <div v-else class="other-content">暂不支持该类型文件预览</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from "vue";
import request from "../utils/request";

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  documentId: {
    type: [String, Number],
    default: "",
  },
});

const emit = defineEmits(["close"]);

const loading = ref(false);
const documentInfo = ref(null);
const content = ref({});
const activeSheet = ref("");
const activeSheetData = ref([]);

// 图片预览URL
const imageUrl = computed(() => {
  if (documentInfo.value?.file_type === "images") {
    // 拼接图片访问地址
    return `/uploads/images/${documentInfo.value.filename}`;
  }
  return "";
});

// PDF预览URL
const pdfUrl = computed(() => {
  if (documentInfo.value?.file_type === "pdf") {
    // 拼接PDF访问地址
    return `/uploads/pdf/${documentInfo.value.filename}`;
  }
  return "";
});

// 获取文档详情
const getDocumentDetail = async () => {
  if (!props.documentId) return;

  try {
    loading.value = true;
    const res = await request.get(`/documents/${props.documentId}`);
    documentInfo.value = res.documentInfo;
    content.value = res.content;

    // 初始化Excel默认工作表
    if (
      documentInfo.value.file_type === "excel" &&
      content.value.sheetNames?.length
    ) {
      activeSheet.value = content.value.sheetNames[0];
      activeSheetData.value = content.value.sheets[activeSheet.value] || [];
    }
  } catch (err) {
    console.error("获取文档详情失败:", err);
    content.value.error = "解析文档失败，请重试";
  } finally {
    loading.value = false;
  }
};

// 切换Excel工作表
const changeSheet = () => {
  activeSheetData.value = content.value.sheets[activeSheet.value] || [];
};

// 关闭弹窗
const close = () => {
  emit("close");
};

// 监听documentId变化
watch(
  () => props.documentId,
  () => {
    if (props.visible && props.documentId) {
      getDocumentDetail();
    }
  },
);

onMounted(() => {
  if (props.visible && props.documentId) {
    getDocumentDetail();
  }
});
</script>

<style scoped>
.preview-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1000;
}

.modal-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
}

.modal-content {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
  max-width: 1000px;
  max-height: 90vh;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.modal-header {
  padding: 1rem;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
}

.modal-body {
  padding: 1rem;
  height: 600px;
  overflow-y: auto;
}

.loading,
.error {
  text-align: center;
  padding: 2rem;
  color: #7f8c8d;
}

.error {
  color: #e74c3c;
}

.pdf-content .pdf-iframe-container {
  width: 100%;
  height: 76vh;
  border: 1px solid #eee;
  border-radius: 4px;
  overflow: hidden;
}

.pdf-content .pdf-iframe {
  width: 100%;
  height: 100%;
}

.pdf-meta {
  margin-top: 1rem;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.excel-content .sheet-selector {
  margin-bottom: 1rem;
}

.excel-content select {
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.table-container {
  overflow-x: auto;
}

.excel-content table {
  width: 100%;
  border-collapse: collapse;
}

.excel-content th,
.excel-content td {
  padding: 0.5rem;
  border: 1px solid #ddd;
  text-align: left;
}

.excel-content th {
  background-color: #f8f9fa;
}

.word-content pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.5;
  color: #34495e;
}

.image-preview {
  text-align: center;
  padding: 1rem;
}

.image-preview img {
  max-width: 100%;
  max-height: 60vh;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.image-info {
  margin-top: 1rem;
  display: flex;
  justify-content: center;
  gap: 2rem;
  color: #7f8c8d;
}
</style>
