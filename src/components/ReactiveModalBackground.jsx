import React, { memo, useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle, ShieldAlert, X, Send, Zap, CheckCircle, XCircle, Compass } from 'lucide-react';
import { imageCache, imageListeners, updateImageCache } from '../utils/imageCache.js';
import { fetchJsonDeepSeek, triggerImageGen } from '../utils/api.js';
import { DEEPSEEK_API_KEY } from '../config/constants.js';
import { PREDEFINED_GRAPHS } from '../data/graphs.js';
import { checkLocalRecipe } from '../data/recipes.js';

// 核心组件：包含活体订阅与反馈的独立模态框背景
const ReactiveModalBackground = memo(({ node }) => {
  const [imgState, setImgState] = useState(imageCache.get(node?.id) || { status: 'idle', url: null });
  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    if (!node?.id) return;
    const handler = (state) => {
      setImgState(prev => {
        if (prev?.status === state?.status && prev?.url === state?.url) return prev;
        return state;
      });
    };
    if (!imageListeners.has(node.id)) imageListeners.set(node.id, new Set());
    imageListeners.get(node.id).add(handler);
    const currentState = imageCache.get(node.id);
    if (currentState) handler(currentState);
    return () => imageListeners.get(node.id)?.delete(handler);
  }, [node?.id]);

  // 自动触发图片生成
  useEffect(() => {
    if (!node?.id || hasTriggeredRef.current) return;
    const state = imageCache.get(node.id);
    if (!state || state.status === 'idle') {
      hasTriggeredRef.current = true;
      triggerImageGen(node);
    }
  }, [node?.id]);

  if (!node) return (
    <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
  );

  if (imgState?.status === 'loading') {
    return (
      <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-slate-950">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
        <span className="text-emerald-400 font-mono text-sm tracking-widest uppercase animate-pulse">Rendering AI Visuals...</span>
      </div>
    );
  }

  if (imgState?.status === 'error') {
    return (
      <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-red-950/40 backdrop-blur-md">
        <AlertTriangle className="w-12 h-12 text-red-500/50 mb-4" />
        <button 
           onClick={(e) => { e.stopPropagation(); triggerImageGen(node); }} 
           className="px-6 py-2 bg-red-500/10 hover:bg-red-500/30 text-red-300 font-mono text-xs font-bold tracking-widest uppercase rounded-full border border-red-500/30 transition-all hover:scale-105"
        >
          Retry Engine
        </button>
      </div>
    );
  }

  if (imgState?.url) {
    return <ParallaxImage url={imgState.url} alt={node.en} />;
  }

  return (
    <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-900/40 via-transparent to-transparent"></div>
    </div>
  );
});

const _ReactiveModalBackgroundOld = memo(({ node }) => {
  const [imgState, setImgState] = useState(imageCache.get(node.id) || { status: 'idle', url: null });

  useEffect(() => {
    const handler = (state) => {
      setImgState(prev => {
        // 只有当状态真正改变时才更新，防止无限循环
        if (prev.status === state.status && prev.url === state.url && prev.errorMsg === state.errorMsg) {
          return prev;
        }
        return state;
      });
    };
    if (!imageListeners.has(node.id)) imageListeners.set(node.id, new Set());
    imageListeners.get(node.id).add(handler);
    // 立即同步一次当前状态
    const currentState = imageCache.get(node.id);
    if (currentState) handler(currentState);
    return () => imageListeners.get(node.id)?.delete(handler);
  }, [node.id]);

  if (imgState.status === 'idle' || imgState.status === 'loading') {
    return (
      <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-slate-950">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
        <span className="text-emerald-400 font-mono text-sm tracking-widest uppercase animate-pulse">Rendering AI Visuals...</span>
      </div>
    );
  }

  if (imgState.status === 'error') {
    return (
      <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-red-950/40 backdrop-blur-md">
        <AlertTriangle className="w-12 h-12 text-red-500/50 mb-4" />
        <button 
           onClick={(e) => { e.stopPropagation(); triggerImageGen(node); }} 
           className="px-6 py-2 bg-red-500/10 hover:bg-red-500/30 text-red-300 font-mono text-xs font-bold tracking-widest uppercase rounded-full border border-red-500/30 transition-all hover:scale-105"
        >
          Retry Engine
        </button>
      </div>
    );
  }

  return <ParallaxImage url={imgState.url} alt={node.en} />;
});

