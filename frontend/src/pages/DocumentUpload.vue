<template>
  <div class="upload-page">
    <Navbar />
    <main class="container">
      <div class="upload-card">
        <h2>上传文档/图片</h2>
        <form @submit.prevent="handleBatchUpload">
          <!-- 拖拽事件处理 -->
          <div class="file-upload" @dragover.prevent="handleDragOver" @dragenter.prevent="isDragging = true"
            @dragleave="handleDragLeave" @drop.prevent="handleDrop">
            <label for="file" class="file-label">
              <input type="file" id="file" accept=".pdf,.xls,.xlsx,.doc,.docx,.jpg,.jpeg,.png,.gif,.bmp,.webp"
                @change="handleFileChange" hidden multiple />
              <!-- 拖拽状态样式 -->
              <div class="upload-area" :class="{ hasFile: files.length > 0, dragging: isDragging }">
                <div v-if="files.length === 0" class="upload-hint">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  <p>点击或拖拽文件到此处上传</p>
                  <p class="tip">
                    支持PDF、Excel、Word文件和图片（JPG/PNG/GIF/WEBP/BMP），单个文件最大20MB
                  </p>
                </div>

                <!-- 多文件预览列表 -->
                <div v-if="files.length > 0" class="file-list">
                  <div v-for="(file, index) in files" :key="index" class="file-item flex">
                    <!-- 图片预览 -->
                    <div v-if="file?.type?.startsWith('image/')" class="image-thumbnail">
                      <img :src="file.previewUrl" alt="预览图" />
                    </div>
                    <!-- 非图片文件图标 -->
                    <div v-else class="file-icon">
                      <div class="file-type-icon" :class="getFileTypeClass(file)">
                        <span v-if="getFileTypeIcon(file) === '📄'" class="icon-pdf">PDF</span>
                        <span v-else-if="getFileTypeIcon(file) === '📊'" class="icon-excel">Excel</span>
                        <span v-else-if="getFileTypeIcon(file) === '📝'" class="icon-word">Word</span>
                        <span v-else class="icon-other">File</span>
                      </div>
                    </div>
                    <div class="file-meta">
                      <span class="file-name">{{ file.name }}</span>
                      <span class="file-size">{{
                        formatFileSize(file.size)
                      }}</span>
                    </div>
                    <button type="button" @click="removeFile(index)" class="remove-btn">
                      ×
                    </button>
                  </div>
                </div>
              </div>
            </label>
          </div>
          <button type="submit" class="upload-btn" :disabled="files.length === 0 || loading">
            <span v-if="loading">
              上传中 {{ uploadedCount }}/{{ files.length }}...
            </span>
            <span v-else> 批量上传（共{{ files.length }}个文件） </span>
          </button>
        </form>
      </div>
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import request from "../utils/request";
import { formatFileSize } from "../utils/fileType";
import Navbar from "../components/Navbar.vue";
import Footer from "../components/Footer.vue";
import toast from "../utils/toast";

const router = useRouter();
const files = ref([]); // 改为数组存储多文件
const loading = ref(false);
const isDragging = ref(false); // 拖拽状态
const uploadedCount = ref(0); // 已上传文件计数

// 获取文件图标和类型判断
const getFileInfo = (file) => {
  let icon = "📁";
  let isImage = false;

  // 手动提取File对象的核心属性
  const fileInfo = {
    rawFile: file, // 保存原始File对象
    name: file.name,
    size: file.size,
    sizeText: formatFileSize(file.size),
    type: file.type,
    previewUrl: "",
    icon: icon,
    isImage: isImage,
  };

  // 判断文件类型
  if (file.type.startsWith("image/")) {
    fileInfo.isImage = true;
    fileInfo.previewUrl = URL.createObjectURL(file);
    icon = "🖼️";
  } else if (file.type.includes("pdf")) {
    icon = "📄";
  } else if (file.type.includes("excel") || file.type.includes("spreadsheet")) {
    icon = "📊";
  } else if (file.type.includes("word") || file.type.includes("document")) {
    icon = "📝";
  }

  fileInfo.icon = icon;
  return fileInfo;
};

