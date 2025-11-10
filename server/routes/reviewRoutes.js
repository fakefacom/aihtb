const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');
const axios = require('axios');

// 配置Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// 读取系统配置
const getSystemConfig = () => {
  const configPath = path.join(__dirname, '../config/systemConfig.json');
  let config = {};
  
  // 优先使用环境变量中的API密钥
  config.deepseekApiKey = process.env.DEEPSEEK_API_KEY || '';
  
  if (fs.existsSync(configPath)) {
    const fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    // 只有当环境变量中没有API密钥时，才使用配置文件中的密钥
    if (!config.deepseekApiKey && fileConfig.deepseekApiKey) {
      config.deepseekApiKey = fileConfig.deepseekApiKey;
    }
    // 系统提示词和起草提示词从配置文件读取
    config.systemPrompt = fileConfig.systemPrompt || '';
    config.draftSystemPrompt = fileConfig.draftSystemPrompt || '';
  }
  
  // 如果系统提示词为空，使用默认值
  if (!config.systemPrompt) {
    config.systemPrompt = `你是一名专业的合同审核专家，请对提供的合同内容进行全面审核，并生成专业的审核意见。请从以下几个方面进行审核：1. 合同条款完整性 2. 法律风险点 3. 条款表述清晰度 4. 可能存在的陷阱条款 5. 建议修改的内容 请以正式、专业的语言提供审核结果。`;
  }
  
  // 如果起草提示词为空，使用默认值
  if (!config.draftSystemPrompt) {
    config.draftSystemPrompt = `你是一名专业的合同律师，擅长起草各种类型的合同模板。请根据用户提供的信息，生成符合法律规范的合同文档，并将争议解决设定为通过上海仲裁委员会进行仲裁，劳动合同案件除外。`;
  }
  
  return config;
};

// 将文档转换为文本
async function convertToText(filePath, fileType) {
  try {
    let text = '';
    
    if (fileType === 'docx') {
      const result = await mammoth.extractRawText({
        path: filePath
      });
      text = result.value;
    } else if (fileType === 'pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      text = data.text;
    } else if (['png', 'jpg', 'jpeg'].includes(fileType)) {
      const { data: { text: extractedText } } = await Tesseract.recognize(
        filePath,
        'chi_sim+eng',
        {
          logger: info => console.log(info)
        }
      );
      text = extractedText;
    }
    
    return text;
  } catch (error) {
    console.error('文档转换失败:', error);
    throw new Error('文档转换失败，请检查文件格式是否正确。');
  }
}