// ==========================================
// 核心解密测验引擎 (全本地生成0延迟)
// ==========================================
const DecryptionModal = ({ node, onSuccess, onCancel }) => {
  const [quiz, setQuiz] = useState(null);
  const [errorShake, setErrorShake] = useState(false);

  useEffect(() => {
    let allConcepts = [];
    Object.values(PREDEFINED_GRAPHS).forEach(rootsObj => {
      const roots = rootsObj.isSpatial ? rootsObj.nodes : rootsObj;
      roots.forEach(root => {
        allConcepts.push(root.en);
        if (root.children) {
          root.children.forEach(c => allConcepts.push(c.en));
        }
      });
    });
    
    allConcepts = allConcepts.filter(c => c !== node.en);
    const wrong1 = allConcepts[Math.floor(Math.random() * allConcepts.length)] || "Quantum Anomaly";
    const wrong2 = allConcepts[Math.floor(Math.random() * allConcepts.length)] || "Spacetime Entity";
    
    let options = [node.en, wrong1, wrong2];
    options = options.sort(() => Math.random() - 0.5);
    
    setQuiz({
      question: `Verify Semantic Identity for [ ${node.zh} ]`,
      options: options,
      correctIndex: options.indexOf(node.en)
    });
  }, [node]);

  const handleSelect = (idx) => {
    if (idx === quiz.correctIndex) {
      onSuccess();
    } else {
      setErrorShake(true);
      setTimeout(() => setErrorShake(false), 500);
    }
  };

  if (!quiz) return null;

  return (
    <div className="absolute inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className={`relative w-full max-w-lg bg-slate-900 border ${errorShake ? 'border-red-500' : 'border-emerald-500/30'} rounded-3xl shadow-[0_0_80px_rgba(16,185,129,0.1)] p-8 flex flex-col gap-6 ${errorShake ? 'animate-[shake_0.5s_ease-in-out]' : 'animate-in zoom-in-95'}`}>
        
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <ShieldAlert className={`w-6 h-6 ${errorShake ? 'text-red-500' : 'text-emerald-500 animate-pulse'}`} />
          <div>
            <h3 className="text-lg font-bold text-white tracking-widest">QUANTUM FIREWALL</h3>
            <p className="text-xs text-slate-400">Local Decryption Protocol</p>
          </div>
          <button onClick={onCancel} className="ml-auto p-2 bg-white/5 hover:bg-white/10 rounded-full"><X size={16} className="text-white" /></button>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-black/50 p-5 rounded-xl border border-white/5 shadow-inner text-center">
            <p className="text-lg text-slate-200 font-medium leading-relaxed font-mono">
              {String(quiz.question)}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            {quiz.options.map((opt, idx) => (
              <button 
                key={idx}
                onClick={() => handleSelect(idx)}
                className="w-full text-left px-5 py-3 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-emerald-900/40 hover:border-emerald-500/50 hover:text-emerald-300 transition-all text-slate-300 font-medium tracking-wide flex items-center justify-between group"
              >
                {String(opt)}
                <Check className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};


// ==========================================
// 考官化身 (Entity Chat Task Mode)
// ==========================================
const EntityChatModal = ({ node, onClose }) => {
  const [chatLog, setChatLog] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef(null);

  const [imgState, setImgState] = useState(imageCache.get(node.id) || { status: 'idle', url: null });
  const hasTriggeredRef = useRef(false);
  
  // 订阅图片状态变化
  useEffect(() => {
    const handler = (state) => {
      setImgState(prev => {
        if (prev.status === state.status && prev.url === state.url && prev.errorMsg === state.errorMsg) {
          return prev;
        }
        return state;
      });
    };
    if (!imageListeners.has(node.id)) imageListeners.set(node.id, new Set());
    imageListeners.get(node.id).add(handler);
    const currentState = imageCache.get(node.id);
    if (currentState) handler(currentState);
    return () => imageListeners.get(node.id)?.delete(handler);
  }, [node.id]);
  
  // 自动触发图片生成（只触发一次）
  useEffect(() => {
    if (hasTriggeredRef.current) return;
    const state = imageCache.get(node.id);
    if (!state || state.status === 'idle') {
      hasTriggeredRef.current = true;
      triggerImageGen(node);
    }
  }, [node.id]);

  const imgUrl = imgState.url;

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  useEffect(() => {
    let isMounted = true;
    const initChat = async () => {
      setIsTyping(true);
      setChatLog([{ role: 'ai', content: '' }]);
      try {
        const response = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: { "Authorization": `Bearer ${DEEPSEEK_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepseek-chat", 
            stream: true,
            messages: [{
              role: "system",
              content: `你现在的身份是实体化身的“${node.zh} (${node.en})”。你是哈佛大学风格的科学考官。
              要求：请直接生成你的开场白。开场白必须以第一人称介绍你自己，并且紧接着用英文向玩家抛出一个与你物理特性相关的【极简小测验/问题】。引导玩家思考。不要自己直接说出答案。`
            }]
          })
        });
        
        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`HTTP Error ${response.status}: ${errText}`);
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let fullText = '';
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop(); 
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data:') && !trimmed.includes('[DONE]')) {
              try {
                const data = JSON.parse(trimmed.substring(5).trim());
                if (data.choices?.[0]?.delta?.content && isMounted) {
                  fullText += data.choices[0].delta.content;
                  setChatLog([{ role: 'ai', content: fullText }]);
                }
              } catch(e) {}
            }
          }
        }
      } catch(e) {
        if(isMounted) setChatLog([{ role: 'ai', content: `我是 ${node.zh}，但我现在的神经回路短路了: ${e.message}` }]);
        console.error('[DeepSeek Entity]', e.message);
      } finally {
        if(isMounted) setIsTyping(false);
      }
    };
    initChat();
    return () => { isMounted = false; };
  }, [node]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isTyping) return;
    const userMsg = inputValue;
    setInputValue('');
    setChatLog(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    setChatLog(prev => [...prev, { role: 'ai', content: '' }]);

    try {
      const messages = [
        { 
          role: "system", 
          content: `你现在的身份是考官化身的“${node.zh} (${node.en})”。
          1. 必须以第一人称对话。
          2. 若玩家回答正确，请用中文赞赏并抛出更深层的知识；若错误，请引导。
          3. 若玩家提问了完全无关的事情，请幽默回绝。`
        },
        ...chatLog.map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content })),
        { role: "user", content: userMsg }
      ];

      const response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${DEEPSEEK_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "deepseek-chat", stream: true, temperature: 0.7, messages })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`HTTP Error ${response.status}: ${errText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let currentAiResponse = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data:') && !trimmed.includes('[DONE]')) {
            try {
              const data = JSON.parse(trimmed.substring(5).trim());
              if (data.choices?.[0]?.delta?.content) {
                currentAiResponse += data.choices[0].delta.content;
                setChatLog(prev => {
                  const newLog = [...prev];
                  newLog[newLog.length - 1].content = currentAiResponse;
                  return newLog;
                });
              }
            } catch(e) {}
          }
        }
      }
    } catch (e) {
      setChatLog(prev => { const n = [...prev]; n[n.length-1].content=`连接断开: ${e.message}`; return n;});
      console.error('[DeepSeek Chat]', e.message);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="absolute inset-0 z-[200] flex items-center justify-center p-4 md:p-8 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="relative w-full max-w-6xl bg-slate-950 border border-emerald-500/30 rounded-[2rem] shadow-[0_0_60px_rgba(16,185,129,0.2)] overflow-hidden flex flex-col md:flex-row h-[85vh] md:h-[75vh]">
        
        {/* 左侧：混合视觉沙盒 */}
        <div className="relative w-full md:w-1/2 h-64 md:h-full bg-slate-900 border-b md:border-b-0 md:border-r border-white/10 shrink-0 overflow-hidden">
          <HybridVisualRenderer node={node} imgUrl={imgUrl} imgState={imgState} />
          
          <div className="absolute top-6 left-6 z-20 flex items-center gap-2 px-3 py-1.5 bg-black/50 backdrop-blur-md rounded-full border border-white/10 pointer-events-none">
             <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
             <span className="text-[10px] text-emerald-100 font-mono tracking-widest uppercase">Entity Active</span>
          </div>
        </div>

        {/* 右侧：聊天面板 */}
        <div className="relative w-full md:w-1/2 h-full flex flex-col bg-slate-950">
          <div className="relative z-10 flex items-center justify-between p-6 border-b border-white/10 bg-black/20 backdrop-blur-md shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border-2 border-emerald-500/50 overflow-hidden bg-slate-800 flex items-center justify-center">
                {imgUrl ? <img src={imgUrl} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '<span class=\"flex items-center justify-center w-full h-full\">🔬</span>'; }} /> : <Compass className="w-6 h-6 text-emerald-500" />}
              </div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">{String(node.en)}</h3>
                <p className="text-xs text-emerald-400 uppercase tracking-widest">{String(node.zh)}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"><X size={20} /></button>
          </div>

          <div className="relative z-10 flex-1 overflow-y-auto p-6 custom-scrollbar flex flex-col gap-6">
            {chatLog.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 fade-in duration-300`}>
                <div className={`max-w-[90%] md:max-w-[85%] p-4 rounded-2xl ${
                  msg.role === 'user' 
                    ? 'bg-emerald-600 text-white rounded-tr-sm shadow-md' 
                    : 'bg-slate-800/80 border border-white/10 text-slate-200 rounded-tl-sm backdrop-blur-md shadow-lg whitespace-pre-wrap'
                }`}>
                  {msg.content ? String(msg.content) : (msg.role === 'ai' && <span className="inline-block w-2 h-4 bg-emerald-400 animate-pulse"></span>)}
                </div>
              </div>
            ))}
            <div ref={endOfMessagesRef} />
          </div>

          <div className="relative z-10 p-5 bg-black/40 backdrop-blur-md border-t border-white/10 shrink-0">
            <div className="flex items-center bg-slate-900/80 border border-white/20 rounded-full px-2 py-1.5 shadow-inner">
              <input 
                type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} disabled={isTyping}
                placeholder={`Ask ${node.zh} anything...`}
                className="flex-1 bg-transparent border-none outline-none px-4 py-3 text-white placeholder-slate-500 disabled:opacity-50 w-full min-w-[200px] font-medium text-lg tracking-wide"
              />
              <button onClick={handleSendMessage} disabled={!inputValue.trim() || isTyping} className={`p-3 rounded-full flex items-center justify-center transition-all ${inputValue.trim() && !isTyping ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                <Send className="w-5 h-5 ml-0.5" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

// ==========================================
// ==========================================
// 游戏模式专用：双轨合成模态框 (Alchemy Synthesis Modal)
// ==========================================
const SynthesisModal = ({ nodeA, nodeB, onSuccess, onFail }) => {
  const [status, setStatus] = useState('synthesizing'); // 'synthesizing', 'success', 'failed'
  const [resultData, setResultData] = useState(null);
  
  useEffect(() => {
    let isMounted = true;
    const attemptSynthesis = async () => {
      // 1. 尝试查询本地配置表极速判定 (O(1)级响应)
      const localRecipe = checkLocalRecipe(nodeA.en, nodeB.en);
      if (localRecipe) {
        setTimeout(() => {
          if (isMounted) {
             setResultData({ zh: localRecipe.zh, en: localRecipe.en });
             setStatus('success');
             setTimeout(() => { if (isMounted) onSuccess({ zh: localRecipe.zh, en: localRecipe.en }); }, 1500); 
          }
        }, 800); // 模拟0.8秒量子震荡特效延迟
        return;
      }

      // 2. 本地不存在，调用 DeepSeek 作为大模型上帝判定 (O(N)级响应)
      try {
        const prompt = `玩家在合成游戏中试图将 "${nodeA.zh}(${nodeA.en})" 与 "${nodeB.zh}(${nodeB.en})" 进行结合。请根据真实的物理、化学、宇宙学或生物学规律判断它们能否发生反应或组合出新的科学概念。如果可以，返回严格的JSON: {"valid": true, "result_zh": "新概念中文", "result_en": "NewConceptEn"}。如果不符合常理，返回: {"valid": false, "reason": "全英文简短解释为什么不能组合"}`;
        const resp = await fetchJsonDeepSeek([{ role: "user", content: prompt }]);
        if (isMounted) {
          if (resp.valid) {
            setResultData({ zh: resp.result_zh, en: resp.result_en });
            setStatus('success');
            setTimeout(() => { if (isMounted) onSuccess({ zh: resp.result_zh, en: resp.result_en }); }, 1500);
          } else {
            setResultData({ reason: resp.reason || "Semantic collision detected. Fusion failed." });
            setStatus('failed');
          }
        }
      } catch (err) {
        if (isMounted) {
           setResultData({ reason: `Quantum API Error: ${err.message}` });
           setStatus('failed');
        }
      }
    };
    attemptSynthesis();
    return () => { isMounted = false; };
  }, [nodeA, nodeB, onSuccess]);

  return (
    <div className="absolute inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-500">
      <div className="relative flex flex-col items-center gap-8 w-full max-w-2xl px-6">
        
        {/* 顶部标题区 */}
        <div className="text-center">
          <h2 className="text-sm font-mono text-emerald-400 tracking-[0.5em] uppercase mb-2">Semantic Alchemy Engine</h2>
          <div className="flex items-center justify-center gap-6">
             <span className="text-3xl font-bold text-white drop-shadow-md">{String(nodeA.en)}</span>
             <PlusIcon className={`w-8 h-8 ${status === 'synthesizing' ? 'text-emerald-500 animate-spin' : 'text-slate-500'}`} />
             <span className="text-3xl font-bold text-white drop-shadow-md">{String(nodeB.en)}</span>
          </div>
        </div>

        {/* 反应堆视效区 */}
        <div className="relative w-64 h-64 flex items-center justify-center">
           <div className={`absolute inset-0 rounded-full border-2 border-dashed ${status === 'failed' ? 'border-red-500 animate-none' : 'border-emerald-500 animate-[spin_4s_linear_infinite]'}`}></div>
           <div className={`absolute inset-4 rounded-full border border-emerald-400/30 ${status === 'failed' ? 'border-red-400/30 animate-none' : 'animate-[spin_3s_linear_infinite_reverse]'}`}></div>
           
           {status === 'synthesizing' && (
             <div className="text-center animate-pulse flex flex-col items-center">
               <Zap className="w-10 h-10 text-emerald-400 mb-2" />
               <span className="text-xs font-mono text-emerald-400 tracking-widest">FUSING...</span>
             </div>
           )}

           {status === 'success' && resultData && (
             <div className="text-center animate-in zoom-in-50 fade-in duration-500 flex flex-col items-center">
                <span className="text-4xl font-black text-white drop-shadow-[0_0_20px_rgba(16,185,129,0.8)]">{String(resultData.en)}</span>
                <span className="text-emerald-300 font-bold mt-2">{String(resultData.zh)}</span>
             </div>
           )}

           {status === 'failed' && (
             <div className="text-center animate-in zoom-in-50 fade-in flex flex-col items-center">
                <XCircle className="w-12 h-12 text-red-500 mb-2 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                <span className="text-red-400 font-bold tracking-widest">COLLAPSE</span>
             </div>
           )}
        </div>

        {/* 失败详情与操作区 */}
        {status === 'failed' && (
          <div className="flex flex-col items-center gap-6 animate-in slide-in-from-bottom-4">
             <p className="text-slate-300 text-sm max-w-md text-center bg-red-950/30 p-4 rounded-xl border border-red-500/20">{resultData?.reason}</p>
             <button onClick={onFail} className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-full font-bold tracking-wider transition-colors border border-white/10">DISMISS</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReactiveModalBackground;
