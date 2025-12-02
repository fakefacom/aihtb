import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';

const Home = () => {
  const [activeTab, setActiveTab] = useState('upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [contractText, setContractText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0); // 进度条状态
  // 合同起草相关状态
  const [contractType, setContractType] = useState('');
  const [contractRequirements, setContractRequirements] = useState('');
  const navigate = useNavigate();
  const progressIntervalRef = useRef(null); // 用于保存进度条定时器引用
  
  // 模拟进度条函数 - 修改为70秒内平均推进
  const startProgress = () => {
    setProgress(0);
    // 清除之前可能存在的定时器
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    
    // 目标时间：70秒
    const totalDuration = 70000; // 毫秒
    // 目标进度：95%（保留5%给最终完成）
    const targetProgress = 95;
    // 定时器间隔：100毫秒（提供流畅的动画效果）
    const intervalMs = 100;
    // 每次增加的进度值：目标进度 / (总时间 / 间隔时间)
    const progressIncrement = targetProgress / (totalDuration / intervalMs);
    
    // 设置定时器来实现均匀进度
    progressIntervalRef.current = setInterval(() => {
      setProgress(prevProgress => {
        const newProgress = prevProgress + progressIncrement;
        return newProgress < targetProgress ? newProgress : targetProgress;
      });
    }, intervalMs);
  };
  
  // 完成进度条
  const completeProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(100);
    // 短暂显示100%后重置进度条
    setTimeout(() => setProgress(0), 500);
  };
  
  // 重置进度条
  const resetProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(0);
  };
  
  // 组件卸载时清除定时器
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'image/jpg'];
      const fileExtension = file.name.split('.').pop().toLowerCase();
      
      if (allowedTypes.includes(file.type) || ['pdf', 'docx', 'jpg', 'jpeg', 'png'].includes(fileExtension)) {
        setSelectedFile(file);
      } else {
        toast.error('不支持的文件格式，请上传Word、PDF或图片文件');
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('请选择要上传的文件');
      return;
    }

    setIsLoading(true);
    startProgress(); // 开始进度条
    const formData = new FormData();
    formData.append('contract', selectedFile);

    try {
      const response = await axios.post('/api/review/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        completeProgress(); // 完成进度条
        // 保存结果到sessionStorage
        sessionStorage.setItem('reviewResult', response.data.analysis);
        sessionStorage.setItem('resultType', 'review');
        navigate('/result');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || '文件处理失败，请重试');
      console.error('上传错误:', error);
      resetProgress(); // 重置进度条
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextSubmit = async () => {
    if (!contractText.trim()) {
      toast.error('请输入合同文本');
      return;
    }

    setIsLoading(true);
    startProgress(); // 开始进度条

    try {
      const response = await axios.post('/api/review/text', {
        text: contractText
      });

      if (response.data.success) {
        completeProgress(); // 完成进度条
        // 保存结果到sessionStorage
        sessionStorage.setItem('reviewResult', response.data.analysis);
        sessionStorage.setItem('resultType', 'review');
        navigate('/result');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || '文本处理失败，请重试');
      console.error('文本提交错误:', error);
      resetProgress(); // 重置进度条
    } finally {
      setIsLoading(false);
    }
  };

  // 处理合同起草
  const handleDraftContract = async () => {
    if (!contractType.trim()) {
      toast.error('请输入合同类型');
      return;
    }

    if (!contractRequirements.trim()) {
      toast.error('请输入合同基本要求');
      return;
    }

    setIsLoading(true);
    startProgress(); // 开始进度条

    try {
      const response = await axios.post('/api/review/draft', {
        type: contractType,
        requirements: contractRequirements
      });

      if (response.data.success) {
        completeProgress(); // 完成进度条
        // 保存结果到sessionStorage
        sessionStorage.setItem('reviewResult', response.data.contract);
        sessionStorage.setItem('resultType', 'draft');
        navigate('/result');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || '合同起草失败，请重试');
      console.error('合同起草错误:', error);
      resetProgress(); // 重置进度条
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="home-container">
      <header className="header">
        <div className="logo">
          <h1>AI合同起草和审核系统</h1>
          <p>基于DeepSeek API的智能合同服务平台</p>
        </div>
        {/* 系统设置按钮已移除，但保留通过直接URL访问系统设置的功能 */}
        {/* 用户仍可通过访问 /admin/login 路径进入系统设置登录页 */}
      </header>

      <main className="main-content">
        <div className="tabs">
          <button 
            className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            上传需审核合同文件
          </button>
          <button
              className={`tab-btn ${activeTab === 'paste' ? 'active' : ''}`}
              onClick={() => setActiveTab('paste')}
            >
              粘贴需审核合同文本
            </button>
          <button 
            className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`}
            onClick={() => setActiveTab('draft')}
          >
            起草合同
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'upload' ? (
            <div className="upload-section">
              <div className="upload-box">
                <input
                  type="file"
                  id="file-upload"
                  onChange={handleFileChange}
                  accept=".docx,.pdf,.png,.jpg,.jpeg"
                  style={{ display: 'none' }}
                />
                <label htmlFor="file-upload" className="upload-label">
                  {selectedFile ? (
                    <div className="file-info">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      <span>{selectedFile.name}</span>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="17 8 12 3 7 8"></polyline>
                        <line x1="12" y1="3" x2="12" y2="15"></line>
                      </svg>
                      <p>点击或拖拽文件至此处上传</p>
                      <small>支持Word、PDF和图片格式</small>
                    </div>
                  )}
                </label>
              </div>
              <div style={{ width: '100%', maxWidth: '300px', margin: '2rem auto 0' }}>
                <button 
                  className="submit-btn"
                  onClick={handleUpload}
                  disabled={isLoading || !selectedFile}
                  style={{ width: '100%', marginBottom: '0.5rem' }}
                >
                  {isLoading ? '处理中...' : '开始审核'}
                </button>
                {isLoading && (
                  <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'paste' ? (
            <div id="contract-text-section">
              <textarea
                id="contract-text-area"
                placeholder="请在此粘贴合同文本内容..."
                value={contractText}
                onChange={(e) => setContractText(e.target.value)}
                className="text-area"
                rows={15}
              />
              <div style={{ width: '100%', margin: '2rem 0 0 0' }}>
                <button 
                  className="submit-btn"
                  onClick={handleTextSubmit}
                  disabled={isLoading || !contractText.trim()}
                  style={{ width: '100%', marginBottom: '0.5rem' }}
                >
                  {isLoading ? '处理中...' : '开始审核'}
                </button>
                {isLoading && (
                  <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="draft-section">
              <div className="draft-form-group">
                <label htmlFor="contract-type">合同类型</label>
                <input
                  id="contract-type"
                  type="text"
                  placeholder="例如：劳动合同、买卖合同、租赁合同等"
                  value={contractType}
                  onChange={(e) => setContractType(e.target.value)}
                />
              </div>
              
              <div className="draft-form-group">
                <label htmlFor="contract-requirements">合同基本要求（必填项）</label>
                <textarea
                  id="contract-requirements"
                  placeholder="请详细描述合同的基本要求，包括：\n1. 双方当事人信息\n2. 合同标的\n3. 金额/数量\n4. 履行期限\n5. 其他特殊要求\n\n越详细的要求将得到越精准的合同模板"
                  value={contractRequirements}
                  onChange={(e) => setContractRequirements(e.target.value)}
                />
                <div className="draft-example">
                  <p>示例：\n- 甲方：北京科技有限公司\n- 乙方：张三\n- 标的：软件开发服务\n- 金额：50万元\n- 期限：6个月\n- 特殊要求：包含知识产权条款、保密条款、分期付款"</p>
                </div>
              </div>
              
              <div style={{ width: '100%', margin: '2rem 0 0 0' }}>
                <button 
                  className="submit-btn"
                  onClick={handleDraftContract}
                  disabled={isLoading || !contractType.trim() || !contractRequirements.trim()}
                  style={{ width: '100%', marginBottom: '0.5rem' }}
                >
                  {isLoading ? '起草中...' : '生成合同模板'}
                </button>
                {isLoading && (
                  <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="footer">
        <p>&copy; {new Date().getFullYear()} AI合同起草及审核系统MVP - Aihtb.com</p>
      </footer>

      <style jsx>{`
        .home-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 2rem 1rem;
          text-align: center;
          position: relative;
        }
        
        .settings-btn {
          position: absolute;
          top: 1rem;
          right: 1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          background: rgba(255, 255, 255, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 4px;
          color: white;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .settings-btn:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: translateY(-2px);
        }
        
        .logo h1 {
          margin: 0;
          font-size: 2.5rem;
          font-weight: 700;
        }
        
        .logo p {
          margin: 0.5rem 0 0;
          font-size: 1.1rem;
          opacity: 0.9;
        }
        
        .main-content {
          flex: 1;
          width: 100%;
          max-width: none;
          margin: 2rem 0;
          padding: 0 1rem;
        }
        
        .tabs {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
          border-bottom: 2px solid #e0e0e0;
        }
        
        .tab-btn {
          flex: 1;
          padding: 1rem;
          border: none;
          background: none;
          font-size: 1.1rem;
          font-weight: 600;
          color: #666;
          cursor: pointer;
          transition: all 0.3s;
          border-bottom: 3px solid transparent;
        }
        
        .tab-btn.active {
          color: #667eea;
          border-bottom-color: #667eea;
        }
        
        .tab-btn:hover {
          color: #764ba2;
        }
        
        .tab-content {
          background: white;
          border-radius: 8px;
          padding: 2rem;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          width: 100%;
          overflow-x: visible;
        }
        
        .upload-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          max-width: none;
        }
        
        .upload-box {
          border: 2px dashed #ddd;
          border-radius: 8px;
          padding: 3rem 2rem;
          text-align: center;
          transition: all 0.3s;
          width: 30% !important;
          max-width: 30% !important;
          margin: 0 auto;
        }
        
        .upload-box:hover {
          border-color: #667eea;
        }
        
        .upload-label {
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 200px;
        }
        
        .upload-placeholder {
          color: #666;
        }
        
        .upload-placeholder svg {
          margin-bottom: 1rem;
          opacity: 0.6;
        }
        
        .upload-placeholder p {
          margin: 0 0 0.5rem;
          font-size: 1.2rem;
        }
        
        .upload-placeholder small {
          color: #999;
        }
        
        .file-info {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: #f5f5f5;
          border-radius: 4px;
        }
        
        .file-info span {
          font-weight: 500;
          color: #333;
        }
        
        #contract-text-section {
          display: block !important;
          width: 50% !important;
          margin: 0 auto !important;
          clear: both !important;
          max-width: none !important;
        }
        
        #contract-text-area {
          width: 100% !important;
          max-width: none !important;
          padding: 1rem;
          font-size: 1rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          resize: none;
          font-family: inherit;
          overflow-y: auto;
          min-height: 450px;
          box-sizing: border-box !important;
          white-space: pre-wrap;
          word-wrap: break-word;
          display: block !important;
        }
        
        .text-area:focus {
          outline: none;
          border-color: #667eea;
        }
        
        .submit-btn {
          margin-top: 2rem;
          padding: 1rem 2rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 1.1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        
        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        /* 进度条样式 */
        .progress-container {
          width: 100%;
          height: 6px;
          background-color: #e0e0e0;
          border-radius: 3px;
          overflow: hidden;
          margin-top: 0.5rem;
        }
        
        .progress-bar {
          height: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 3px;
          transition: width 0.3s ease;
        }
        
        .footer {
          text-align: center;
          padding: 1.5rem;
          color: #666;
          background: #f8f9fa;
          margin-top: auto;
        }
        
        /* 合同起草样式 */
        .draft-section {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }
        
        .draft-form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        
        .draft-form-group label {
          font-weight: 600;
          color: #333;
          font-size: 1.1rem;
        }
        
        .draft-form-group input,
        .draft-form-group textarea {
          padding: 1rem;
          font-size: 1rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          resize: none;
          font-family: inherit;
        }
        
        .draft-form-group input:focus,
        .draft-form-group textarea:focus {
          outline: none;
          border-color: #667eea;
        }
        
        .draft-form-group textarea {
          min-height: 200px;
        }
        
        .draft-example {
          background: #f8f9fa;
          padding: 1rem;
          border-radius: 4px;
          border-left: 4px solid #667eea;
          font-size: 0.9rem;
          color: #666;
        }
      `}</style>
    </div>
  );
};

export default Home;