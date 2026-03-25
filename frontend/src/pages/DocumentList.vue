<template>
  <div class="document-list-page">
    <Navbar />
    <main class="container">
      <div class="search-bar">
        <div class="search-group">
          <input type="text" v-model="keyword" placeholder="请输入文件名搜索" class="search-input" />
          <select v-model="fileType" class="type-select">
            <option value="">所有类型</option>
            <option value="pdf">PDF文档</option>
            <option value="excel">Excel表格</option>
            <option value="word">Word文档</option>
            <option value="images">图片</option>
          </select>
          <button @click="getDocumentList" class="search-btn">搜索</button>
        </div>
        <!-- 批量操作栏 -->
        <div class="batch-actions" v-if="selectedIds.length > 0">
          <span class="selected-count">已选择 {{ selectedIds.length }} 个文件</span>
          <button @click="batchDownloadDocuments" class="batch-download-btn">
            批量下载
          </button>
          <button @click="showDeleteConfirm" class="batch-delete-btn">
            批量删除
          </button>
        </div>
      </div>

      <!-- 文档列表 -->
      <div class="document-table" v-if="list.length">
        <table>
          <thead>
            <tr>
              <th class="checkbox-col">
                <input type="checkbox" v-model="selectAll" @change="handleSelectAll" class="select-all-checkbox" />
              </th>
              <th>文件名</th>
              <th width="120">文件类型</th>
              <th width="120">文件大小</th>
              <th width="120">上传时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td class="checkbox-col">
                <input type="checkbox" :checked="selectedIds.includes(item.id)" @change="handleSelect(item.id)"
                  class="item-checkbox" />
              </td>
              <td class="filename-cell">
                <div class="filename-content">
                  <span v-if="item.file_type === 'images'" class="file-icon">🖼️</span>
                  <span v-else-if="item.file_type === 'pdf'" class="file-icon">📄</span>
                  <span v-else-if="item.file_type === 'excel'" class="file-icon">📊</span>
                  <span v-else-if="item.file_type === 'word'" class="file-icon">📝</span>
                  <span class="filename-text">{{ item.original_name }}</span>
                </div>
              </td>
              <td>{{ getFileTypeText(item.file_type) }}</td>
              <td>{{ formatFileSize(item.file_size) }}</td>
              <td>{{ formatTime(item.upload_time) }}</td>
              <td class="action-buttons">
                <button @click="previewDocument(item.id)" class="preview-btn">
                  预览
                </button>
                <button @click="downloadDocument(item.id)" class="download-btn">
                  下载
                </button>
                <button @click="deleteDocument(item.id)" class="delete-btn">
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 空数据 -->
      <div class="empty" v-if="!loading && list.length === 0">暂无文档数据</div>

      <!-- 加载中 -->
      <div class="loading" v-if="loading">加载中...</div>

      <!-- 分页 -->
      <div class="pagination" v-if="pagination.total > 0">
        <button @click="changePage(1)" :disabled="pagination.page === 1" class="page-btn">
          首页
        </button>
        <button @click="changePage(pagination.page - 1)" :disabled="pagination.page === 1" class="page-btn">
          上一页
        </button>
        <span class="page-info">
          第 {{ pagination.page }} 页 / 共 {{ pagination.totalPages }} 页
        </span>
        <button @click="changePage(pagination.page + 1)" :disabled="pagination.page === pagination.totalPages"
          class="page-btn">
          下一页
        </button>
        <button @click="changePage(pagination.totalPages)" :disabled="pagination.page === pagination.totalPages"
          class="page-btn">
          末页
        </button>
      </div>
    </main>

    <!-- 文档预览弹窗 -->
    <DocumentPreview :visible="previewVisible" :document-id="previewId" @close="previewVisible = false" />

    <!-- 批量删除确认弹窗 -->
    <div class="confirm-modal" v-if="showDeleteModal">
      <div class="modal-mask" @click="showDeleteModal = false"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button @click="showDeleteModal = false" class="close-btn">×</button>
        </div>
        <div class="modal-body">
          <p>
            确定要删除选中的 {{ selectedIds.length }} 个文件吗？删除后无法恢复！
          </p>
        </div>
        <div class="modal-footer">
          <button @click="showDeleteModal = false" class="cancel-btn">
            取消
          </button>
          <button @click="batchDeleteDocuments" class="confirm-btn">
            确认删除
          </button>
        </div>
      </div>
    </div>

    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import request from "../utils/request";
