import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import './index.css';

function App() {
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline', 'post', 'seo'
  
  const [agents, setAgents] = useState([
    { id: 'researcher', name: 'Researcher', status: 'idle', message: 'Waiting to start...', output: null },
    { id: 'writer', name: 'Writer', status: 'idle', message: 'Waiting for research...', output: null },
    { id: 'editor', name: 'Editor', status: 'idle', message: 'Waiting for draft...', output: null },
    { id: 'seo', name: 'SEO Optimizer', status: 'idle', message: 'Waiting for final post...', output: null }
  ]);
  
  const [finalData, setFinalData] = useState(null);
  
  const handleGenerate = async () => {
    if (!topic.trim()) return;
    
    // Reset state
    setAgents(agents.map(a => ({ ...a, status: 'idle', output: null })));
    setFinalData(null);
    setIsGenerating(true);
    setActiveTab('pipeline');
    
    try {
      const response = await fetch('http://localhost:8000/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic })
      });
      
      if (!response.ok) throw new Error('Failed to start generation');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let buffer = '';
      
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        
        // Process NDJSON lines
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep the incomplete line in the buffer
        
        for (const line of lines) {
          if (!line.trim()) continue;
          
          try {
            const data = JSON.parse(line);
            
            if (data.agent === 'done') {
              setFinalData({
                post: data.final_post,
                seo: data.seo,
                research: data.research
              });
              setIsGenerating(false);
              // Switch to post tab when completely done
              setActiveTab('post');
            } else if (data.agent === 'error') {
              // Handle top-level error
              setIsGenerating(false);
              alert(`Error: ${data.message}`);
            } else {
              // Update agent status
              setAgents(prev => prev.map(a => {
                if (a.id === data.agent) {
                  return {
                    ...a,
                    status: data.status,
                    message: data.message || a.message,
                    output: data.output || a.output
                  };
                }
                return a;
              }));
            }
          } catch (e) {
            console.error('Error parsing NDJSON line:', e, line);
          }
        }
      }
    } catch (error) {
      console.error('Error generating blog:', error);
      setIsGenerating(false);
      alert('Failed to connect to the backend. Make sure the FastAPI server is running.');
    }
  };

  const copyToClipboard = () => {
    if (finalData?.post) {
      navigator.clipboard.writeText(finalData.post);
      alert('Copied to clipboard!');
    }
  };

  // Calculate progress
  const completedAgents = agents.filter(a => a.status === 'done').length;
  const progressPercent = isGenerating ? ((completedAgents + 0.5) / agents.length) * 100 : (finalData ? 100 : 0);

  return (
    <div className="app-container">
      <header>
        <h1><span className="accent">Blog</span>Forge</h1>
        <p className="subtitle">AI-Powered Multi-Agent Blog Post Factory</p>
      </header>

      <div className="input-section">
        <input 
          type="text" 
          placeholder="Enter a blog topic (e.g., 'The Future of Quantum Computing')" 
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !isGenerating && handleGenerate()}
          disabled={isGenerating}
        />
        <button onClick={handleGenerate} disabled={isGenerating || !topic.trim()}>
          {isGenerating ? 'Generating...' : 'Generate Post'}
        </button>
      </div>

      {(isGenerating || finalData || agents.some(a => a.status !== 'idle')) && (
        <div className="results-container">
          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'pipeline' ? 'active' : ''}`}
              onClick={() => setActiveTab('pipeline')}
            >
              Pipeline
            </button>
            <button 
              className={`tab ${activeTab === 'post' ? 'active' : ''}`}
              onClick={() => setActiveTab('post')}
              disabled={!finalData}
            >
              Final Post
            </button>
            <button 
              className={`tab ${activeTab === 'seo' ? 'active' : ''}`}
              onClick={() => setActiveTab('seo')}
              disabled={!finalData}
            >
              SEO Metadata
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'pipeline' && (
              <div className="pipeline-view">
                <div className="progress-container">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(100, progressPercent)}%` }}></div>
                  </div>
                </div>
                
                <div className="agents-list">
                  {agents.map((agent) => (
                    <div key={agent.id} className={`agent-item ${agent.status}`}>
                      <div className="agent-icon">
                        {agent.status === 'running' ? (
                          <div className="spinner"></div>
                        ) : agent.status === 'done' ? (
                          <span style={{ color: 'var(--success-color)' }}>✓</span>
                        ) : agent.status === 'error' ? (
                          <span style={{ color: 'var(--error-color)' }}>✗</span>
                        ) : (
                          <span style={{ color: 'var(--muted-text)' }}>○</span>
                        )}
                      </div>
                      <div className="agent-info">
                        <div className="agent-name">{agent.name}</div>
                        <div className="agent-message">{agent.message}</div>
                      </div>
                      <div className={`agent-status status-${agent.status}`}>
                        {agent.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'post' && finalData && (
              <div className="post-view">
                <div className="post-header">
                  <button className="copy-btn" onClick={copyToClipboard}>
                    Copy to Clipboard
                  </button>
                </div>
                <div className="markdown-content">
                  <ReactMarkdown>{finalData.post}</ReactMarkdown>
                </div>
              </div>
            )}

            {activeTab === 'seo' && finalData && (
              <div className="seo-view">
                <pre className="json-view">
                  {JSON.stringify(finalData.seo, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