// 调用DeepSeek API进行审核
async function analyzeContract(text) {
  const config = getSystemConfig();
  
  // 获取当前日期
  const currentDate = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;
  const day = currentDate.getDate();
  const formattedDate = `${year}年${month}月${day}日`;
  
  // 模拟响应模式（用于开发和测试）
  const useMockResponse = false; // 设置为false启用实际API调用
  
  if (useMockResponse) {
    console.log('使用模拟响应模式');
    // 模拟合同审核结果
    return `# 合同审核报告

## 审核日期
${formattedDate}

## 合同条款完整性
- 合同包含了基本的当事人信息、标的、履行方式等条款
- 建议补充合同变更和解除条款

## 法律风险点
- 违约责任条款不够明确，建议细化赔偿标准
- 争议解决条款约定清晰，符合法律规定

## 条款表述清晰度
- 大部分条款表述清晰，但部分术语需要进一步解释
- 建议增加定义条款，明确关键术语含义

## 可能存在的陷阱条款
- 未发现明显的陷阱条款
- 建议注意不可抗力条款的范围界定

## 建议修改的内容
1. 明确违约责任的具体计算方式
2. 细化保密条款的期限和范围
3. 补充合同终止后的权利义务条款
4. 完善知识产权保护相关条款

---

本报告由合同审核系统生成，仅供参考。重要合同建议咨询专业法律顾问。`;
  }

  // 实际API调用模式（当有有效API密钥时使用）
  if (!config.deepseekApiKey) {
    throw new Error('DeepSeek API Key未配置，请联系管理员。');
  }

  try {
    // 在用户消息中添加日期信息
    const userMessage = `${text}\n\n请在审核结果中使用当前日期：${formattedDate}。`;
    
    console.log('准备调用DeepSeek API...');
    console.log('API密钥前6位:', config.deepseekApiKey.substring(0, 6) + '...');
    
    const response = await axios.post(
      'https://api.deepseek.com/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: config.systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.3
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.deepseekApiKey}`
        },
        timeout: 60000, // 增加超时时间到60秒
        validateStatus: function (status) {
          return status >= 200 && status < 300; // 仅在成功状态码时视为成功
        },
        maxRedirects: 5, // 设置最大重定向次数
        responseType: 'json'
      }
    );

    console.log('DeepSeek API调用成功');
    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('DeepSeek API调用失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', JSON.stringify(error.response.data));
      // 抛出具体的API错误信息
      throw new Error(`DeepSeek API调用失败: ${error.response.data.error || error.message}`);
    }
    // 抛出原始错误
    throw new Error(`DeepSeek API调用失败: ${error.message}`);
  }
}

// 调用DeepSeek API起草合同
async function draftContract(type, requirements) {
  const config = getSystemConfig();
  
  // 模拟响应模式（用于开发和测试）
  const useMockResponse = false; // 与analyzeContract保持一致，设置为false启用实际API调用
  
  if (useMockResponse) {
    console.log('使用模拟响应模式起草合同');
    // 获取当前日期
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    
    // 根据合同类型生成模拟响应
    return `# ${type}\n\n## 合同编号：HT-${year}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}\n\n## 甲方（委托方）\n名称：________________________\n法定代表人：________________________\n地址：________________________\n联系方式：________________________\n\n## 乙方（受托方）\n名称：________________________\n法定代表人：________________________\n地址：________________________\n联系方式：________________________\n\n## 鉴于条款\n1. 甲方需要________________________；\n2. 乙方具备提供相关服务/产品的能力和资质；\n3. 双方经平等协商，达成如下协议。\n\n## 第一条 合同标的\n乙方向甲方提供${type.includes('服务') ? '以下服务' : '以下产品'}：${requirements}\n\n## 第二条 合同期限\n本合同自双方签字（盖章）之日起生效，有效期至____年____月____日。\n\n## 第三条 双方权利义务\n### 3.1 甲方权利义务\n- 按照合同约定支付款项；\n- 提供必要的协助和配合；\n- 有权要求乙方按照约定履行义务。\n\n### 3.2 乙方权利义务\n- 按照合同约定提供服务/产品；\n- 保证服务/产品的质量符合约定标准；\n- 保守甲方的商业秘密。\n\n## 第四条 费用及支付方式\n1. 合同总金额：人民币______元（大写：____________________）；\n2. 支付方式：________________________；\n3. 支付时间：________________________。\n\n## 第五条 违约责任\n1. 任何一方违反本合同约定的，应当承担继续履行、采取补救措施或者赔偿损失等违约责任；\n2. 因一方违约给对方造成损失的，违约方应当赔偿对方因此所遭受的全部损失。\n\n## 第六条 争议解决\n本合同履行过程中发生的争议，由双方协商解决；协商不成的，任何一方均有权向上海仲裁委员会申请仲裁。\n\n## 第七条 其他条款\n1. 本合同一式两份，甲乙双方各执一份，具有同等法律效力；\n2. 本合同未尽事宜，可由双方另行签订补充协议。\n\n甲方（盖章）：_______________    乙方（盖章）：_______________\n法定代表人/授权代表（签字）：______  法定代表人/授权代表（签字）：______\n日期：______年____月____日        日期：______年____月____日\n\n---\n\n注：本合同模板由系统自动生成，仅供参考。请根据实际情况进行修改和完善，并建议咨询专业法律顾问。`;
  }

  // 实际API调用模式
  if (!config.deepseekApiKey) {
    throw new Error('DeepSeek API Key未配置，请联系管理员。');
  }

  try {
    const draftPrompt = `请根据以下信息起草一份${type}：\n\n基本要求：\n${requirements}\n\n请生成一份完整、规范、符合法律要求的${type}模板。合同应当包含：\n1. 合同标题和双方当事人信息\n2. 合同标的和相关条款\n3. 双方权利义务\n4. 违约责任\n5. 争议解决方式\n6. 其他必要条款\n\n请使用正式、专业的法律语言，并确保合同内容全面、严谨。在合同末尾注明：\n---\n本合同模板由AI助理生成，请根据实际情况进行修改和完善，并建议咨询专业法律顾问。`;

    console.log('准备调用DeepSeek API起草合同...');
    
    const response = await axios.post(
      'https://api.deepseek.com/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: config.draftSystemPrompt },
          { role: 'user', content: draftPrompt }
        ],
        temperature: 0.3
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.deepseekApiKey}`
        },
        timeout: 30000
      }
    );

    console.log('合同起草API调用成功');
    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('DeepSeek API调用失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', JSON.stringify(error.response.data));
      // 抛出具体的API错误信息
      throw new Error(`DeepSeek API调用失败: ${error.response.data.error || error.message}`);
    }
    // 抛出原始错误
    throw new Error(`DeepSeek API调用失败: ${error.message}`);
  }
}

// 上传文件并审核
router.post('/upload', upload.single('contract'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: '请选择文件上传' });
    }

    const fileType = file.originalname.split('.').pop().toLowerCase();
    const allowedTypes = ['docx', 'pdf', 'png', 'jpg', 'jpeg'];
    
    if (!allowedTypes.includes(fileType)) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ error: '不支持的文件格式，请上传Word、PDF或图片文件' });
    }

    // 转换为文本
    const text = await convertToText(file.path, fileType);
    
    // 调用API进行审核
    const analysis = await analyzeContract(text);
    
    // 清理临时文件
    fs.unlinkSync(file.path);
    
    res.json({ success: true, analysis });
  } catch (error) {
    console.error('文件处理错误:', error);
    // 确保临时文件被清理
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}
    }
    res.status(500).json({ error: error.message });
  }
});

// 粘贴文本进行审核
router.post('/text', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: '请输入合同文本' });
    }

    // 调用API进行审核
    const analysis = await analyzeContract(text);
    
    res.json({ success: true, analysis });
  } catch (error) {
    console.error('文本处理错误:', error);
    res.status(500).json({ error: error.message });
  }
});

// 起草合同
router.post('/draft', async (req, res) => {
  try {
    const { type, requirements } = req.body;
    
    if (!type || type.trim() === '') {
      return res.status(400).json({ error: '请输入合同类型' });
    }

    if (!requirements || requirements.trim() === '') {
      return res.status(400).json({ error: '请输入合同基本要求' });
    }

    // 调用API起草合同
    const contract = await draftContract(type, requirements);
    
    res.json({ success: true, contract });
  } catch (error) {
    console.error('合同起草错误:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;