const axios = require('axios');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const officeparser = require('officeparser');
const XLSX = require('xlsx');

// ======================
// 配置
// ======================
const API_KEY = process.env.DASHSCOPE_API_KEY;
const BASE_URL = process.env.DASHSCOPE_BASE_URL;
const MODEL = process.env.DEFAULT_MODEL || 'qwen3.5-plus';

const STORAGE_HISTORY = path.join(__dirname, '../chatHistory.json');
const STORAGE_KNOWLEDGE = path.join(__dirname, '../knowledge.json');
const UPLOAD_DIR = path.join(__dirname, '../uploads');

let knowledgeContent = '';
let chatHistory = [];

// 启动自动加载
loadAllKnowledge();
chatHistory = loadHistoryFromFile();

// 递归遍历所有文件夹（核心！）
function readAllFiles(dir) {
  let files = [];
  const items = fs.readdirSync(dir);

  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      // 递归子文件夹
      files = files.concat(readAllFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

// 读取任意支持的文件
async function getFileContent(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  try {
    switch (ext) {
      case '.txt':
      case '.md':
        return fs.readFileSync(filePath, 'utf8');

      case '.pdf':
        const pdf = await pdfParse(fs.readFileSync(filePath));
        return pdf.text;

      case '.doc':
      case '.docx':
        return await officeparser.parseOfficeAsync(filePath);

      case '.xlsx':
      case '.xls':
        const wb = XLSX.readFile(filePath);
        let txt = '';
        wb.SheetNames.forEach(s => {
          txt += `\n--- Sheet: ${s} ---\n`;
          txt += XLSX.utils.sheet_to_txt(wb.Sheets[s]);
        });
        return txt;

      default:
        // 跳过图片、压缩包等非文本
        return '';
    }
  } catch (e) {
    console.log('❌ 无法解析文件:', path.basename(filePath));
    return '';
  }
}

// ======================
// 构建全量知识库
// ======================
async function loadAllKnowledge() {
  if (fs.existsSync(STORAGE_KNOWLEDGE)) {
    knowledgeContent = fs.readFileSync(STORAGE_KNOWLEDGE, 'utf8');
    console.log('✅ 知识库加载完成，长度:', knowledgeContent.length);
    return;
  }

  if (!fs.existsSync(UPLOAD_DIR)) {
    console.log('ℹ️ uploads 目录不存在');
    return;
  }

  // 读取所有文件
  const allFiles = readAllFiles(UPLOAD_DIR);
  console.log('📂 扫描到全部文件数:', allFiles.length);

  let allText = '';
  for (const file of allFiles) {
    const content = await getFileContent(file);
    if (content && content.trim()) {
      allText += `\n===== 文档：${path.basename(file)} =====\n`;
      allText += content.slice(0, 20000);
    }
  }

  knowledgeContent = allText.slice(0, 100000);
  fs.writeFileSync(STORAGE_KNOWLEDGE, knowledgeContent);
  console.log('✅ 全量知识库构建完成！');
}

// ======================
// 刷新知识库（上传后触发）
// ======================
async function refreshAllKnowledge() {
  if (fs.existsSync(STORAGE_KNOWLEDGE)) {
    fs.unlinkSync(STORAGE_KNOWLEDGE);
  }
  await loadAllKnowledge();
}

// 对话历史持久化
function loadHistoryFromFile() {
  try {
    return fs.existsSync(STORAGE_HISTORY)
      ? JSON.parse(fs.readFileSync(STORAGE_HISTORY, 'utf8'))
      : [];
  } catch (e) {
    return [];
  }
}

function saveHistoryToFile() {
  fs.writeFileSync(STORAGE_HISTORY, JSON.stringify(chatHistory, null, 2));
}

// AI 对话
async function askAI(userMessage) {
  const messages = [];

  if (knowledgeContent?.trim()) {
    messages.push({
      role: 'system',
      content: `
你是智能助手，以下是内部文档，严格按规则回答：
1. 文档有答案 → 标注【来源：内部文档】
2. 文档无答案 → 标注【来源：通用AI知识】
3. 必须记住对话历史
4. 回答简洁、准确、友好

【内部文档】：
${knowledgeContent}
      `.trim()
    });
  } else {
    messages.push({ role: 'system', content: '你是智能助手，回答简洁自然，记住对话历史。' });
  }

  messages.push(...chatHistory);
  messages.push({ role: 'user', content: userMessage });

  const res = await axios.post(`${BASE_URL}/chat/completions`, {
    model: MODEL,
    messages,
    temperature: 0.7,
    max_tokens: 1500,
  }, {
    headers: { Authorization: `Bearer ${API_KEY}` }
  });

  const reply = res.data.choices[0].message.content;

  chatHistory.push({ role: 'user', content: userMessage });
  chatHistory.push({ role: 'assistant', content: reply });

  if (chatHistory.length > 12) chatHistory = chatHistory.slice(-12);
  saveHistoryToFile();

  return reply;
}

module.exports = {
  askAI,
  refreshAllKnowledge,
  createKnowledgeBase: refreshAllKnowledge,
};