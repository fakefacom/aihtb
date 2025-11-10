const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const axios = require('axios');

// 配置文件路径
const configPath = path.join(__dirname, '../config/systemConfig.json');
const adminConfigPath = path.join(__dirname, '../config/adminConfig.json');

// 确保配置目录存在
const configDir = path.join(__dirname, '../config');
if (!fs.existsSync(configDir)) {
  fs.mkdirSync(configDir, { recursive: true });
}

// 初始化管理员配置
function initializeAdminConfig() {
  if (!fs.existsSync(adminConfigPath)) {
    // 默认管理员账号
    const defaultAdmin = {
      username: 'admin',
      password: bcrypt.hashSync('admin123', 10) // 默认密码: admin123
    };
    fs.writeFileSync(adminConfigPath, JSON.stringify(defaultAdmin));
  }
  return JSON.parse(fs.readFileSync(adminConfigPath, 'utf8'));
}

// 读取系统配置
function getSystemConfig() {
  if (fs.existsSync(configPath)) {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }
  return {
    deepseekApiKey: '',
    systemPrompt: `你是一名专业的合同审核专家，请对提供的合同内容进行全面审核，并生成专业的审核意见。请从以下几个方面进行审核：
1. 合同条款完整性
2. 法律风险点
3. 条款表述清晰度
4. 可能存在的陷阱条款
5. 建议修改的内容
请以正式、专业的语言提供审核结果。`,
    draftSystemPrompt: `你是一名专业的AI助理，擅长起草各种类型的合同模板。请根据用户提供的信息，生成符合法律规范的合同文档。`
  };
}

// 生成JWT令牌
function generateToken() {
  return jwt.sign({ role: 'admin' }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '1h' });
}

// 管理员登录
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;
    const adminConfig = initializeAdminConfig();

    if (username === adminConfig.username && bcrypt.compareSync(password, adminConfig.password)) {
      const token = generateToken();
      res.json({ success: true, token });
    } else {
      res.status(401).json({ error: '用户名或密码错误' });
    }
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ error: '登录失败' });
  }
});

// 获取系统配置
router.get('/config', (req, res) => {
  try {
    // 验证令牌
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: '未授权' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    const config = getSystemConfig();
    // 不返回API密钥，只返回提示词
    res.json({ success: true, systemPrompt: config.systemPrompt, draftSystemPrompt: config.draftSystemPrompt });
  } catch (error) {
    console.error('获取配置错误:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '令牌无效' });
    }
    res.status(500).json({ error: '获取配置失败' });
  }
});

// 更新系统配置
router.post('/config', (req, res) => {
  try {
    // 验证令牌
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: '未授权' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    const { deepseekApiKey, systemPrompt, draftSystemPrompt } = req.body;
    
    // 至少需要提供一个提示词或API密钥
    if (deepseekApiKey === undefined && systemPrompt === undefined && draftSystemPrompt === undefined) {
      return res.status(400).json({ error: '至少需要提供一个提示词或API密钥' });
    }
    
    let config = getSystemConfig();
    
    if (deepseekApiKey !== undefined) {
      config.deepseekApiKey = deepseekApiKey;
    }
    if (systemPrompt !== undefined) {
      config.systemPrompt = systemPrompt;
    }
    if (draftSystemPrompt !== undefined) {
      config.draftSystemPrompt = draftSystemPrompt;
    }
    
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    res.json({ success: true, message: '配置更新成功' });
  } catch (error) {
    console.error('更新配置错误:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '令牌无效' });
    }
    res.status(500).json({ error: '更新配置失败' });
  }
});

// 修改管理员密码
router.post('/change-password', (req, res) => {
  try {
    // 验证令牌
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: '未授权' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    const { currentPassword, newPassword } = req.body;
    const adminConfig = initializeAdminConfig();
    
    if (bcrypt.compareSync(currentPassword, adminConfig.password)) {
      adminConfig.password = bcrypt.hashSync(newPassword, 10);
      fs.writeFileSync(adminConfigPath, JSON.stringify(adminConfig));
      res.json({ success: true, message: '密码修改成功' });
    } else {
      res.status(401).json({ error: '当前密码错误' });
    }
  } catch (error) {
    console.error('修改密码错误:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '令牌无效' });
    }
    res.status(500).json({ error: '修改密码失败' });
  }
});

// 健康检查端点
router.get('/health', (req, res) => {
  console.log('接收到健康检查请求');
  res.json({ success: true, message: '服务器正常运行' });
});

// 测试DeepSeek API密钥
router.post('/test-api-key', async (req, res) => {
  console.log('接收到API密钥测试请求');
  try {
    // 验证令牌
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: '未授权' });
    }
    
    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    let { deepseekApiKey } = req.body;
    console.log('请求体中API密钥提供状态:', !!deepseekApiKey);
    
    // 如果请求体中没有提供API密钥，则从系统配置中读取当前保存的密钥
    if (!deepseekApiKey) {
      console.log('请求体中未提供API密钥，从系统配置中读取');
      const config = getSystemConfig();
      deepseekApiKey = config.deepseekApiKey;
      
      if (!deepseekApiKey) {
        console.log('系统配置中也没有API密钥');
        return res.status(400).json({ error: '未提供API密钥，且系统配置中没有保存的密钥' });
      }
    }
    
    console.log('准备测试DeepSeek API连接');
    
    // 测试API密钥有效性
    const response = await axios.post(
      'https://api.deepseek.com/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 1
      },
      {
        headers: {
          'Authorization': `Bearer ${deepseekApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000 // 设置5秒超时
      }
    );
    
    console.log('API测试成功，响应状态:', response.status);
    res.json({ success: true, message: 'API密钥有效' });
  } catch (error) {
    console.error('测试API密钥错误:', error.message);
    if (error.response) {
      console.error('API响应错误:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('无响应:', error.request);
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '令牌无效' });
    }
    if (error.response) {
      return res.status(400).json({ error: `API密钥无效: ${error.response.data.error?.message || '未知错误'}` });
    }
    if (error.code === 'ECONNABORTED') {
      return res.status(408).json({ error: '请求超时，请检查网络连接' });
    }
    res.status(500).json({ error: `测试失败: ${error.message}` });
  }
});

module.exports = router;