import {
  getFileTypeText,
  formatFileSize,
  formatTime,
} from "../utils/fileType";
import DocumentPreview from "../components/DocumentPreview.vue";
import Navbar from "../components/Navbar.vue";
import Footer from "../components/Footer.vue";
import toast from "../utils/toast";

// 搜索条件
const keyword = ref("");
const fileType = ref("");
const loading = ref(false);

// 文档列表
const list = ref([]);
const pagination = ref({
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
});

// 预览弹窗
const previewVisible = ref(false);
const previewId = ref("");

// 批量操作
const selectedIds = ref([]);
const selectAll = ref(false);
const showDeleteModal = ref(false);

// 获取文档列表
const getDocumentList = async () => {
  try {
    loading.value = true;
    const res = await request.get("/documents/list", {
      params: {
        keyword: keyword.value,
        type: fileType.value,
        page: pagination.value.page,
        pageSize: pagination.value.pageSize,
      },
    });
    list.value = res.list;
    pagination.value = res.pagination;
  } catch (err) {
    console.error("获取文档列表失败:", err);
  } finally {
    loading.value = false;
  }
};

// 切换页码
const changePage = (page) => {
  if (page < 1 || page > pagination.value.totalPages) return;
  pagination.value.page = page;
  getDocumentList();
};

// 预览文档
const previewDocument = (id) => {
  previewId.value = id;
  previewVisible.value = true;
};

// 删除文档
const deleteDocument = async (id) => {
  if (!confirm("确定要删除该文档吗？删除后无法恢复！")) return;

  try {
    await request.delete(`/documents/${id}`);
    toast.error("文档删除成功");
    // 从选中列表中移除
    selectedIds.value = selectedIds.value.filter((itemId) => itemId !== id);
    // 重新获取列表
    getDocumentList();
  } catch (err) {
    console.error("删除文档失败:", err);
  }
};

// 处理单个选择
const handleSelect = (id) => {
  const index = selectedIds.value.indexOf(id);
  if (index > -1) {
    selectedIds.value.splice(index, 1);
  } else {
    selectedIds.value.push(id);
  }
};

// 处理全选
const handleSelectAll = () => {
  if (selectAll.value) {
    // 全选
    selectedIds.value = list.value.map((item) => item.id);
  } else {
    // 取消全选
    selectedIds.value = [];
  }
};

// 显示删除确认弹窗
const showDeleteConfirm = () => {
  if (selectedIds.value.length > 0) {
    showDeleteModal.value = true;
  }
};

// 批量删除文档
const batchDeleteDocuments = async () => {
  if (selectedIds.value.length === 0) return;

  try {
    // 使用批量删除接口
    const res = await request.delete(`/documents/batch/delete`, {
      data: { ids: selectedIds.value },
    });
    toast.success(res.message);
    // 清空选中列表
    selectedIds.value = [];
    selectAll.value = false;

    // 计算删除后的页码
    const currentPage = pagination.value.page;
    const pageSize = pagination.value.pageSize;
    const totalAfterDelete = pagination.value.total - selectedIds.value.length;

    // 如果当前页没有数据了，跳转到上一页
    if (totalAfterDelete <= (currentPage - 1) * pageSize) {
      pagination.value.page = Math.max(1, currentPage - 1);
    }

    // 重新获取列表
    getDocumentList();
    // 关闭弹窗
    showDeleteModal.value = false;
  } catch (err) {
    console.error("批量删除文档失败:", err);
    toast.error('批量删除失败，请重试');
  }
};

// 下载单个文档
const downloadDocument = async (id) => {
  try {
    const doc = list.value.find(item => item.id === id);
    if (!doc) {
      toast.error('未找到该文档');
      return;
    }

    const realFileName = doc.original_name;

    const res = await request.get(`/documents/download/${id}`, {
      responseType: "blob",
    });

    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = realFileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("下载文档失败:", err);
    toast.error('下载失败，请重试');
  }
};

