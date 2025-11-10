# 合同审核系统

基于DeepSeek API的智能合同审核平台，支持Word、PDF、图片和文本粘贴等多种方式进行合同审核。

## 功能特性

- **多格式支持**：支持上传Word、PDF、图片格式文件，或直接粘贴文本
- **智能审核**：基于DeepSeek API进行合同内容分析，生成专业审核意见
- **结果预览**：在网页上直观展示审核结果
- **下载功能**：支持将审核结果下载为Word文档
- **管理员功能**：独立的管理员界面，支持配置API密钥和系统提示词
- **安全认证**：管理员账号密码保护，支持修改密码

## 技术栈

### 后端
- Node.js + Express
- Multer (文件上传)
- JWT (身份认证)
- Bcrypt (密码加密)
- Mammoth (Word文档解析)
- pdf-parse (PDF文档解析)
- Tesseract.js (OCR图片文字识别)
- Axios (API请求)

### 前端
- React 18
- React Router v6
- Axios
- React Toastify (消息提示)

## 安装部署

### 1. 克隆项目

```bash
git clone [repository-url]
cd 合同审核专项
```

### 2. 配置环境变量

复制环境变量示例文件并根据需要修改：

```bash
cp .env.example .env
```

编辑`.env`文件：
```
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
DEEPSEEK_API_KEY=your-deepseek-api-key  # 可选，也可通过管理员界面配置
SYSTEM_PROMPT=your-system-prompt  # 可选，也可通过管理员界面配置
```

### 3. 安装依赖

```bash
# 安装所有依赖（后端和前端）
npm run install:all
```

### 4. 构建前端

```bash
# 构建前端应用
npm run build
```

### 5. 启动服务

```bash
# 启动后端服务器
npm start
```

服务将在 http://localhost:5000 启动

## 使用说明

### 普通用户
1. 访问网站首页
2. 选择上传文件或粘贴文本方式
3. 上传合同文件或粘贴合同文本
4. 等待系统处理并展示审核结果
5. 可选择下载审核结果为Word文档

### 管理员
1. 访问 http://localhost:5000/admin/login
2. 使用默认账号密码登录（admin/admin123）
3. 在控制面板中配置DeepSeek API Key和系统提示词
4. 建议首次登录后修改密码

## 注意事项

1. 系统首次启动时会自动创建默认管理员账号（admin/admin123）
2. 请务必在生产环境中修改默认密码
3. 大文件处理可能需要较长时间，请耐心等待
4. 图片OCR识别质量取决于图片清晰度
5. 确保网络环境可以访问DeepSeek API

## 开发模式

### 启动前端开发服务器
```bash
npm run dev:client
```

### 启动后端开发服务器（带热重载）
```bash
npm run dev:server
```

## 故障排查

1. **文件上传失败**：检查文件大小和格式是否符合要求
2. **API调用失败**：确认DeepSeek API Key配置正确且有效
3. **服务启动失败**：检查端口是否被占用，环境变量配置是否正确
4. **管理员登录失败**：默认账号密码为admin/admin123

## License

MIT