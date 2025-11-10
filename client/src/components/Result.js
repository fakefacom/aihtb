import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Result = () => {
  const [result, setResult] = useState('');
  const [isDraft, setIsDraft] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // 从sessionStorage获取结果和类型
    const reviewResult = sessionStorage.getItem('reviewResult');
    const resultType = sessionStorage.getItem('resultType');
    
    if (!reviewResult) {
      // 如果没有结果，重定向到首页
      navigate('/');
    } else {
      setResult(reviewResult);
      // 设置是否为起草结果
      setIsDraft(resultType === 'draft');
    }
  }, [navigate]);

  const handleDownload = () => {
    // 创建一个Blob对象
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    
    // 创建下载链接
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    // 设置文件名
    const date = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
    const fileName = isDraft ? `合同起草成果_${date}.doc` : `合同审核结果_${date}.doc`;
    link.href = url;
    link.download = fileName;
    
    // 触发下载
    document.body.appendChild(link);
    link.click();
    
    // 清理
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleNewReview = () => {
    // 清空sessionStorage
    sessionStorage.removeItem('reviewResult');
    // 重定向到首页
    navigate('/');
  };

  // 将Markdown格式的文本转换为HTML显示
  const renderMarkdown = (text) => {
    // 简单的Markdown解析
    const html = text
      .replace(/#{1,6}\s+([^\n]+)/g, (match, p1) => `<h3>${p1}</h3>`)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>');
    
    return { __html: `<p>${html}</p>` };
  };

  return (
    <div className="result-container">
      <header className="result-header">
        <h1>{isDraft ? '合同起草成果' : '合同审核结果'}</h1>
          <div className="header-actions">
            <button className="action-btn download-btn" onClick={handleDownload}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              下载{isDraft ? '成果' : '结果'}
            </button>
            <button className="action-btn new-btn" onClick={handleNewReview}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              {isDraft ? '返回' : '新审核'}
            </button>
        </div>
      </header>

      <main className="result-content">
        {result ? (
          <div className="result-box">
            <div className="result-text" dangerouslySetInnerHTML={renderMarkdown(result)} />
          </div>
        ) : (
          <div className="loading">
            <p>加载中...</p>
          </div>
        )}
      </main>

      <style jsx>{`
        .result-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #f5f5f5;
        }
        
        .result-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 1.5rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        
        .result-header h1 {
          margin: 0;
          font-size: 1.8rem;
        }
        
        .header-actions {
          display: flex;
          gap: 1rem;
        }
        
        .action-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.25rem;
          background: rgba(255, 255, 255, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 4px;
          color: white;
          font-size: 0.9rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .action-btn:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: translateY(-2px);
        }
        
        .download-btn {
          background: rgba(76, 175, 80, 0.8);
          border-color: rgba(76, 175, 80, 0.5);
        }
        
        .download-btn:hover {
          background: rgba(76, 175, 80, 1);
        }
        
        .new-btn {
          background: rgba(33, 150, 243, 0.8);
          border-color: rgba(33, 150, 243, 0.5);
        }
        
        .new-btn:hover {
          background: rgba(33, 150, 243, 1);
        }
        
        .result-content {
          flex: 1;
          max-width: 1000px;
          margin: 2rem auto;
          padding: 0 1rem;
          width: 100%;
        }
        
        .result-box {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }
        
        .result-text {
          padding: 2rem;
          line-height: 1.8;
          color: #333;
        }
        
        .result-text h3 {
          color: #667eea;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          font-size: 1.3rem;
          border-bottom: 2px solid #f0f0f0;
          padding-bottom: 0.5rem;
        }
        
        .result-text h3:first-child {
          margin-top: 0;
        }
        
        .result-text strong {
          color: #764ba2;
          font-weight: 600;
        }
        
        /* 为底部提示信息添加加粗和加黑样式 */
        .result-text p:last-child {
          font-weight: bold;
          color: #000000;
          font-size: 1.1rem;
        }
        
        .result-text em {
          font-style: italic;
          color: #666;
        }
        
        .loading {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 300px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        
        .loading p {
          font-size: 1.2rem;
          color: #666;
        }
        
        @media (max-width: 768px) {
          .result-header {
            flex-direction: column;
            gap: 1rem;
            text-align: center;
          }
          
          .header-actions {
            flex-wrap: wrap;
            justify-content: center;
          }
          
          .result-text {
            padding: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Result;