// 获取文件类型图标
const getFileTypeIcon = (file) => {
  if (file.type.startsWith("image/")) {
    return "🖼️";
  } else if (file.type.includes("pdf")) {
    return "📄";
  } else if (file.type.includes("excel") || file.type.includes("spreadsheet")) {
    return "📊";
  } else if (file.type.includes("word") || file.type.includes("document")) {
    return "📝";
  }
  return "📁";
};

// 获取文件类型样式类
const getFileTypeClass = (file) => {
  if (file.type.startsWith("image/")) {
    return "file-image";
  } else if (file.type.includes("pdf")) {
    return "file-pdf";
  } else if (file.type.includes("excel") || file.type.includes("spreadsheet")) {
    return "file-excel";
  } else if (file.type.includes("word") || file.type.includes("document")) {
    return "file-word";
  }
  return "file-other";
};

// 处理拖拽悬浮
const handleDragOver = (e) => {
  e.preventDefault();
  e.stopPropagation();
  isDragging.value = true;
};

// 处理拖拽离开
const handleDragLeave = (e) => {
  e.preventDefault();
  e.stopPropagation();
  // 只有离开整个上传区域才取消拖拽状态
  if (e.currentTarget === e.target) {
    isDragging.value = false;
  }
};

// 处理文件放下
const handleDrop = (e) => {
  e.preventDefault();
  e.stopPropagation();
  isDragging.value = false;

  // 获取拖拽的文件
  const droppedFiles = e.dataTransfer.files;
  if (droppedFiles.length === 0) return;

  // 遍历所有拖拽的文件
  Array.from(droppedFiles).forEach((file) => {
    // 验证文件大小
    if (file.size > 20 * 1024 * 1024) {
      toast.error(`文件 ${file.name} 大小超过20MB，跳过上传`);
      return;
    }

    // 验证文件类型
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/bmp",
      "image/webp",
    ];
    if (!allowedTypes.includes(file.type)) {
      toast.error(`文件 ${file.name} 类型不支持，跳过上传`);
      return;
    }

    // 处理文件信息并添加到列表
    const fileInfo = getFileInfo(file);
    files.value.push(fileInfo);
  });

  // 同步到input
  document.getElementById("file").files = droppedFiles;
};
// 批量上传文件
const handleBatchUpload = async () => {
  if (files.value.length === 0) return;

  try {
    loading.value = true;
    uploadedCount.value = 0;
    const failedFiles = [];

    // 遍历文件列表，逐个上传
    for (const fileItem of files.value) {
      try {
        const formData = new FormData();
        // 使用原始File对象上传
        formData.append("file", fileItem.rawFile);

        await request.post("/documents/upload", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        uploadedCount.value += 1;
      } catch (err) {
        console.error(`上传 ${fileItem.name} 失败:`, err);
        failedFiles.push(fileItem.name);
      }
    }

    // 上传完成提示
    if (failedFiles.length === 0) {
      toast.success(`全部 ${files.value.length} 个文件上传成功！`);
    } else {
      toast.error(
        `上传完成：成功 ${uploadedCount.value} 个，失败 ${failedFiles.length} 个\n失败文件：${failedFiles.join(", ")}`,
      );
    }

    // 延迟跳转
    setTimeout(() => {
      router.push("/documents/list");
      clearAllFiles();
    }, 2000);
  } catch (err) {
    console.error("批量上传失败:", err);
    toast.error("批量上传出错，请重试");
  } finally {
    loading.value = false;
    uploadedCount.value = 0;
  }
};

const handleFileChange = (e) => {
  e.preventDefault();
  e.stopPropagation();

  let selectedFiles = null;
  const fileInput = document.getElementById('file');
  if (fileInput) {
    selectedFiles = fileInput.files;
    console.log("通过ID获取文件：", selectedFiles);
  }
  else if (fileInputRef.value) {
    selectedFiles = fileInputRef.value.files;
    console.log("通过ref获取文件：", selectedFiles);
  }
  else if (e.target?.files) {
    selectedFiles = e.target.files;
    console.log("通过事件对象获取文件：", selectedFiles);
  }

  if (!selectedFiles || selectedFiles.length === 0) {
    toast.warning("未选择任何文件或浏览器不允许文件选择");
    return;
  }

  clearAllFiles();

  const allowedExtensions = ['.pdf', '.xls', '.xlsx', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
  const validFiles = [];
  for (let i = 0; i < selectedFiles.length; i++) {
    const file = selectedFiles[i];
    if (!file) continue;

    const fileName = file.name.toLowerCase();
    const fileExt = fileName.slice(fileName.lastIndexOf('.'));
    const fileSize = file.size;

    if (fileSize > 20 * 1024 * 1024) {
      toast.error(`文件 ${file.name} 大小超过20MB，跳过上传`);
      continue;
    }

    if (!allowedExtensions.includes(fileExt)) {
      toast.error(`文件 ${file.name} 类型不支持（仅支持：${allowedExtensions.join('、')}），跳过上传`);
      continue;
    }

    validFiles.push(file);
  }

  if (validFiles.length > 0) {
    validFiles.forEach(file => {
      const fileInfo = getFileInfo(file);
      files.value.push(fileInfo);
    });
    toast.success(`成功选择 ${validFiles.length} 个有效文件`);
  } else {
    toast.error(`没有选择有效文件！仅支持：${allowedExtensions.join('、')}`);
  }

  if (fileInput) {
    fileInput.value = '';
  } else if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

// 移除单个文件
const removeFile = (index) => {
  const file = files.value[index];
  if (file.previewUrl) {
    URL.revokeObjectURL(file.previewUrl);
  }
  files.value.splice(index, 1);
};

const clearAllFiles = () => {
  files.value.forEach((file) => {
    if (file.previewUrl) {
      URL.revokeObjectURL(file.previewUrl);
    }
  });
  files.value = [];
};

</script>

<style scoped>
.upload-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.container {
  flex: 1;
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 2rem;
}

.upload-card {
  width: 800px;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
}

.upload-card h2 {
  text-align: center;
  margin-bottom: 2rem;
  color: #2c3e50;
}

.file-upload {
  margin-bottom: 2rem;
}

.file-label {
  display: block;
  cursor: pointer;
}

.upload-area {
  border: 2px dashed #ddd;
  border-radius: 8px;
  padding: 3rem 2rem;
  text-align: center;
  transition: all 0.3s;
  background-color: white;
}

/* 拖拽悬浮状态样式 */
.upload-area.dragging {
  border-color: #3498db;
  background-color: #f8fbff;
}

.upload-area.hasFile {
  border-color: #3498db;
  padding: 1rem;
}

.upload-hint {
  color: #7f8c8d;
}

.upload-hint svg {
  margin-bottom: 1rem;
  color: #95a5a6;
}

.upload-hint .tip {
  margin-top: 0.5rem;
  font-size: 0.9rem;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background-color: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 1rem;
  transition: all 0.3s;
  flex-wrap: nowrap;
  overflow: hidden;
}

.file-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.image-thumbnail {
  width: 60px;
  height: 60px;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
}

.image-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.file-icon {
  width: 60px;
  height: 60px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.file-type-icon {
  width: 100%;
  height: 100%;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 12px;
  font-weight: bold;
  text-transform: uppercase;
}

.file-type-icon.file-pdf {
  background-color: #e74c3c;
}

.file-type-icon.file-excel {
  background-color: #2ecc71;
}

.file-type-icon.file-word {
  background-color: #3498db;
}

.file-type-icon.file-other {
  background-color: #95a5a6;
}

.file-type-icon .icon-pdf,
.file-type-icon .icon-excel,
.file-type-icon .icon-word,
.file-type-icon .icon-other {
  font-size: 14px;
}

.file-meta {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}

.file-name {
  font-weight: 500;
  color: #2c3e50;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  text-align: left;
}

.file-size {
  font-size: 0.9rem;
  color: #7f8c8d;
  flex-shrink: 0;
}

.remove-btn {
  background-color: #e74c3c;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-left: 0.5rem;
}

.upload-btn {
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

.upload-btn:disabled {
  background-color: #95a5a6;
  cursor: not-allowed;
}

.flex {
  display: flex
}
</style>