import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import axios from 'axios';

const AdminDashboard = ({ handleLogout }) => {
  const [systemPrompt, setSystemPrompt] = useState('');
  const [draftSystemPrompt, setDraftSystemPrompt] = useState('');
  const [deepseekApiKey, setDeepseekApiKey] = useState('');
  const [hasSavedApiKey, setHasSavedApiKey] = useState(false); // 标识是否有已保存的API密钥
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [activeTab, setActiveTab] = useState('api');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // 获取当前系统配置
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await axios.get('/api/admin/config', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      if (response.data.success) {
        setSystemPrompt(response.data.systemPrompt);
        setDraftSystemPrompt(response.data.draftSystemPrompt);
        // 从系统配置中检查是否有已保存的API密钥
        // 注意：为了安全，后端API不直接返回密钥，我们需要通过单独的调用来检查
        checkIfApiKeyExists();
      }
    } catch (error) {
      toast.error('获取配置失败');
      if (error.response?.status === 401) {
        handleLogout();
      }
    }
  };

  // 检查系统中是否有已保存的API密钥
  const checkIfApiKeyExists = async () => {
    try {
      // 使用一个简单的方法来检查是否有API密钥 - 尝试不提供密钥进行测试
      // 如果返回特定错误，说明没有保存的密钥
      await axios.post('/api/admin/test-api-key', {}, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      // 如果成功，说明有保存的密钥
      setHasSavedApiKey(true);
    } catch (error) {
      // 检查是否是因为没有API密钥而失败
      if (error.response?.data?.error?.includes('未提供API密钥，且系统配置中没有保存的密钥')) {
        setHasSavedApiKey(false);
      } else {
        // 其他错误可能意味着有密钥但有其他问题，我们仍然认为有密钥
        setHasSavedApiKey(true);
      }
    }
  };

  const handleSaveApiConfig = async () => {
    setIsLoading(true);

    try {
      const response = await axios.post('/api/admin/config', {
        deepseekApiKey,
        systemPrompt: systemPrompt, // 保留原有值
        draftSystemPrompt: draftSystemPrompt // 保留原有值
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      if (response.data.success) {
        toast.success('API配置保存成功');
        // 清空API密钥输入框（不显示在界面上）
        setDeepseekApiKey('');
        // 更新已保存密钥的状态
        setHasSavedApiKey(true);
      }
    } catch (error) {
      toast.error('保存API配置失败');
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePromptConfig = async () => {
    setIsLoading(true);

    try {
      const response = await axios.post('/api/admin/config', {
        deepseekApiKey: '', // 不修改API密钥
        systemPrompt
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      if (response.data.success) {
        toast.success('审核规则PROMPT保存成功');
      }
    } catch (error) {
      toast.error('保存审核规则PROMPT失败');
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveDraftPromptConfig = async () => {
    setIsLoading(true);

    try {
      const response = await axios.post('/api/admin/config', {
        deepseekApiKey: '', // 不修改API密钥
        draftSystemPrompt
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      if (response.data.success) {
        toast.success('起草规则PROMPT保存成功');
      }
    } catch (error) {
      toast.error('保存起草规则PROMPT失败');
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestApiKey = async () => {
    console.log('开始API连接测试');
    
    // 如果用户输入了密钥，使用用户输入的；否则系统会使用已保存的密钥
    console.log('API测试 - 用户输入密钥:', !!deepseekApiKey, '系统已保存密钥:', hasSavedApiKey);
    
    if (!deepseekApiKey && !hasSavedApiKey) {
      console.log('API Key为空');
      toast.error('请先输入API Key或系统中没有已保存的密钥');
      return;
    }

    console.log('设置加载状态为true');
    setIsLoading(true);
    
    const token = localStorage.getItem('adminToken');
    console.log('令牌存在:', !!token);

    try {
      console.log('准备发送API请求到 /api/admin/test-api-key');
      console.log('请求体:', { deepseekApiKey: deepseekApiKey ? '已提供' : '未提供' });
      
      const response = await axios.post('/api/admin/test-api-key', {
        deepseekApiKey
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('API请求成功响应:', response.data);
      
      if (response.data.success) {
        console.log('API测试成功');
        toast.success('API Key有效，连接测试成功');
      } else {
        console.log('API测试失败:', response.data.error);
        toast.error(response.data.error || 'API Key无效或已过期');
      }
    } catch (error) {
      console.error('API请求错误:', error);
      if (error.response) {
        console.error('响应错误:', error.response.status, error.response.data);
      } else if (error.request) {
        console.error('请求已发送但无响应:', error.request);
      } else {
        console.error('请求配置错误:', error.message);
      }
      
      toast.error(error.response?.data?.error || '连接测试失败，请检查网络或API Key');
      if (error.response?.status === 401) {
        console.log('401错误，执行登出');
        handleLogout();
      }
    } finally {
      console.log('设置加载状态为false');
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    // 验证密码
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('请填写所有密码字段');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('新密码和确认密码不一致');
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post('/api/admin/change-password', {
        currentPassword,
        newPassword
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      if (response.data.success) {
        toast.success('密码修改成功');
        // 清空密码输入框
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || '修改密码失败');
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-container">
      <nav className="admin-nav">
        <div className="nav-header">
          <h2>管理员控制面板</h2>
        </div>
        <div className="nav-actions">
          <button className="logout-btn" onClick={handleLogout}>
            退出登录
          </button>
        </div>
      </nav>

      <main className="admin-content">
        <div className="tabs">
          <button 
            className={`tab-btn ${activeTab === 'api' ? 'active' : ''}`}
            onClick={() => setActiveTab('api')}
          >
            API设置
          </button>
          <button 
            className={`tab-btn ${activeTab === 'prompt' ? 'active' : ''}`}
            onClick={() => setActiveTab('prompt')}
          >
            审核规则PROMPT
          </button>
          <button 
            className={`tab-btn ${activeTab === 'draftPrompt' ? 'active' : ''}`}
            onClick={() => setActiveTab('draftPrompt')}
          >
            起草规则PROMPT
          </button>
          <button 
            className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
            onClick={() => setActiveTab('password')}
          >
            修改密码
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'api' ? (
            <div className="api-section">
              <div className="form-group">
                <label htmlFor="deepseekApiKey">DeepSeek API Key</label>
                <input
                  type="text"
                  id="deepseekApiKey"
                  value={deepseekApiKey}
                  onChange={(e) => setDeepseekApiKey(e.target.value)}
                  placeholder="请输入DeepSeek API Key"
                />
                <small className="hint">配置后将用于合同分析调用</small>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="save-btn"
                  onClick={handleSaveApiConfig}
                  disabled={isLoading}
                >
                  {isLoading ? '保存中...' : '保存API设置'}
                </button>
                
                <button 
                  className="save-btn"
                  onClick={function() {
                    console.log('检测按钮点击事件触发');
                    handleTestApiKey();
                  }}
                  disabled={(!deepseekApiKey || deepseekApiKey.trim() === '') && !hasSavedApiKey}
                >
                  {isLoading ? '检测中...' : '检测API连接'}
                </button>
              </div>
            </div>
          ) : activeTab === 'prompt' ? (
            <div className="prompt-section">
              <div className="form-group">
                <label htmlFor="systemPrompt">审核规则PROMPT</label>
                <textarea
                  id="systemPrompt"
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="请输入审核规则PROMPT"
                  rows={15}
                />
                <small className="hint">PROMPT将指导AI如何进行合同审核分析</small>
              </div>

              <button 
                className="save-btn"
                onClick={handleSavePromptConfig}
                disabled={isLoading}
              >
                {isLoading ? '保存中...' : '保存审核规则PROMPT'}
              </button>
            </div>
          ) : activeTab === 'draftPrompt' ? (
            <div className="prompt-section">
              <div className="form-group">
                <label htmlFor="draftSystemPrompt">起草规则PROMPT</label>
                <textarea
                  id="draftSystemPrompt"
                  value={draftSystemPrompt}
                  onChange={(e) => setDraftSystemPrompt(e.target.value)}
                  placeholder="请输入起草规则PROMPT"
                  rows={15}
                />
                <small className="hint">PROMPT将指导AI如何进行合同起草</small>
              </div>

              <button 
                className="save-btn"
                onClick={handleSaveDraftPromptConfig}
                disabled={isLoading}
              >
                {isLoading ? '保存中...' : '保存起草规则PROMPT'}
              </button>
            </div>
          ) : (
            <div className="password-section">
              <div className="form-group">
                <label htmlFor="currentPassword">当前密码</label>
                <input
                  type="password"
                  id="currentPassword"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="请输入当前密码"
                />
              </div>

              <div className="form-group">
                <label htmlFor="newPassword">新密码</label>
                <input
                  type="password"
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="请输入新密码"
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">确认新密码</label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入新密码"
                />
              </div>

              <button 
                className="save-btn"
                onClick={handleChangePassword}
                disabled={isLoading}
              >
                {isLoading ? '修改中...' : '修改密码'}
              </button>
            </div>
          )}
        </div>
      </main>

      <style jsx>{`
        .admin-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #f5f5f5;
        }
        
        .admin-nav {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        
        .nav-header h2 {
          margin: 0;
          font-size: 1.5rem;
        }
        
        .logout-btn {
          padding: 0.5rem 1rem;
          background: rgba(255, 255, 255, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 4px;
          color: white;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .logout-btn:hover {
          background: rgba(255, 255, 255, 0.3);
        }
        
        .admin-content {
          flex: 1;
          max-width: 800px;
          margin: 2rem auto;
          padding: 0 1rem;
          width: 100%;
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
        }

        .api-section,
        .prompt-section {
          margin-bottom: 1.5rem;
        }
        
        .form-group {
          margin-bottom: 1.5rem;
        }
        
        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          color: #333;
          font-weight: 500;
          font-size: 1rem;
        }
        
        .form-group input,
        .form-group textarea {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #e0e0e0;
          border-radius: 4px;
          font-size: 1rem;
          transition: border-color 0.3s;
          font-family: inherit;
        }
        
        .form-group input:focus,
        .form-group textarea:focus {
          outline: none;
          border-color: #667eea;
        }
        
        .form-group textarea {
          resize: vertical;
          min-height: 200px;
        }
        
        .hint {
          display: block;
          margin-top: 0.25rem;
          font-size: 0.85rem;
          color: #666;
        }
        
        .save-btn {
          padding: 0.75rem 2rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .save-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        
        .save-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        @media (max-width: 768px) {
          .admin-nav {
            flex-direction: column;
            gap: 1rem;
            text-align: center;
          }
          
          .tab-content {
            padding: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;