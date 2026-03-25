// 获取文件类型名称
export const getFileTypeText = (type) => {
  const typeMap = {
    pdf: 'PDF文档',
    excel: 'Excel表格',
    word: 'Word文档',
    images: '图片',
    other: '其他文件'
  };
  return typeMap[type] || '未知类型';
};

// 格式化文件大小（字节转KB/MB）
export const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B';
  else if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  else return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
};

// 获取图片预览地址
export const getImagePreviewUrl = (filename) => {
  return `/uploads/images/${filename}`;
};

// 判断是否为图片类型
export const isImageType = (type) => {
  return type === 'images';
};

// 格式化时间
export const formatTime = (timeStr) => {
  const date = new Date(timeStr);
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
};