// 批量下载文档
const batchDownloadDocuments = async () => {
  if (selectedIds.value.length === 0) return;

  try {
    const res = await request.post(
      `/documents/batch/download`,
      { ids: selectedIds.value },
      { responseType: "blob" }
    );

    // 安全获取文件名
    let fileName = "documents.zip";
    if (res.headers?.["content-disposition"]) {
      const matches = /filename="([^"]+)"/.exec(res.headers["content-disposition"]);
      if (matches?.[1]) fileName = matches[1];
    }

    const contentType = res.headers?.["content-type"] || "application/zip";
    const blob = new Blob([res], { type: contentType });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("批量下载失败:", err);
    toast.error('批量下载失败，请重试');
  }
};

onMounted(() => {
  getDocumentList();
});
</script>

<style scoped>
.file-icon {
  margin-right: 8px;
  font-size: 16px;
}

.filename-cell {
  min-width: 200px;
  max-width: 400px;
}

.filename-content {
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.filename-text {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.document-list-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.container {
  flex: 1;
  width: 1200px;
  margin: 2rem auto;
  padding: 0 2rem;
}

.search-bar {
  margin-bottom: 1rem;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  padding: 1rem;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.selected-count {
  color: #495057;
  font-weight: 500;
}

.batch-download-btn {
  padding: 0.5rem 1.5rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.batch-download-btn:hover {
  background-color: #2980b9;
}

.batch-delete-btn {
  padding: 0.5rem 1.5rem;
  background-color: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.batch-delete-btn:hover {
  background-color: #c0392b;
}

.search-group {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.search-input {
  flex: 1;
  padding: 0.8rem 1rem;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  font-size: 1rem;
  transition: all 0.3s ease;
  background-color: #f8fafc;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.search-input:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
  background-color: white;
}

.type-select {
  padding: 0.8rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.search-btn {
  padding: 0.8rem 2rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.search-btn:hover {
  background-color: #2980b9;
}

.document-table {
  margin-bottom: 2rem;
}

.document-table table {
  width: 100%;
  border-collapse: collapse;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.document-table th,
.document-table td {
  padding: 1rem;
  border-bottom: 1px solid #eee;
  text-align: left;
}

.document-table th:first-child,
.document-table td.filename-cell {
  text-align: center;
}

.checkbox-col {
  width: 60px;
  text-align: center;
}

.select-all-checkbox,
.item-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.document-table th:first-child,
.document-table td.filename-cell {
  text-align: center;
}

.document-table th {
  background-color: #f8f9fa;
  font-weight: bold;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.preview-btn {
  padding: 0.5rem 1rem;
  background-color: #2ecc71;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}

.download-btn {
  padding: 0.5rem 1rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.delete-btn {
  padding: 0.5rem 1rem;
  background-color: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.empty,
.loading {
  text-align: center;
  padding: 4rem;
  color: #7f8c8d;
  font-size: 1.2rem;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
}

.page-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background-color: white;
  cursor: pointer;
  transition: background-color 0.3s;
}

.page-btn:disabled {
  color: #95a5a6;
  cursor: not-allowed;
}

.page-btn:hover:not(:disabled) {
  background-color: #f8f9fa;
}

.page-info {
  color: #7f8c8d;
}

/* 确认弹窗样式 */
.confirm-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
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
  position: relative;
  width: 90%;
  max-width: 500px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  z-index: 1001;
}

.modal-header {
  padding: 1.5rem;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
}

.modal-body {
  padding: 2rem;
  text-align: center;
}

.modal-body p {
  margin: 0;
  color: #495057;
  font-size: 1.1rem;
}

.modal-footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.cancel-btn {
  padding: 0.6rem 1.5rem;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.cancel-btn:hover {
  background-color: #5a6268;
}

.confirm-btn {
  padding: 0.6rem 1.5rem;
  background-color: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.confirm-btn:hover {
  background-color: #c0392b;
}
</style>
