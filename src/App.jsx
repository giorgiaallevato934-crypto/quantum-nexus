import React, { useState, useEffect, useRef, memo, useCallback } from 'react';
import { 
  Send, Search, Loader2, AlertTriangle, X, ZoomIn, ZoomOut, Maximize, 
  MousePointerClick, BookOpen, Eye, EyeOff, Compass, Sparkles, 
  Link2, MessageSquare, Check, Hexagon, Database, Droplets, Home, Terminal, Brain,
  Activity, Cpu, Globe, Layers, Shield, Rocket, Wifi, Command, Box, Telescope,
  HelpCircle, CheckCircle, XCircle, ShieldAlert, ListX, Network, Zap
} from 'lucide-react';
import { DEEPSEEK_API_KEY, USE_PROXY, PROXY_URL } from './config/constants.js';
import { ALCHEMY_RECIPES, checkLocalRecipe } from './data/recipes.js';
import { PREDEFINED_WIKIS } from './data/wikis.js';
import { PREDEFINED_GRAPHS } from './data/graphs.js';
import { imageCache, imageListeners, dictCache, wikiCache } from './utils/imageCache.js';
import RequestQueue from './utils/requestQueue.js';
import { getGithubAssetUrl } from './utils/helpers.js';
import { fetchJsonDeepSeek, triggerImageGen } from './utils/api.js';
import GraphNode from './components/GraphNode.jsx';
import InteractiveConceptGraph from './components/InteractiveConceptGraph.jsx';


Object.values(PREDEFINED_GRAPHS).forEach(rootsObj => {
  const roots = rootsObj.isSpatial ? rootsObj.nodes : rootsObj;
  roots.forEach(root => {
    const finalUrl = getGithubAssetUrl(root.en);
    imageCache.set(root.id, { status: 'done', url: finalUrl, errorMsg: '' });
    
    if (PREDEFINED_WIKIS[root.en]) {
      wikiCache.set(root.id, PREDEFINED_WIKIS[root.en]);
    }
    
    dictCache.set(root.id, {
      phonetic: `/${root.en.toLowerCase().replace(/[^a-z]/g, '')}/`, pos: 'n.',
      example_en: `The theoretical framework of ${root.en} remains a crucial subject.`, 
      example_zh: `${root.zh} 的理论框架依然是科学研究中的关键课题。`
    });
  });
});

const EXPLORE_TOPICS = [
  { id: '1', type: 'preset', icon: Telescope, label: '天体物理', prompt: '黑洞, 中子星, 戴森球' },
  { id: '2', type: 'preset', icon: Activity, label: '量子力学', prompt: '量子纠缠, 薛定谔的猫, 测不准原理' },
  { id: '3', type: 'preset', icon: Cpu, label: '神经科学', prompt: '突触, 多巴胺, 脑机接口' },
  { id: '4', type: 'preset', icon: Droplets, label: '深海生态', prompt: '热液喷口, 盲眼虾, 巨型乌贼' },
  { id: '5', type: 'preset', icon: Database, label: '人工智能', prompt: '神经网络, 深度学习, 图灵测试' },
  { id: '6', type: 'preset', icon: Rocket, label: '航天技术', prompt: '曲率引擎, 离子推进, 太空电梯' },
  { id: '7', type: 'preset', icon: Globe, label: '地球动力', prompt: '板块构造, 极光, 地磁翻转' },
  { id: '8', type: 'preset', icon: Layers, label: '尖端材料', prompt: '石墨烯, 超导体, 碳纳米管' },
  { id: '9', type: 'preset', icon: Shield, label: '密码防御', prompt: '非对称加密, 区块链, 恩尼格玛' },
  { id: '10', type: 'preset', icon: Hexagon, label: '人类起源', prompt: '苏美尔文明, 亚特兰蒂斯, 玛雅' },
  { id: '11', type: 'preset', icon: Wifi, label: '赛博控制', prompt: '仿生义体, 赛博空间, 技术奇点' },
  { id: '12', type: 'game_mode', icon: Zap, label: '游戏模式', prompt: 'GAMEMODE' },
];

// ==========================================
// 全局阻塞拦截式判定微游戏 (Loading Minigame)
// ==========================================
const QUIZ_BANK = [
  { type: 'tf', question: 'Sound can travel through a vacuum (真空).', options: ['True', 'False'], correct: 1, explanation: '声波需要介质传播，真空中没有物质介质。' },
  { type: 'mcq', question: 'What is the most abundant (含量最丰富的) element in the universe?', options: ['Oxygen (氧)', 'Carbon (碳)', 'Hydrogen (氢)', 'Helium (氦)'], correct: 2, explanation: '氢占据了宇宙可见质量的约 75%。' },
  { type: 'tf', question: 'Water expands (膨胀) when it freezes into ice.', options: ['True', 'False'], correct: 0, explanation: '水结冰时体积异常膨胀，这是冰能浮在水面的原因。' },
  { type: 'mcq', question: 'Which part of the brain is primarily responsible for balance (平衡)?', options: ['Cerebrum (大脑)', 'Cerebellum (小脑)', 'Brainstem (脑干)', 'Amygdala (杏仁核)'], correct: 1, explanation: '小脑（Cerebellum）负责协调随意运动与平衡。' },
  { type: 'tf', question: 'Light year (光年) is a unit of time.', options: ['True', 'False'], correct: 1, explanation: '光年是光行进一年的距离，是长度单位。' },
  { type: 'mcq', question: 'What powers a Dyson Sphere (戴森球) in theoretical astrophysics?', options: ['Black Holes (黑洞)', 'Nuclear Fission (核裂变)', 'A Star (恒星)', 'Dark Matter (暗物质)'], correct: 2, explanation: '戴森球用于完全包裹一颗恒星以捕获其全部能量。' },
  { type: 'tf', question: 'DNA stands for Deoxyribonucleic Acid (脱氧核糖核酸).', options: ['True', 'False'], correct: 0, explanation: 'DNA 的全称正是脱氧核糖核酸。' },
  { type: 'mcq', question: 'Which force keeps planets in orbit (轨道) around the Sun?', options: ['Electromagnetic (电磁力)', 'Strong Nuclear (强核力)', 'Gravity (引力)', 'Weak Nuclear (弱核力)'], correct: 2, explanation: '引力是大尺度宇宙中支配天体运行的主导力量。' },
  { type: 'mcq', question: 'What is the theoretical boundary of a black hole called?', options: ['Event Horizon (事件视界)', 'Singularity (奇点)', 'Ergosphere (能层)', 'Photon Sphere (光子球)'], correct: 0, explanation: '事件视界是黑洞的边界，任何物质都无法从中逃脱。' },
  { type: 'tf', question: 'Quantum entanglement (量子纠缠) allows information to be transmitted faster than light.', options: ['True', 'False'], correct: 1, explanation: '纠缠状态无法利用来传递有效信息，因此不违背相对论。' }
];

const LoadingMinigame = ({ isVisible, setShouldBlockTransition, setScore, setWrongQuestions, onClose }) => {
  const [quizList, setQuizList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    const shuffled = [...QUIZ_BANK].sort(() => Math.random() - 0.5);
    setQuizList(shuffled);
  }, []);

  const currentQuiz = quizList[currentIndex];

  const handleSelect = (index) => {
    if (showResult || !currentQuiz) return;
    setSelected(index);
    setShowResult(true);
    setShouldBlockTransition(true); 

    if (index === currentQuiz.correct) {
      setScore(prev => ({ ...prev, correct: prev.correct + 1 }));
    } else {
      setScore(prev => ({ ...prev, wrong: prev.wrong + 1 }));
      setWrongQuestions(prev => {
        if (!prev.find(q => q.question === currentQuiz.question)) return [...prev, currentQuiz];
        return prev;
      });
    }

    setTimeout(() => {
      setShouldBlockTransition(false);
      setShowResult(false);
      setSelected(null);
      setCurrentIndex(prev => (prev + 1) % quizList.length);
    }, 3500);
  };

  if (!currentQuiz) return null;

  return (
    <div className={`absolute inset-0 z-[250] flex items-center justify-center p-4 transition-opacity duration-200 ${isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl z-0" />
      
      <div className="relative z-10 w-full max-w-xl flex flex-col items-center gap-8 animate-in fade-in zoom-in-[0.99] duration-500">
        <div className="flex flex-col items-center gap-2">
          <div className="relative flex items-center justify-center w-16 h-16">
            <div className="absolute inset-0 border-2 border-slate-700 rounded-full"></div>
            <div className="w-full h-full rounded-full border-t-2 border-emerald-400 animate-spin"></div>
            <Compass className="absolute text-emerald-400 w-6 h-6" strokeWidth={2} />
          </div>
          <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Quantum Network Loading...</span>
        </div>

        <div className="w-full bg-slate-950 border border-white/[0.08] rounded-3xl p-6 md:p-8 shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex flex-col gap-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-blue-400" />
              <span className="text-xs font-bold tracking-widest text-blue-400 uppercase">Fact Check Protocol</span>
            </div>
            <button onClick={onClose} className="p-1.5 bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-full transition-colors border border-transparent hover:border-red-500/30" title="Force Close">
              <X size={18} />
            </button>
          </div>
          
          <h2 className="text-xl md:text-2xl font-semibold text-white leading-tight">
            {currentQuiz.question}
          </h2>

          <div className={`grid gap-3 ${currentQuiz.type === 'tf' ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2'}`}>
            {currentQuiz.options.map((opt, idx) => {
              let btnClass = "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700";
              let icon = null;

              if (showResult) {
                if (idx === currentQuiz.correct) {
                  btnClass = "bg-emerald-900/50 border-emerald-500 text-emerald-300";
                  icon = <CheckCircle className="w-4 h-4 ml-auto" />;
                } else if (idx === selected) {
                  btnClass = "bg-red-900/50 border-red-500 text-red-300";
                  icon = <XCircle className="w-4 h-4 ml-auto" />;
                } else {
                  btnClass = "bg-slate-800/50 border-slate-800 text-slate-500 opacity-50";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(idx)}
                  disabled={showResult}
                  className={`flex items-center justify-between px-5 py-3.5 border rounded-xl font-medium transition-all duration-300 ${btnClass}`}
                >
                  <span>{opt}</span>
                  {icon}
                </button>
              );
            })}
          </div>

          {showResult && (
            <div className="mt-2 p-4 bg-slate-950 rounded-xl border border-white/5 animate-in slide-in-from-top-2 fade-in">
              <p className="text-sm text-slate-300 leading-relaxed">
                <span className="font-bold text-white">解析：</span>{currentQuiz.explanation}
              </p>
              <div className="w-full h-1 bg-slate-800 mt-4 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 animate-[shrink_3.5s_linear_forwards]" />
              </div>
            </div>
          )}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html:`
        @keyframes shrink { from { width: 100%; } to { width: 0%; } }
      `}}/>
    </div>
  );
};

// ==========================================
// 混合视觉渲染引擎 (Hybrid Visual Components)
// ==========================================
const ParallaxImage = memo(({ url, alt }) => {
  const containerRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - left) / width - 0.5;
    const y = (e.clientY - top) / height - 0.5;
    setTilt({ x: y * -20, y: x * 20 });
  };

  return (
    <div ref={containerRef} onMouseMove={handleMouseMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })} className="absolute inset-0 w-full h-full overflow-hidden pointer-events-auto" style={{ perspective: '1000px' }}>
      <div className="absolute inset-[-10%] w-[120%] h-[120%] transition-transform duration-300 ease-out" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.05)` }}>
        <img src={url} alt={alt} className="w-full h-full object-cover opacity-80" onError={(e) => { e.target.style.display = 'none'; }} />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-10" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-40 z-10 pointer-events-none" />
      </div>
    </div>
  );
});

const CodeTerminal = memo(({ concept }) => {
  const [lines, setLines] = useState([]);
  useEffect(() => {
    let isMounted = true;
    const chars = "0101010189ABCDEF!@#$%^&*()_+";
    const interval = setInterval(() => {
      if (isMounted) {
        let str = ""; for (let i = 0; i < 40; i++) str += chars[Math.floor(Math.random() * chars.length)];
        setLines(prev => [...prev.slice(-15), `[SYS.PARSE] > ${str} ... OK`]);
      }
    }, 120);
    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full bg-slate-950 flex flex-col justify-end p-6 overflow-hidden z-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-900/30 via-slate-950 to-slate-950 z-0"></div>
      <div className="relative z-10 flex flex-col gap-1.5 opacity-60 font-mono text-[10px] text-emerald-500 pointer-events-none">
        {lines.map((l, i) => <div key={i} className="animate-in fade-in slide-in-from-bottom-1 truncate">{l}</div>)}
      </div>
      <div className="relative z-10 mt-4 text-emerald-400 font-mono text-xs border-t border-emerald-500/30 pt-2 pointer-events-none">
        <Terminal className="inline w-3 h-3 mr-2 mb-0.5" />ANALYZING_CORE_DATA: {concept.toUpperCase()}
      </div>
    </div>
  );
});

const ParticleField = memo(() => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let particles = [];
    const resize = () => { canvas.width = canvas.parentElement.clientWidth; canvas.height = canvas.parentElement.clientHeight; };
    window.addEventListener('resize', resize); resize();

    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5,
        radius: Math.random() * 2 + 0.5, color: `rgba(52, 211, 153, ${Math.random() * 0.5 + 0.2})`
      });
    }

    const animate = () => {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.3)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p, index) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1; if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill();
        for (let j = index + 1; j < particles.length; j++) {
          const dist = Math.sqrt((p.x - particles[j].x)**2 + (p.y - particles[j].y)**2);
          if (dist < 80) {
            ctx.beginPath(); ctx.strokeStyle = `rgba(52, 211, 153, ${0.2 - dist/400})`; ctx.lineWidth = 0.5;
            ctx.moveTo(p.x, p.y); ctx.lineTo(particles[j].x, particles[j].y); ctx.stroke();
          }
        }
      });
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(animationId); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 bg-slate-950 pointer-events-none" />;
});

// 图片已禁用 - 返回纯色背景
const HybridVisualRenderer = memo(({ node, imgUrl, imgState }) => {
  // 只接收 props，不自己订阅状态，避免循环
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

  if (imgUrl) {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img 
          src={imgUrl} 
          alt={node?.en} 
          className="w-full h-full object-cover opacity-90"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-10" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-0 bg-slate-900">
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-900/40 via-transparent to-transparent"></div>
    </div>
  );
});

// ==========================================
// 详情页 - 按需生成教学记忆卡片
// ==========================================
const CorruptedDataView = memo(() => {
  const [glitchText, setGlitchText] = useState('');
  
  useEffect(() => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*";
    const interval = setInterval(() => {
      let str = "";
      for(let i=0; i<150; i++) str += chars[Math.floor(Math.random() * chars.length)];
      setGlitchText(str);
    }, 80);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full py-4 px-2">
      <div className="relative overflow-hidden w-full p-8 rounded-2xl border border-red-500/30 bg-red-950/20 backdrop-blur-md shadow-[0_0_30px_rgba(239,68,68,0.2)]">
        <div className="absolute inset-0 opacity-10 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,#f87171_2px,#f87171_4px)] pointer-events-none"></div>
        <ShieldAlert className="w-12 h-12 text-red-500/80 mx-auto mb-4 animate-[pulse_1s_infinite]" strokeWidth={1.5} />
        <h3 className="text-red-400 font-mono text-center font-bold tracking-[0.4em] mb-4 text-xl" style={{ animation: 'text-glitch 0.3s infinite' }}>DATA CORRUPTED</h3>
        <p className="text-red-500/60 font-mono text-xs text-justify break-all leading-relaxed h-24 overflow-hidden mix-blend-screen opacity-80">
          {glitchText}
        </p>
        <div className="absolute bottom-0 left-0 w-full h-1 bg-red-500/50 animate-[pulse_2s_infinite]"></div>
      </div>
    </div>
  );
});

const ModalVocabularySlot = memo(({ node, onLoadingChange }) => {
  const [activeTab, setActiveTab] = useState('dict'); 
  const [dictData, setDictData] = useState(dictCache.get(node.id) || null);
  const [dictLoading, setDictLoading] = useState(!dictCache.has(node.id));
  const [wikiData, setWikiData] = useState(wikiCache.get(node.id) || "");
  const [wikiLoading, setWikiLoading] = useState(!wikiCache.has(node.id));

  useEffect(() => {
    if (onLoadingChange) onLoadingChange(dictLoading || wikiLoading);
  }, [dictLoading, wikiLoading, onLoadingChange]);

  useEffect(() => {
    if (dictData) return;
    let isMounted = true;
    const fetchDictionaryData = async () => {
      try {
        const prompt = `You are an English Teacher. Provide a dictionary entry for "${node.en}" (${node.zh}). Return ONLY a JSON object: {"phonetic": "/[IPA symbol]/", "pos": "[part of speech]", "example_en": "[One short scientific sentence]", "example_zh": "[Chinese translation]"}`;
        const data = await fetchJsonDeepSeek([{ role: "user", content: prompt }]);
        dictCache.set(node.id, data);
        if (isMounted) { setDictData(data); setDictLoading(false); }
      } catch {
        if (isMounted) { setDictData({ example_en: "Failed to load data.", example_zh: "数据加载失败。" }); setDictLoading(false); }
      }
    };
    fetchDictionaryData();
    return () => { isMounted = false; };
  }, [node.id, node.en, node.zh, dictData]);

  useEffect(() => {
    if (!wikiCache.has(node.id)) {
      if (PREDEFINED_WIKIS[node.en]) {
        wikiCache.set(node.id, PREDEFINED_WIKIS[node.en]);
        setWikiData(PREDEFINED_WIKIS[node.en]);
        setWikiLoading(false);
        return; 
      }

      let isMounted = true;
      setWikiLoading(true);
      setWikiData(""); 
      const fetchWikiStream = async () => {
        try {
          const response = await fetch("https://api.deepseek.com/chat/completions", {
            method: "POST", headers: { "Authorization": `Bearer ${DEEPSEEK_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "deepseek-chat", stream: true, max_tokens: 100, temperature: 0.3, 
              messages: [{ role: "system", content: "请直接输出230字以内的客观科普文案，解释该概念的科学定义或核心原理。要求内容完整、有深度，但绝对不能超过230个字。" }, { role: "user", content: `目标：${node.zh} (${node.en})` }]
            })
          });
          
          if (!response.ok) {
            const errText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errText}`);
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
                  if (data.choices?.[0]?.delta?.content) {
                    if (isMounted && wikiLoading) setWikiLoading(false); 
                    fullText += data.choices[0].delta.content;
                    if (isMounted) setWikiData(fullText);
                  }
                } catch { /* no-op */ }
              }
            }
          }
          wikiCache.set(node.id, fullText);
          if (isMounted) setWikiLoading(false);
        } catch (err) {
          if (isMounted) { setWikiData(`科普模块连接异常: ${err.message}`); setWikiLoading(false); }
          console.error('[DeepSeek Wiki]', err.message);
        }
      };
      fetchWikiStream();
      return () => { isMounted = false; };
    }
  }, [node.id, node.en, node.zh, wikiLoading]);

  if (node.isSynthesized) {
    return <CorruptedDataView />;
  }

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 w-full h-full">
      <div className="flex items-center gap-2 mb-1 p-1 bg-black/40 rounded-xl border border-white/10 w-fit shrink-0">
        <button onClick={() => setActiveTab('dict')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wider transition-all ${activeTab === 'dict' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>
          <BookOpen className="w-3.5 h-3.5" /> DICT
        </button>
        <button onClick={() => setActiveTab('wiki')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wider transition-all ${activeTab === 'wiki' ? 'bg-emerald-800 text-emerald-100 shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>
          <Sparkles className="w-3.5 h-3.5" /> WIKI
        </button>
      </div>

      {activeTab === 'dict' ? (
        dictLoading ? (
          <div className="flex items-center gap-3 text-slate-400 p-4"><Loader2 className="w-5 h-5 animate-spin" /><span className="text-xs font-semibold tracking-widest uppercase">Fetching Dictionary...</span></div>
        ) : dictData && (
          <div className="flex flex-col gap-4 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
              {dictData.phonetic && <div className="flex items-center gap-1.5 text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20"><span className="font-mono text-sm tracking-wide">{String(dictData.phonetic)}</span></div>}
              {dictData.pos && <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700">{String(dictData.pos)}</span>}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-lg sm:text-xl text-white font-medium leading-relaxed tracking-tight drop-shadow-md">{String(dictData.example_en)}</p>
              <p className="text-sm sm:text-base text-slate-400 tracking-tight drop-shadow-md">{String(dictData.example_zh)}</p>
            </div>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-2 animate-in fade-in duration-300 pt-2">
          {wikiLoading && wikiData === "" ? (
            <div className="flex items-center gap-3 text-emerald-400 p-2"><Loader2 className="w-5 h-5 animate-spin" /><span className="text-xs font-semibold tracking-widest uppercase">Consulting Knowledge Base...</span></div>
          ) : (
            <p className="text-base sm:text-lg text-slate-200 font-medium leading-relaxed tracking-wide drop-shadow-md">
              {String(wikiData)}{wikiLoading && <span className="inline-block w-1.5 h-4 ml-1 bg-emerald-400 animate-pulse align-middle"></span>}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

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
    <div className="absolute inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in zoom-in-[0.99] duration-500">
      <div className={`relative w-full max-w-lg bg-slate-950 border ${errorShake ? 'border-red-500' : 'border-white/[0.08]'} rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] p-8 flex flex-col gap-6 ${errorShake ? 'animate-[shake_0.5s_ease-in-out]' : 'animate-in zoom-in-[0.99] duration-500'}`}>
        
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
              } catch { /* no-op */ }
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
            } catch { /* no-op */ }
          }
        }
      }
    } catch (err) {
      setChatLog(prev => { const n = [...prev]; n[n.length-1].content=`连接断开: ${err.message}`; return n;});
      console.error('[DeepSeek Chat]', err.message);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="absolute inset-0 z-[200] flex items-center justify-center p-4 md:p-8 bg-black/90 backdrop-blur-xl animate-in fade-in zoom-in-[0.99] duration-500">
      <div className="relative w-full max-w-6xl bg-slate-950 border border-white/[0.08] rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row h-[85vh] md:h-[75vh]">
        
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
                {imgUrl ? <img src={imgUrl} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '<span class="flex items-center justify-center w-full h-full">🔬</span>'; }} /> : <Compass className="w-6 h-6 text-emerald-500" />}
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
const SynthesisModal = ({ nodeA, nodeB, onSuccess, onFail, activeLaws }) => {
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
        let prompt = `玩家在合成游戏中试图将 "${nodeA.zh}(${nodeA.en})" 与 "${nodeB.zh}(${nodeB.en})" 进行结合。请根据真实的物理、化学、宇宙学或生物学规律判断它们能否发生反应或组合出新的科学概念。如果可以，返回严格的JSON: {"valid": true, "result_zh": "新概念中文", "result_en": "NewConceptEn"}。如果不符合常理，返回: {"valid": false, "reason": "全英文简短解释为什么不能组合"}`;
        if (activeLaws.some(l => l.id === 'occams_razor')) {
          prompt += '\n\n【当前宇宙定律：奥卡姆剃刀】请严格判定，只有当两个概念存在直接、明确且被学术界公认的关联时才能返回 valid: true，否则必须返回 valid: false。';
        }
        if (activeLaws.some(l => l.id === 'bell')) {
          prompt += '\n\n【当前宇宙定律：贝尔不等式】请放宽判定标准，鼓励跨学科、跨领域的创造性联想。即使关联不那么直接，只要存在科学隐喻或哲学上的联系，也可以返回 valid: true。';
        }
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
  }, [nodeA, nodeB, onSuccess, activeLaws]);

  return (
    <div className="absolute inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in zoom-in-[0.99] duration-500">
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
const PlusIcon = (props) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12 5v14M5 12h14"/></svg>;

// ==========================================
// Phase 2: 熵增轮盘 — 宇宙定律卡池
// ==========================================
const LAW_DECK = [
  { id: 'uncertainty', name: '测不准原理', nameEn: 'Uncertainty Principle', desc: '接下来 3 个新节点的坐标完全随机，但尺寸 ×1.25', strategy: '放弃精细布局，拥抱混沌', rarity: 'rare', color: 'from-purple-500 to-pink-500' },
  { id: 'entropy2', name: '熵增第二定律', nameEn: 'Second Law', desc: '你拥有的节点越多，每次合成的 Entropy 成本越高（节点总数 × 0.8）', strategy: '加速扩张，以量取胜', rarity: 'epic', color: 'from-red-500 to-orange-500' },
  { id: 'bell', name: '贝尔不等式', nameEn: 'Bell Inequality', desc: '跨领域合成的 AI 判定大幅放宽，且合成失败时的 Entropy 惩罚减半', strategy: '大胆桥接，all-in 跨界', rarity: 'rare', color: 'from-blue-500 to-cyan-500' },
  { id: 'occams_razor', name: '奥卡姆剃刀', nameEn: "Occam's Razor", desc: 'AI 判定阈值提高（只允许直接关联），但成功后 Entropy 代价减半', strategy: '精打细算，少即是多', rarity: 'epic', color: 'from-emerald-500 to-teal-500' },
  { id: 'observer', name: '观察者效应', nameEn: 'Observer Effect', desc: '玩家每点击一个节点，该节点立即"坍缩"——尺寸缩小 10%', strategy: '用内阁 Buff 抵消 shrink', rarity: 'legendary', color: 'from-amber-500 to-yellow-500' },
  { id: 'heat_death_notice', name: '热寂预告', nameEn: 'Heat Death Notice', desc: 'Entropy 增长速度 ×2，但胜利条件降低为 2 个隐藏配方', strategy: '速攻流，抢在 100% 前胜利', rarity: 'legendary', color: 'from-rose-600 to-red-600' },
];

// ==========================================
// Phase 4: 终局与遗产 — 隐藏配方与终局
// ==========================================
const LEGENDARY_RECIPE_POOL = [
  { id: 'quantum_gravity', zh: '量子引力', en: 'Quantum Gravity', hint: '黑洞 + 引力波', guide: ['水+土→泥', '泥+碳→细菌', '细菌+细菌→细胞', '细胞+闪电→神经元', '神经元+神经元→大脑', '大脑+计算机→人工智能', '人工智能+人工智能→技术奇点', '土+土→山脉', '山脉+山脉→行星', '行星+行星→恒星系', '恒星系+恒星系→星系', '星系+星系→宇宙', '行星+火→恒星', '恒星+质量→超新星', '超新星+超新星→黑洞', '超新星+引力→中子星', '黑洞+黑洞→引力波', '黑洞+引力波→量子引力'] },
  { id: 'neural_lattice', zh: '神经织网', en: 'Neural Lattice', hint: '脑机接口 + 量子计算机', guide: ['水+土→泥', '泥+碳→细菌', '细菌+细菌→细胞', '细胞+闪电→神经元', '神经元+神经元→大脑', '大脑+计算机→人工智能', '人工智能+机器→机器人', '人工智能+互联网→深度学习', '神经元+计算机→脑机接口', '人工智能+计算机→大语言模型', '大语言模型+计算机→量子计算机', '脑机接口+量子计算机→神经织网'] },
  { id: 'consciousness_upload', zh: '意识上传', en: 'Consciousness Upload', hint: '深度学习 + 多巴胺', guide: ['水+土→泥', '泥+碳→细菌', '细菌+细菌→细胞', '细胞+闪电→神经元', '神经元+神经元→大脑', '大脑+计算机→人工智能', '人工智能+互联网→深度学习', '神经元+神经元→多巴胺', '深度学习+多巴胺→意识上传'] },
  { id: 'dyson_consciousness', zh: '戴森意识', en: 'Dyson Consciousness', hint: '戴森球 + 技术奇点', guide: ['水+土→泥', '泥+碳→细菌', '细菌+水→浮游生物', '浮游生物+土→植物', '植物+时间→树木', '树木+树木→森林', '土+土→山脉', '山脉+山脉→行星', '行星+行星→恒星系', '行星+火→恒星', '恒星+恒星→星系', '机器+文明→戴森球', '大脑+计算机→人工智能', '人工智能+人工智能→技术奇点', '戴森球+技术奇点→戴森意识'] },
  { id: 'spacetime_fold', zh: '时空褶皱', en: 'Spacetime Fold', hint: '曲率引擎 + 板块构造', guide: ['水+土→泥', '泥+碳→细菌', '细菌+细菌→细胞', '细胞+闪电→神经元', '神经元+神经元→大脑', '大脑+语言→文化', '人+土→农业', '农业+文化→文明', '人+石→工具', '工具+工具→机器', '机器+鸟→飞机', '飞机+太空→宇宙飞船', '宇宙飞船+光速→曲率引擎', '土+机器→板块构造', '曲率引擎+板块构造→时空褶皱'] },
];

const EndgameModal = ({ result, stats, unlockedLegacy, onRestart }) => {
  const isVictory = result === 'victory';
  return (
    <div className="absolute inset-0 z-[400] flex items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in zoom-in-[0.99] duration-500">
      <div className="relative w-full max-w-lg px-6">
        <div className={`relative bg-slate-900 border-2 rounded-3xl p-10 shadow-[0_0_80px_rgba(0,0,0,0.8)] flex flex-col items-center text-center overflow-hidden ${isVictory ? 'border-amber-400' : 'border-slate-600'}`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${isVictory ? 'from-amber-500/10 to-purple-500/10' : 'from-slate-700/20 to-slate-900/20'}`} />
          
          <div className="relative z-10 flex flex-col items-center gap-6">
            <div className={`text-6xl ${isVictory ? 'animate-bounce' : ''}`}>{isVictory ? '👑' : '❄️'}</div>
            <h2 className={`text-3xl font-black tracking-tight ${isVictory ? 'text-amber-300' : 'text-slate-300'}`}>
              {isVictory ? '大统一理论激活' : '宇宙热寂'}
            </h2>
            <p className="text-slate-400 text-sm">{isVictory ? '你成功在熵增吞噬一切前炼成了 3 个隐藏配方。' : 'Entropy 达到 100%，一切连接归于沉寂。'}</p>
            
            <div className="w-full bg-slate-950/50 rounded-2xl p-5 border border-white/5 flex flex-col gap-3 text-left">
              <div className="flex justify-between text-sm"><span className="text-slate-500">节点总数</span><span className="text-white font-bold">{stats.nodes}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">炼金尝试</span><span className="text-white font-bold">{stats.attempts}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">成功炼金</span><span className="text-emerald-400 font-bold">{stats.success}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">终局熵值</span><span className="text-red-400 font-bold">{stats.entropy}%</span></div>
              <div className="h-px bg-white/10 my-1" />
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">保留遗产</span>
                <span className="text-amber-300 font-bold">{unlockedLegacy ? unlockedLegacy.zh : '无'}</span>
              </div>
            </div>
            
            <button onClick={onRestart} className="px-10 py-3 bg-white text-slate-900 font-bold tracking-widest uppercase rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.2)]">
              {isVictory ? '再 来 一 局' : '重 新 开 始'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EntropyLawModal = ({ law, onAccept }) => {
  return (
    <div className="absolute inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-xl animate-in fade-in zoom-in-[0.99] duration-500">
      <div className="relative w-full max-w-md px-6">
        <div className={`relative bg-slate-900 border-2 rounded-2xl p-8 shadow-[0_10px_30px_rgba(0,0,0,0.5)] animate-in zoom-in-[0.99] duration-500 flex flex-col items-center gap-6 text-center overflow-hidden border-white/[0.08]`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${law.color} opacity-10`} />
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${law.color}" />
          <div className="relative z-10 w-full">
            <div className="text-xs font-mono text-slate-400 tracking-[0.3em] uppercase mb-2">Entropy Observation</div>
            <h2 className="text-3xl font-black text-white mb-1">{law.name}</h2>
            <p className="text-sm font-bold text-slate-300 uppercase tracking-widest mb-6">{law.nameEn}</p>
            
            <div className="bg-slate-950/50 border border-white/10 rounded-xl p-5 mb-4">
              <p className="text-slate-200 leading-relaxed text-sm">{law.desc}</p>
            </div>
            
            <div className="text-xs text-slate-500 mb-8">
              <span className="text-slate-400 font-bold">策略应对：</span>{law.strategy}
            </div>
            
            <button onClick={onAccept} className="px-10 py-3 bg-white text-slate-900 font-bold tracking-widest uppercase rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]">
              接 受
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// Phase 3: 思维内阁 — Mind Cabinet
// ==========================================
const buildRelationMap = () => {
  const map = new Map();
  const addRelation = (a, b) => {
    if (!map.has(a)) map.set(a, new Set());
    if (!map.has(b)) map.set(b, new Set());
    map.get(a).add(b);
    map.get(b).add(a);
  };
  Object.values(PREDEFINED_GRAPHS).forEach(topic => {
    const nodes = topic.isSpatial ? topic.nodes : (Array.isArray(topic) ? topic : []);
    const allEns = nodes.map(n => n.en).filter(Boolean);
    for (let i = 0; i < allEns.length; i++) {
      for (let j = i + 1; j < allEns.length; j++) {
        addRelation(allEns[i], allEns[j]);
      }
    }
    nodes.forEach(n => {
      if (n.children) {
        n.children.forEach(c => {
          if (c.en && n.en) addRelation(c.en, n.en);
        });
      }
    });
  });
  return map;
};

const generateGhostName = async (a, b) => {
  const prompt = `以下两个概念在思维内阁中相邻，产生了学术共鸣：\n概念 A：${a.zh} (${a.en})\n概念 B：${b.zh} (${b.en})\n\n请为它们共鸣产生的"幽灵节点"起一个诗意且带科学梗的中文名和英文名。\n返回严格 JSON：{"zh": "中文名(不超过6个字)", "en": "EnglishName(不超过3个词)"}`;
  try {
    const resp = await fetchJsonDeepSeek([{ role: "user", content: prompt }]);
    return { zh: resp.zh || '学术共鸣', en: resp.en || 'Resonance' };
  } catch {
    return { zh: '学术共鸣', en: 'Resonance' };
  }
};

const MindCabinet = ({ isOpen, onClose, cabinet, onDrop, onRemove, synergyGhosts }) => {
  if (!isOpen) return null;
  return (
    <div className="absolute top-0 left-0 z-[120] w-[24rem] md:w-[28rem] h-auto max-h-screen bg-slate-950/90 backdrop-blur-2xl border-r border-white/[0.08] shadow-[0_10px_30px_rgba(0,0,0,0.5)] animate-in slide-in-from-left duration-300 flex flex-col rounded-br-3xl">
      <div className="flex-none flex items-center justify-between p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Brain className="w-7 h-7 text-purple-400" />
          <h3 className="text-white font-bold text-xl tracking-widest">MIND CABINET</h3>
        </div>
        <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-300 transition-colors"><X size={22} /></button>
      </div>
      <div className="p-6 flex-1 min-h-0 overflow-y-auto">
        <p className="text-sm text-slate-400 mb-5 tracking-wider">拖拽节点进入网格，点击移除。只有炼成节点可放入。</p>
        <div className="grid grid-cols-6 gap-3">
          {cabinet.map((node, idx) => (
            <div
              key={idx}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, idx)}
              onClick={() => onRemove(idx)}
              className={`aspect-square rounded-xl border-2 flex items-center justify-center cursor-pointer transition-all select-none ${node ? 'bg-purple-500/20 border-purple-400 text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.25)]' : 'bg-slate-900/50 border-slate-700 border-dashed text-slate-600'}`}
              title={node ? `点击移除 ${node.zh}` : '拖入节点'}
            >
              {node ? (
                <span className="text-sm font-bold text-center leading-tight px-1 line-clamp-2">{node.zh}</span>
              ) : (
                <span className="text-lg">+</span>
              )}
            </div>
          ))}
        </div>
      </div>
      {synergyGhosts.length > 0 && (
        <div className="flex-none p-6 border-t border-white/10 bg-slate-900/50">
          <p className="text-sm text-amber-400 mb-4 tracking-wider font-bold flex items-center gap-2"><Sparkles size={16}/> SYNERGY GHOSTS</p>
          <div className="flex flex-wrap gap-3">
            {synergyGhosts.map((ghost) => (
              <div
                key={ghost.id}
                draggable
                onDragStart={(e) => { e.dataTransfer.setData('application/json', JSON.stringify(ghost)); e.dataTransfer.effectAllowed = 'copy'; }}
                className="px-4 py-2 bg-amber-500/10 border border-amber-400/40 text-amber-200 rounded-full text-sm font-bold cursor-move animate-pulse"
                title={`临时素材：${ghost.zh}。拖入炼金台使用一次后消失。`}
              >
                {ghost.zh}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 主应用架构
// ==========================================
const SpotlightGuide = ({ step, onSkip }) => {
  const steps = [
    { text: '坐标系中的圆形就是节点。试着拖拽任意一个节点到屏幕底部的炼金术台。' },
    { text: '很好！再拖拽另一个节点放入空槽位。' },
    { text: '素材已就位，点击 ⚡ 按钮开始炼金合成！' },
    { text: '合成成功！现在点击左上角的 🔮 按钮打开思维内阁。' },
    { text: '把刚合成的节点拖入内阁网格中，相邻节点可能产生共鸣。' },
    { text: '注意右上角的 Entropy，在达到 100% 前解锁 3 个隐藏配方即可胜利！' },
  ];
  if (step < 0 || step >= steps.length) return null;
  return (
    <>
      <div className="fixed inset-0 z-[490] bg-black/60 pointer-events-none" />
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[510] w-full max-w-lg px-6 pointer-events-auto">
        <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-6 shadow-[0_0_40px_rgba(16,185,129,0.3)] text-center animate-in fade-in slide-in-from-bottom-4">
          <p className="text-white text-lg font-medium mb-4 leading-relaxed">{steps[step].text}</p>
          <button onClick={onSkip} className="text-sm text-slate-400 hover:text-white underline">跳过引导</button>
        </div>
      </div>
    </>
  );
};

export default function App() {
  const [inputText, setInputText] = useState('');
  
  const [aiThinkingState, setAiThinkingState] = useState({ isThinking: false, isTransitioning: false, mode: 'init', targetName: '', targetId: null }); 
  const [systemAlert, setSystemAlert] = useState(null);
  
  const [conceptDataObj, setConceptDataObj] = useState(null); 
  const [chatHistory, setChatHistory] = useState([]); 
  
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);
  const [showModalUI, setShowModalUI] = useState(true); 
  
  const [chattingNode, setChattingNode] = useState(null);


  const [hasStartedExploring, setHasStartedExploring] = useState(false);
  const [isGameMode, setIsGameMode] = useState(false);
  const [titleBase, setTitleBase] = useState("QUANTUM NEXUS_");



  const [synthNodes, setSynthNodes] = useState(null);


  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const [wrongQuestions, setWrongQuestions] = useState([]);
  const [showWrongQuestions, setShowWrongQuestions] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(-1);
  
  const [entropy, setEntropy] = useState(0); 
  const [isLinkMode, setIsLinkMode] = useState(false);
  const [permanentLinks, setPermanentLinks] = useState([]);
  const [, setLinkedNodes] = useState([]);

  const [, setCardDataLoading] = useState(false);
  const [, setCardImageLoading] = useState(false);
  const [blockTransition, setBlockTransition] = useState(false);
  
  const [forceHideQuiz, setForceHideQuiz] = useState(false);

  // Phase 1: 炼金术台状态
  const [alchemySlots, setAlchemySlots] = useState([null, null]);
  const [isBenchExpanded, setIsBenchExpanded] = useState(true);

  // Phase 2: 熵增轮盘状态
  const [activeLaws, setActiveLaws] = useState([]);
  const [pendingLaw, setPendingLaw] = useState(null);
  const [drawnLawIds, setDrawnLawIds] = useState([]);
  const [triggeredThresholds, setTriggeredThresholds] = useState(new Set());

  // Phase 3: 思维内阁状态
  const [cabinet, setCabinet] = useState(Array(24).fill(null));
  const [showCabinet, setShowCabinet] = useState(false);
  const [showLawDetail, setShowLawDetail] = useState(false);
  const [showWinGuide, setShowWinGuide] = useState(false);
  const [synergyGhosts, setSynergyGhosts] = useState([]);
  const ghostCacheRef = useRef(new Map());
  const pendingSynergyRef = useRef(new Set());

  // Phase 4: 终局与遗产
  const [runTargets, setRunTargets] = useState([]);
  const [unlockedTargets, setUnlockedTargets] = useState([]);
  const [gameResult, setGameResult] = useState(null);
  const [thisRunLegacy, setThisRunLegacy] = useState(null);
  const [totalSynthAttempts, setTotalSynthAttempts] = useState(0);
  const [successfulSynths, setSuccessfulSynths] = useState(0);
  const [legacyPool, setLegacyPool] = useState(() => {
    try {
      const saved = localStorage.getItem('quantum_nexus_legacy');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [lawCounters, setLawCounters] = useState({});

  const inputRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    setOnboardingStep(-1);
  }, [isGameMode]);

  const finishOnboarding = () => {
    localStorage.setItem('quantum_nexus_guide_v2', '1');
    setOnboardingStep(-1);
  };

  useEffect(() => {
    if (onboardingStep >= 0 && !isBenchExpanded) setIsBenchExpanded(true);
  }, [onboardingStep, isBenchExpanded]);

  useEffect(() => {
    const tryPlay = () => { if (videoRef.current) videoRef.current.play().catch(() => {}); };
    tryPlay();
    const t = setTimeout(tryPlay, 500);
    return () => clearTimeout(t);
  }, []);

  // Simplified loading overlay trigger
  const showQuizOverlay = (aiThinkingState.isThinking || blockTransition) && !forceHideQuiz;

  const handleCardDataLoading = useCallback((isLoading) => setCardDataLoading(isLoading), []);




  useEffect(() => {
    if (!selectedNodeDetails) {
      setCardImageLoading(false);
      return;
    }
    const nodeId = selectedNodeDetails.id;
    const checkLoading = () => {
       const state = imageCache.get(nodeId);
       setCardImageLoading(prev => {
         const newValue = state?.status === 'loading';
         // 只有当值真正改变时才更新，防止无限循环
         return prev === newValue ? prev : newValue;
       });
    };
    checkLoading();
    const handler = () => checkLoading();
    if (!imageListeners.has(nodeId)) imageListeners.set(nodeId, new Set());
    imageListeners.get(nodeId).add(handler);
    return () => imageListeners.get(nodeId)?.delete(handler);
  }, [selectedNodeDetails]);

  const handleNodeClick = useCallback((node) => {
    if (isLinkMode) return;
    if (gameResult) return; // 终局冻结
    if (isGameMode && activeLaws.some(l => l.id === 'observer')) {
      setConceptDataObj(prev => {
        const arr = Array.isArray(prev) ? prev : (prev?.nodes || []);
        const next = arr.map(n => n.id === node.id ? { ...n, size: Math.max(40, (n.size || 100) * 0.9) } : n);
        return Array.isArray(prev) ? next : { ...prev, nodes: next };
      });
    }
    setSelectedNodeDetails(node);
  }, [isLinkMode, isGameMode, activeLaws, gameResult]);

  const handleReturnHome = () => {
    setHasStartedExploring(false);
    setIsGameMode(false);
    setConceptDataObj(null);

    setPermanentLinks([]);
    setChatHistory([]);
    setSelectedNodeDetails(null);
    setChattingNode(null);
    setIsLinkMode(false);
    setInputText('');
    setForceHideQuiz(false);
    setSynthNodes(null);
    setEntropy(0); 
    setAlchemySlots([null, null]);
    setIsBenchExpanded(false);
    setActiveLaws([]);
    setPendingLaw(null);
    setDrawnLawIds([]);
    setTriggeredThresholds(new Set());
    setCabinet(Array(24).fill(null));
    setShowCabinet(false);
    setSynergyGhosts([]);
    ghostCacheRef.current.clear();
    pendingSynergyRef.current.clear();
    setRunTargets([]);
    setUnlockedTargets([]);
    setGameResult(null);
    setThisRunLegacy(null);
    setTotalSynthAttempts(0);
    setSuccessfulSynths(0);
    setLawCounters({});
    setOnboardingStep(-1);
  };

  const drawLaw = () => {
    const available = LAW_DECK.filter(l => !drawnLawIds.includes(l.id));
    const pool = available.length > 0 ? available : LAW_DECK;
    const law = pool[Math.floor(Math.random() * pool.length)];
    setPendingLaw(law);
  };

  const acceptLaw = () => {
    if (!pendingLaw) return;
    if (!activeLaws.find(l => l.id === pendingLaw.id)) {
      setActiveLaws(prev => [...prev, pendingLaw]);
    }
    if (pendingLaw.id === 'uncertainty') {
      setLawCounters(prev => ({ ...prev, uncertaintyRemaining: 3 }));
    }
    setDrawnLawIds(prev => [...prev, pendingLaw.id]);
    setPendingLaw(null);
  };

  const handleDropToSlot = (e, slotIndex) => {
    e.preventDefault();
    if (gameResult) return;
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;
    try {
      const node = JSON.parse(data);
      setAlchemySlots(prev => {
        if (prev[0]?.id === node.id || prev[1]?.id === node.id) return prev;
        const next = [...prev];
        next[slotIndex] = node;
        return next;
      });
      setIsBenchExpanded(true);
    } catch { /* no-op */ }
  };

  const handleAddToBench = (node) => {
    if (gameResult) return;
    setAlchemySlots(prev => {
      if (prev[0]?.id === node.id || prev[1]?.id === node.id) return prev;
      if (!prev[0]) return [node, prev[1]];
      if (!prev[1]) return [prev[0], node];
      setSystemAlert('炼金术台已满，请先合成或清空');
      return prev;
    });
    setIsBenchExpanded(true);
  };

  const handleSynthFromBench = () => {
    if (gameResult || !alchemySlots[0] || !alchemySlots[1]) return;
    setSynthNodes([alchemySlots[0], alchemySlots[1]]);
    setAlchemySlots([null, null]);
    setTotalSynthAttempts(prev => prev + 1);
  };

  const handleCabinetize = (node) => {
    if (gameResult) return;
    setCabinet(prev => {
      if (prev.some(n => n?.id === node.id)) return prev;
      const emptyIndex = prev.findIndex(n => n === null);
      if (emptyIndex === -1) {
        setSystemAlert('思维内阁已满 (24/24)');
        return prev;
      }
      const next = [...prev];
      next[emptyIndex] = node;
      return next;
    });
    setSelectedNodeDetails(null);
  };

  const handleCabinetDrop = (e, index) => {
    e.preventDefault();
    if (gameResult) return;
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;
    try {
      const node = JSON.parse(data);
      if (node.isGhost) return; // ghost 不能放入内阁
      if (!node.isSynthesized) {
        setSystemAlert('只有炼成的节点可以放入思维内阁');
        return;
      }
      setCabinet(prev => {
        if (prev.some(n => n?.id === node.id)) return prev;
        const next = [...prev];
        next[index] = node;
        return next;
      });
    } catch { /* no-op */ }
  };

  const handleCabinetRemove = (index) => {
    if (gameResult) return;
    const node = cabinet[index];
    if (!node) return;
    setCabinet(prev => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setEntropy(prev => Math.max(0, prev - 5));
  };

  // Phase 3: 协同效应检测
  useEffect(() => {
    if (!isGameMode) return;
    const relationMap = buildRelationMap();
    const activeKeys = new Set();
    const currentGhosts = [];

    for (let i = 0; i < 24; i++) {
      const a = cabinet[i];
      if (!a) continue;
      const row = Math.floor(i / 6);
      const col = i % 6;
      const neighbors = [];
      if (row > 0) neighbors.push(i - 6);
      if (row < 3) neighbors.push(i + 6);
      if (col > 0) neighbors.push(i - 1);
      if (col < 5) neighbors.push(i + 1);

      for (const j of neighbors) {
        const b = cabinet[j];
        if (!b) continue;
        const related = relationMap.get(a.en)?.has(b.en);
        if (!related) continue;
        const key = [a.id, b.id].sort().join('|');
        activeKeys.add(key);
        if (ghostCacheRef.current.has(key)) {
          currentGhosts.push(ghostCacheRef.current.get(key));
        } else if (!pendingSynergyRef.current.has(key)) {
          pendingSynergyRef.current.add(key);
          generateGhostName(a, b).then(nameData => {
            const ghost = {
              id: 'ghost_' + Math.random().toString(36).substr(2, 9),
              zh: nameData.zh,
              en: nameData.en,
              isGhost: true,
              parents: [a.id, b.id],
            };
            ghostCacheRef.current.set(key, ghost);
            pendingSynergyRef.current.delete(key);
            setSynergyGhosts(prev => [...prev.filter(g => g.id !== ghost.id), ghost]);
          });
        }
      }
    }

    for (const key of Array.from(ghostCacheRef.current.keys())) {
      if (!activeKeys.has(key)) {
        ghostCacheRef.current.delete(key);
        pendingSynergyRef.current.delete(key);
      }
    }
    setSynergyGhosts(prev => prev.filter(g => {
      if (!g.parents || g.parents.length !== 2) return false;
      const key = g.parents.sort().join('|');
      return activeKeys.has(key);
    }));
  }, [cabinet, isGameMode]);

  // Phase 2: Entropy 阈值检测 + 视频速度反馈
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 1 + entropy / 200;
    }
  }, [entropy]);

  useEffect(() => {
    if (!isGameMode || pendingLaw) return;
    const thresholds = [25, 50, 75, 90];
    for (const t of thresholds) {
      if (entropy >= t && !triggeredThresholds.has(t)) {
        setTriggeredThresholds(prev => new Set(prev).add(t));
        drawLaw();
        break;
      }
    }
  }, [entropy, isGameMode, triggeredThresholds, pendingLaw]);

  const finalizeGameResult = (result) => {
    const stats = {
      nodes: currentTotalNodes,
      attempts: totalSynthAttempts,
      success: successfulSynths,
      entropy: Math.min(100, entropy),
    };
    const purity = stats.attempts > 0 ? stats.success / stats.attempts : 0;
    const entropyLeft = 100 - stats.entropy;
    const scores = [
      { key: 'span', value: stats.nodes, label: '跨界漫游者' },
      { key: 'density', value: stats.nodes / Math.max(1, permanentLinks.length), label: '网络编织者' },
      { key: 'purity', value: purity, label: '完美炼金术士' },
      { key: 'entropy', value: entropyLeft, label: '逆熵行者' },
    ];
    const best = scores.reduce((max, s) => s.value > max.value ? s : max, scores[0]);

    const allNodes = Array.isArray(conceptDataObj) ? conceptDataObj : (conceptDataObj?.nodes || []);
    const synths = allNodes.filter(n => n.isSynthesized);
    const candidate = unlockedTargets[unlockedTargets.length - 1] || (synths.length > 0 ? synths[synths.length - 1] : null);

    let legacy = null;
    if (candidate) {
      const hasIt = legacyPool.some(l => l.id === candidate.id || l.zh === candidate.zh);
      if (!hasIt) {
        legacy = { ...candidate, bestDimension: best.label, date: new Date().toISOString() };
        const nextPool = [...legacyPool, legacy];
        setLegacyPool(nextPool);
        try { localStorage.setItem('quantum_nexus_legacy', JSON.stringify(nextPool)); } catch { /* no-op */ }
      } else {
        legacy = legacyPool.find(l => l.id === candidate.id || l.zh === candidate.zh) || null;
      }
    }
    setThisRunLegacy(legacy);
    setGameResult(result);
  };

  // Phase 4: 热寂判定
  useEffect(() => {
    if (!isGameMode || gameResult) return;
    if (entropy >= 100) {
      finalizeGameResult('heat_death');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entropy, isGameMode, gameResult]);

  // Phase 4: 胜利判定
  useEffect(() => {
    if (!isGameMode || gameResult) return;
    const required = activeLaws.some(l => l.id === 'heat_death_notice') ? 2 : 3;
    if (unlockedTargets.length >= required) {
      finalizeGameResult('victory');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockedTargets, isGameMode, gameResult, activeLaws]);

  useEffect(() => {
    if (selectedNodeDetails) {
      setShowModalUI(true);
      setForceHideQuiz(false); 
    }
  }, [selectedNodeDetails]);

  const pendingDataArrayRef = useRef(null);

  useEffect(() => {
    if (!blockTransition && pendingDataArrayRef.current && aiThinkingState.isThinking) {
      if (typeof pendingDataArrayRef.current === 'function') {
         setConceptDataObj(pendingDataArrayRef.current);
      } else {
         setConceptDataObj(pendingDataArrayRef.current);
      }
      pendingDataArrayRef.current = null;
      setAiThinkingState(prev => ({ ...prev, isThinking: false, isTransitioning: true }));
      setTimeout(() => { setAiThinkingState(prev => ({ ...prev, isTransitioning: false })); }, 500);
    }
  }, [blockTransition, aiThinkingState.isThinking]);

  useEffect(() => {
    let isMounted = true;
    const delay = ms => new Promise(res => setTimeout(res, ms));

    const runGlitchAnimation = async () => {
      const fullStr = "QUANTUM NEXUS";
      while (isMounted && !hasStartedExploring) {
        setTitleBase(`${fullStr}_`);
        await delay(4000); 
        if(!isMounted || hasStartedExploring) break;
        
        const numToDrop = Math.floor(Math.random() * 4) + 1;
        for (let i = 1; i <= numToDrop; i++) {
          if(!isMounted || hasStartedExploring) break;
          setTitleBase(`${fullStr.slice(0, -i)}_`);
          await delay(120);
        }
        
        await delay(1000); 
        
        for (let i = numToDrop - 1; i >= 0; i--) {
          if(!isMounted || hasStartedExploring) break;
          setTitleBase(`${fullStr.slice(0, fullStr.length - i)}_`);
          await delay(120);
        }
        setTitleBase(`${fullStr}_`);
      }
    };
    runGlitchAnimation();
    return () => { isMounted = false; };
  }, [hasStartedExploring]);

  const processTopicOrInput = async (text, isPreset = false, topicLabel = '') => {
    if (!text.trim() || aiThinkingState.isThinking) return;
    setForceHideQuiz(false); 

    if (isPreset && topicLabel === '游戏模式') {
      setIsGameMode(true);
      setHasStartedExploring(true);
      setSystemAlert(null); setSelectedNodeDetails(null);
      setEntropy(0); 
      setConceptDataObj([
        { id: 'base_1', zh: '水', en: 'Water', depth: 0, val: [0, -420, 70], size: 264 },
        { id: 'base_2', zh: '土', en: 'Earth', depth: 0, val: [400, -200, -35], size: 264 },
        { id: 'base_3', zh: '火', en: 'Heat', depth: 0, val: [-400, 200, 50], size: 264 },
        { id: 'base_4', zh: '碳', en: 'Carbon', depth: 0, val: [400, 200, -20], size: 264 },
        { id: 'base_5', zh: '石', en: 'Stone', depth: 0, val: [0, 420, -50], size: 264 },
        { id: 'base_6', zh: '时间', en: 'Time', depth: 0, val: [-400, -200, 35], size: 264 },
        { id: 'base_7', zh: '阳光', en: 'Sunlight', depth: 0, val: [0, 0, 250], size: 276 }
      ]);
      setPermanentLinks([]);
      const shuffled = [...LEGENDARY_RECIPE_POOL].sort(() => Math.random() - 0.5);
      setRunTargets(shuffled.slice(0, 3));
      setUnlockedTargets([]);
      setGameResult(null);
      setThisRunLegacy(null);
      setTotalSynthAttempts(0);
      setSuccessfulSynths(0);
      setLawCounters({});
      return;
    }
    
    if (isPreset && PREDEFINED_GRAPHS[topicLabel]) {
      setIsGameMode(false);
      setHasStartedExploring(true);
      setAiThinkingState({ isThinking: true, isTransitioning: true, mode: 'init', targetName: 'CORE', targetId: null });
      setSystemAlert(null); setSelectedNodeDetails(null); 
      setTimeout(() => {
        setConceptDataObj(PREDEFINED_GRAPHS[topicLabel]);
        setAiThinkingState(prev => ({ ...prev, isThinking: false, isTransitioning: false }));
      }, 300);
      return;
    }

    setIsGameMode(false);
    setHasStartedExploring(true);
    setChatHistory(prev => [...prev, { sender: 'user', text: text, type: 'text' }]);
    setInputText(''); 
    
    setAiThinkingState({ isThinking: true, isTransitioning: false, mode: 'init', targetName: 'CORE', targetId: null });
    setSystemAlert(null); setSelectedNodeDetails(null); 

    try {
      const isSpatial = conceptDataObj && conceptDataObj.isSpatial;
      const axesInfo = isSpatial ? JSON.stringify(conceptDataObj.axes) : "";

      const systemPrompt = `分析用户输入的1或多个概念。若强相关合并为1个Root，若无关拆分为多个独立Root。${isSpatial ? `Evaluate these new concepts strictly based on the following physical axes: ${axesInfo}. ` : ''}必须生成JSON对象格式：{"nodes": [{"zh":"主词汇","en":"En"${isSpatial ? ', "val": [x,y,z]' : ''},"children":[{"zh":"子","en":"Sub"${isSpatial ? ', "val": [x,y,z]' : ''}}]}]}`;
      const messages = [{ role: "system", content: systemPrompt }];
      chatHistory.slice(-6).forEach(msg => messages.push({ role: msg.sender === 'user' ? 'user' : 'assistant', content: msg.text }));
      messages.push({ role: "user", content: `Generate JSON object graph for user input: "${text}"` });

      const rawAiResponse = await fetchJsonDeepSeek(messages);
      let parsedData = rawAiResponse.nodes || rawAiResponse;
      if (!Array.isArray(parsedData)) parsedData = [parsedData];
      
      const newNodes = parsedData.map(n => {
         n.id = 'node-' + Math.random().toString(36).substr(2, 9);
         if (!n.val || n.val.length < 3) n.val = [(Math.random()-0.5)*100, (Math.random()-0.5)*100, (Math.random()-0.5)*100];
         if (n.children) {
            n.children = n.children.map(c => { 
               c.id = 'node-' + Math.random().toString(36).substr(2, 9);
               if(!c.val || c.val.length < 3) c.val = [(Math.random()-0.5)*100, (Math.random()-0.5)*100, (Math.random()-0.5)*100]; 
               return c; 
            });
         }
         return n;
      });

      setConceptDataObj(prev => {
        let prevArray = Array.isArray(prev) ? prev : (prev && prev.nodes ? prev.nodes : []);
        const existingEn = new Set(prevArray.map(n => n.en));
        const filteredNewNodes = newNodes.filter(n => !existingEn.has(n.en));
        
        if (prev && prev.isSpatial) {
           return { ...prev, nodes: [...prevArray, ...filteredNewNodes] };
        } else {
           return {
             isSpatial: true,
             axes: { x: '宏观尺度 (Scale)', y: '能量级 (Energy)', z: '系统复杂度 (Complexity)' },
             nodes: [...prevArray, ...filteredNewNodes]
           };
        }
      });
      setAiThinkingState(prev => ({ ...prev, isThinking: false, isTransitioning: true }));
      setTimeout(() => { setAiThinkingState(prev => ({ ...prev, isTransitioning: false })); }, 500);

    } catch (error) {
      setSystemAlert(`网络生成失败: ${error.message}`);
      setAiThinkingState({ isThinking: false, isTransitioning: false, mode: 'init', targetName: '', targetId: null });
    }
  };

  const handleSynthesisSuccess = (newNodeData) => {
    const nodeA = synthNodes[0];
    const nodeB = synthNodes[1];
    
    const baseCost = 10;
    let cost = baseCost;
    if (activeLaws.some(l => l.id === 'entropy2')) {
      cost += currentTotalNodes * 0.8;
    }
    if (activeLaws.some(l => l.id === 'occams_razor')) {
      cost /= 2;
    }
    if (activeLaws.some(l => l.id === 'heat_death_notice')) {
      cost *= 2;
    }
    cost = Math.max(1, Math.round(cost));
    setEntropy(prev => Math.min(100, prev + cost));

    const valA = nodeA.val || [nodeA.x || 0, nodeA.y || 0, 0];
    const valB = nodeB.val || [nodeB.x || 0, nodeB.y || 0, 0];
    const existingNodes = Array.isArray(conceptDataObj) ? conceptDataObj : (conceptDataObj?.nodes || []);
    let midVal, size = 216;
    let conflict = true;
    let attempt = 0;
    const minDistance = 200;
    do {
      if (activeLaws.some(l => l.id === 'uncertainty') && lawCounters.uncertaintyRemaining > 0) {
        midVal = [
          (valA[0] + valB[0]) / 2 + (Math.random() - 0.5) * 520,
          (valA[1] + valB[1]) / 2 + (Math.random() - 0.5) * 520,
          (valA[2] + valB[2]) / 2 + (Math.random() - 0.5) * 400
        ];
        size = 300;
      } else {
        midVal = [
          (valA[0] + valB[0]) / 2 + (Math.random() - 0.5) * 320,
          (valA[1] + valB[1]) / 2 + (Math.random() - 0.5) * 320,
          (valA[2] + valB[2]) / 2 + (Math.random() - 0.5) * 260
        ];
      }
      conflict = existingNodes.some(n => {
        const v = n.val || [n.x || 0, n.y || 0, 0];
        const dx = v[0] - midVal[0];
        const dy = v[1] - midVal[1];
        const dz = v[2] - midVal[2];
        return Math.sqrt(dx*dx + dy*dy + dz*dz) < minDistance;
      });
      attempt++;
    } while (conflict && attempt < 30);
    if (activeLaws.some(l => l.id === 'uncertainty') && lawCounters.uncertaintyRemaining > 0) {
      setLawCounters(prev => ({ ...prev, uncertaintyRemaining: prev.uncertaintyRemaining - 1 }));
    }

    const newNode = {
      id: 'synth_' + Math.random().toString(36).substr(2, 9),
      zh: newNodeData.zh,
      en: newNodeData.en,
      depth: 0,
      val: midVal,
      size: size,
      isSynthesized: true 
    };

    setConceptDataObj(prev => {
       const arr = Array.isArray(prev) ? prev : (prev.nodes || []);
       return [...arr, newNode];
    });
    
    const now = Date.now();
    setPermanentLinks(prev => [
      ...prev,
      ...(nodeA.isGhost ? [] : [{ sourceId: nodeA.id, targetId: newNode.id, type: 'synthesis', createdAt: now }]),
      ...(nodeB.isGhost ? [] : [{ sourceId: nodeB.id, targetId: newNode.id, type: 'synthesis', createdAt: now }])
    ]);

    setSuccessfulSynths(prev => prev + 1);

    // Phase 3: 如果使用了幽灵节点，将其移除
    const usedGhost = synthNodes.find(n => n.isGhost);
    if (usedGhost) {
      setSynergyGhosts(prev => prev.filter(g => g.id !== usedGhost.id));
    }

    // Phase 4: 检查是否解锁隐藏配方
    const matched = runTargets.find(t => t.zh === newNodeData.zh || t.en.toLowerCase() === newNodeData.en.toLowerCase());
    if (matched) {
      setUnlockedTargets(prev => {
        if (prev.find(u => u.id === matched.id)) return prev;
        setSystemAlert(`隐藏配方解锁：${matched.zh} (${matched.en})`);
        return [...prev, matched];
      });
    }

    setSynthNodes(null);
    setLinkedNodes([]); 
  };

  const getCosmicEra = (count) => {
    if (count <= 4) return "起源时代 (Genesis Era)";
    if (count <= 10) return "混沌纪元 (Chaos Era)";
    if (count <= 25) return "生命纪元 (Life Era)";
    if (count <= 40) return "文明纪元 (Civilization Era)";
    return "星际纪元 (Cosmic Era)";
  };
  
  const currentTotalNodes = Array.isArray(conceptDataObj) ? conceptDataObj.length : (conceptDataObj?.nodes?.length || 7);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#000] text-slate-900 overflow-hidden font-sans">
      
      {/* 背景视频 - 已放置于 public/bg_video.mp4 */}
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        controls={false}
        disableRemotePlayback
        className="absolute inset-0 w-full h-full object-cover z-0"
        onError={(e) => {
          console.error('视频加载失败，请检查 public/bg_video.mp4 是否存在');
          e.target.style.display = 'none';
        }}
        poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1920 1080'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:%23020617'/%3E%3Cstop offset='50%25' style='stop-color:%230f172a'/%3E%3Cstop offset='100%25' style='stop-color:%23020617'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='100%25' height='100%25' fill='url(%23g)'/%3E%3C/svg%3E"
      >
        <source src="/bg_video.mp4" type="video/mp4" />
      </video>
      
      {/* 备用背景渐变 - 当视频加载失败时显示 */}
      <div className="absolute inset-0 z-[-1] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"></div>
      
      {/* 动态遮罩层 */}
      <div className={`absolute inset-0 z-0 pointer-events-none transition-all duration-[1200ms] cubic-bezier(0.2, 0.8, 0.2, 1) ${hasStartedExploring ? 'bg-black/50 backdrop-blur-xl' : 'bg-black/25 backdrop-blur-[2px]'}`}></div>

      {/* Phase 2: 熵增红色噪波 */}
      {isGameMode && (
        <div
          className="absolute inset-0 z-[5] pointer-events-none mix-blend-screen"
          style={{
            background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(220,38,38,0.04) 2px, rgba(220,38,38,0.04) 4px)',
            opacity: Math.pow(entropy / 100, 1.5)
          }}
        />
      )}

      {hasStartedExploring && (
        <div className="absolute top-8 left-8 right-8 z-[80] flex justify-between animate-in fade-in duration-700 pointer-events-auto">
          <div className="flex items-center gap-1 h-12 px-2 py-1.5 bg-slate-950/60 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
             <button onClick={handleReturnHome} className="flex items-center justify-center w-9 h-9 rounded-lg text-white hover:bg-white/10 hover:scale-105 transition-all">
               <Home size={18} strokeWidth={2.5} />
             </button>
             {isGameMode && (
               <>
                 <button onClick={() => setShowWinGuide(true)} className="flex items-center justify-center w-9 h-9 rounded-lg text-emerald-400 hover:bg-white/10 hover:scale-105 transition-all" title="通关攻略">
                   <BookOpen size={18} strokeWidth={2.5} />
                 </button>
                 <button onClick={() => setShowCabinet(s => !s)} className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-all ${showCabinet ? 'text-violet-300 bg-violet-500/15' : 'text-white hover:bg-white/10 hover:scale-105'} ${onboardingStep === 3 ? 'z-[500] relative ring-4 ring-amber-400 animate-pulse' : ''}`}>
                   <Brain size={18} strokeWidth={2.5} />
                   {showCabinet && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-violet-400" />}
                 </button>
               </>
             )}
          </div>

          <div className={`flex items-center bg-slate-950/70 border border-white/[0.08] rounded-2xl px-6 h-14 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl ${onboardingStep === 5 ? 'z-[500] relative ring-4 ring-amber-400 animate-pulse' : ''}`}>
             {isGameMode ? (
               <div className="flex items-center gap-6 text-sm font-mono tracking-widest">
                  <div className="flex flex-col text-center leading-none">
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-slate-400 mb-0.5">Cosmic Era</span>
                    <span className="text-amber-400 font-bold text-sm">{getCosmicEra(currentTotalNodes)}</span>
                  </div>
                  <div className="flex flex-col text-center leading-none">
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-slate-400 mb-0.5">Elements</span>
                    <span className="text-cyan-400 font-bold text-base">{currentTotalNodes}</span>
                  </div>
                  <div className="flex flex-col w-36 md:w-40 leading-none">
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-slate-400 text-center mb-1">Entropy</span>
                    <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                      <div
                        className={`h-full transition-all duration-500 ${entropy > 70 ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)] animate-pulse' : (entropy > 40 ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]' : 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]')}`}
                        style={{ width: `${entropy}%` }}
                      />
                    </div>
                  </div>
                  {activeLaws.length > 0 && (
                    <button
                      onClick={() => setShowLawDetail(true)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300 hover:bg-violet-500/25 transition-colors"
                      title="点击查看法则卡组"
                    >
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-violet-300/80">Laws</span>
                      <span className="text-violet-300 font-bold text-sm">×{activeLaws.length}</span>
                    </button>
                  )}
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300">
                    <span className="text-[10px] tracking-widest uppercase font-semibold text-violet-300/80">Targets</span>
                    <span className="text-violet-300 font-bold text-sm">{unlockedTargets.length}/{activeLaws.some(l => l.id === 'heat_death_notice') ? 2 : 3}</span>
                  </div>
               </div>
             ) : (
               <>
                 <span className="flex items-center gap-1.5 text-emerald-400 font-bold text-sm">
                    <Check className="w-4 h-4"/> {score.correct}
                 </span>
                 <div className="w-px h-5 bg-slate-700 mx-4"></div>
                 <button onClick={() => setShowWrongQuestions(true)} className="flex items-center gap-1.5 text-red-400 font-bold text-sm hover:text-red-300 transition-colors group">
                    <XCircle className="w-4 h-4 group-hover:scale-110 transition-transform"/> {score.wrong}
                 </button>
               </>
             )}
          </div>
        </div>
      )}

      {!hasStartedExploring && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none h-full pb-[15vh]">
          <div className="flex flex-col items-center gap-5 animate-in zoom-in-95 duration-1000 fade-in">
            <h1 className="text-6xl md:text-[5.5rem] font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 tracking-tighter drop-shadow-[0_0_30px_rgba(255,255,255,0.3)]">
              {titleBase.slice(0, -1)}<span className="animate-pulse opacity-80 text-white">{titleBase.slice(-1)}</span>
            </h1>
            <p className="text-slate-300 font-sans text-sm md:text-base tracking-[0.4em] uppercase drop-shadow-md font-medium">次世代双语探索网络</p>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4 mt-16 px-6 w-full max-w-6xl pointer-events-auto animate-in slide-in-from-bottom-4 fade-in duration-700 delay-300 z-30 relative">
            {EXPLORE_TOPICS.map((topic, idx) => {
              const Icon = topic.icon || Box;
              return (
                <button 
                  key={idx} onClick={() => { if (topic.type === 'preset' || topic.type === 'game_mode') { processTopicOrInput(topic.prompt, true, topic.label); } else { inputRef.current?.focus(); } }}
                  className={`flex items-center justify-center gap-2.5 px-3 md:px-5 py-3 border backdrop-blur-md rounded-2xl transition-all duration-300 shadow-lg group ${topic.type === 'preset' ? 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-300 hover:text-white hover:scale-[1.03]' : (topic.type === 'game_mode' ? 'bg-amber-500/20 hover:bg-amber-500/40 border-amber-500/50 text-amber-300 hover:text-amber-100 hover:scale-[1.05]' : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300 hover:text-emerald-100 hover:scale-[1.05]')}`}
                >
                  <span className={`${topic.type === 'preset' ? 'text-emerald-400/80 group-hover:text-emerald-400' : (topic.type === 'game_mode' ? 'text-amber-400' : 'text-emerald-400')} transition-colors`}><Icon className="w-[18px] h-[18px]" strokeWidth={1.5} /></span>
                  <span className="text-[13px] md:text-sm font-semibold tracking-wide whitespace-nowrap">{topic.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {systemAlert && (
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-50 w-11/12 max-w-md bg-slate-950/80 backdrop-blur-2xl border border-white/[0.08] text-white px-5 py-4 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex items-start gap-3 animate-in slide-in-from-top-4 fade-in duration-300">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-500" /><p className="text-sm leading-relaxed font-medium">{String(systemAlert)}</p><button onClick={() => setSystemAlert(null)} className="ml-auto text-slate-400 hover:text-white transition-colors"><X size={18} /></button>
        </div>
      )}

      <LoadingMinigame 
        isVisible={showQuizOverlay} 
        setShouldBlockTransition={setBlockTransition} 
        setScore={setScore}
        setWrongQuestions={setWrongQuestions}
        onClose={() => {
          setForceHideQuiz(true);
          setBlockTransition(false);
        }}
      />

      {showWrongQuestions && (
        <div className="absolute inset-0 z-[300] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in zoom-in-[0.99] duration-500">
          <div className="bg-slate-950 border border-white/[0.08] w-full max-w-2xl rounded-[2rem] p-8 flex flex-col max-h-[80vh] shadow-[0_10px_30px_rgba(0,0,0,0.5)] animate-in zoom-in-[0.99] duration-500">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                 <ListX className="text-red-400 w-6 h-6" />
                 <h2 className="text-2xl text-white font-bold tracking-tight">Review Protocol</h2>
              </div>
              <button onClick={() => setShowWrongQuestions(false)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors"><X className="text-white" size={20}/></button>
            </div>
            <div className="overflow-y-auto flex-1 flex flex-col gap-4 custom-scrollbar pr-2">
              {wrongQuestions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 opacity-50">
                  <CheckCircle className="w-12 h-12 text-emerald-400 mb-4" />
                  <p className="text-slate-300 font-medium">Data clear. No errors logged.</p>
                </div>
              ) : (
                wrongQuestions.map((q, i) => (
                  <div key={i} className="bg-slate-900/80 p-5 rounded-2xl border border-white/5 shadow-inner">
                    <p className="text-white font-medium mb-3 text-lg leading-snug">{String(q.question)}</p>
                    <p className="text-emerald-400 text-sm font-semibold mb-2 bg-emerald-900/30 w-fit px-3 py-1 rounded-lg border border-emerald-500/20">
                      Answer: {String(q.options[q.correct])}
                    </p>
                    <p className="text-slate-400 text-sm leading-relaxed">{String(q.explanation)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {hasStartedExploring && (
        <div className={`absolute inset-0 overflow-hidden z-[60] ${showQuizOverlay ? 'opacity-0 blur-md' : 'opacity-100'} transition-all duration-[1000ms] cubic-bezier(0.2, 0.8, 0.2, 1)`}>
          <InteractiveConceptGraph 
            data={conceptDataObj} isGameMode={isGameMode} onNodeClick={handleNodeClick}
            aiThinkingState={aiThinkingState}
            permanentLinks={permanentLinks}
            gameResult={gameResult}
          />
        </div>
      )}

      {synthNodes && synthNodes.length === 2 && (
        <SynthesisModal 
          nodeA={synthNodes[0]} nodeB={synthNodes[1]} 
          activeLaws={activeLaws}
          onSuccess={handleSynthesisSuccess} 
          onFail={() => { 
             setSynthNodes(null); 
             let failCost = 10;
             if (activeLaws.some(l => l.id === 'heat_death_notice')) failCost *= 2;
             if (activeLaws.some(l => l.id === 'bell')) failCost = Math.max(3, failCost * 0.5);
             setEntropy(prev => Math.min(100, prev + failCost)); 
          }} 
        />
      )}

      {pendingLaw && (
        <EntropyLawModal law={pendingLaw} onAccept={acceptLaw} />
      )}

      {showLawDetail && activeLaws.length > 0 && (
        <div className="absolute inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-xl animate-in fade-in zoom-in-[0.99] duration-500 p-4">
          <div className="relative w-full max-w-md">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-[0_0_60px_rgba(0,0,0,0.8)] flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
              <div className="text-center">
                <div className="text-xs font-mono text-slate-400 tracking-[0.3em] uppercase mb-1">Active Cosmic Laws</div>
                <h2 className="text-2xl font-black text-white">已持有的宇宙法则</h2>
              </div>
              <div className="flex flex-col gap-3">
                {activeLaws.map((law, i) => (
                  <div key={law.id + i} className={`relative overflow-hidden rounded-xl border border-white/5 bg-slate-950/50 p-4 text-left`}>
                    <div className={`absolute inset-0 bg-gradient-to-br ${law.color} opacity-10`} />
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-bold">{law.name}</span>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider">{law.nameEn}</span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{law.desc}</p>
                      <p className="text-xs text-slate-500 mt-1"><span className="text-slate-400 font-bold">策略：</span>{law.strategy}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setShowLawDetail(false)} className="px-8 py-3 bg-white text-slate-900 font-bold tracking-widest uppercase rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                关 闭
              </button>
            </div>
          </div>
        </div>
      )}

      {isGameMode && showWinGuide && (
        <div className="absolute inset-0 z-[300] flex items-center justify-center bg-black/85 backdrop-blur-2xl animate-in fade-in zoom-in-[0.99] duration-500 p-4 md:p-8">
          <div className="relative w-full max-w-3xl">
            {/* gradient border wrapper */}
            <div className="relative rounded-3xl p-[1px] bg-gradient-to-br from-emerald-500/40 via-purple-500/20 to-amber-500/40 shadow-[0_0_80px_rgba(16,185,129,0.15)]">
              <div className="bg-[#0a0f1c]/95 rounded-3xl overflow-hidden flex flex-col max-h-[86vh]">
                {/* header */}
                <div className="relative px-8 py-7 border-b border-white/[0.06]">
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400 tracking-widest uppercase">Victory Guide</span>
                      </div>
                      <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                        通关<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">攻略</span>
                      </h2>
                      <p className="text-sm text-slate-400 mt-2">本局需解锁 <span className="text-white font-semibold">{activeLaws.some(l => l.id === 'heat_death_notice') ? 2 : 3}</span> 个隐藏配方即可取得胜利</p>
                    </div>
                    <button onClick={() => setShowWinGuide(false)} className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all border border-white/10">
                      <X size={18} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>

                {/* scrollable body */}
                <div className="px-8 py-7 overflow-y-auto space-y-6">
                  {runTargets.map((target, idx) => {
                    const gradients = [
                      'from-emerald-500 to-teal-400',
                      'from-violet-500 to-fuchsia-400',
                      'from-amber-500 to-orange-400'
                    ];
                    const glows = [
                      'shadow-emerald-500/20',
                      'shadow-violet-500/20',
                      'shadow-amber-500/20'
                    ];
                    const grad = gradients[idx % gradients.length];
                    const glow = glows[idx % glows.length];
                    return (
                      <div key={target.id} className={`relative rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-1 shadow-lg ${glow}`}>
                        <div className="absolute inset-y-0 left-0 w-1 rounded-l-2xl bg-gradient-to-b ${grad}" style={{background: `linear-gradient(to bottom, var(--tw-gradient-stops))`}} className={`bg-gradient-to-b ${grad}`} />
                        <div className="pl-5 pr-5 py-5">
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-white font-black text-sm shadow-lg`}>#{idx + 1}</div>
                            <div>
                              <div className="text-xl font-bold text-white leading-none">{target.zh}</div>
                              <div className="text-[11px] text-slate-500 uppercase tracking-wider mt-1">{target.en}</div>
                            </div>
                            <div className="ml-auto hidden md:block">
                              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-slate-400">
                                Hint: {target.hint}
                              </span>
                            </div>
                          </div>
                          <div className="md:hidden mb-3">
                            <span className="text-xs text-slate-500"><span className="text-slate-300">Hint:</span> {target.hint}</span>
                          </div>
                          {target.guide && (
                            <div className="relative">
                              <div className="flex items-center gap-1 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                                {target.guide.map((step, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <div className="shrink-0 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs text-slate-200 hover:bg-white/[0.08] transition-colors">
                                      {step}
                                    </div>
                                    {sIdx < target.guide.length - 1 && (
                                      <div className="shrink-0 text-slate-600 px-0.5">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-500"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                                      </div>
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                              <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#0a0f1c]/60 to-transparent" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* pro tip */}
                  <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/[0.07] to-amber-900/[0.05] p-5">
                    <div className="flex items-start gap-4">
                      <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"/></svg>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-amber-200 mb-1">核心策略</div>
                        <p className="text-sm text-amber-100/80 leading-relaxed">
                          优先发展 <span className="text-white font-semibold">生命链</span>（细菌 → 细胞 → 神经元 → 大脑）和 <span className="text-white font-semibold">科技链</span>（工具 → 机器 → 计算机 → 人工智能）。绝大多数隐藏配方都需要这两条主链作为合成基础。
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {gameResult && (
        <EndgameModal
          result={gameResult}
          stats={{
            nodes: currentTotalNodes,
            attempts: totalSynthAttempts,
            success: successfulSynths,
            entropy: Math.min(100, entropy),
          }}
          unlockedLegacy={thisRunLegacy}
          onRestart={handleReturnHome}
        />
      )}

      {selectedNodeDetails && !chattingNode && !isGameMode && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-black/60 backdrop-blur-md animate-in fade-in zoom-in-[0.99] duration-500">
          <div className="relative w-full max-w-lg md:max-w-4xl bg-slate-950 border border-white/20 rounded-[2.5rem] shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden animate-in zoom-in-[0.99] duration-500 flex flex-col h-[75vh] md:h-[65vh] transition-all">
            <div className="absolute top-5 right-5 z-50 flex items-center gap-2">
              
              {isGameMode && (
                <>
                  {selectedNodeDetails?.isSynthesized && (
                    <button 
                      onClick={() => handleCabinetize(selectedNodeDetails)} 
                      className="p-3 bg-purple-500/80 hover:bg-purple-500 text-white rounded-full backdrop-blur-xl transition-all duration-300 shadow-lg border border-purple-400/50"
                      title="放入思维内阁"
                    >
                      <Brain size={18} strokeWidth={2.5} />
                    </button>
                  )}
                  <button 
                    onClick={() => { handleAddToBench(selectedNodeDetails); setSelectedNodeDetails(null); }} 
                    className="p-3 bg-amber-500/80 hover:bg-amber-500 text-white rounded-full backdrop-blur-xl transition-all duration-300 shadow-lg border border-amber-400/50"
                    title="投入炼金台"
                  >
                    <Zap size={18} strokeWidth={2.5} className="animate-pulse" />
                  </button>
                </>
              )}
              <button onClick={() => { setShowModalUI(false); setChattingNode(selectedNodeDetails); }} className="p-3 bg-emerald-600/80 hover:bg-emerald-500 text-white rounded-full backdrop-blur-xl transition-all duration-300 shadow-lg border border-emerald-400/50">
                <MessageSquare size={18} strokeWidth={2.5} className="animate-pulse" />
              </button>
              <button onClick={() => setShowModalUI(!showModalUI)} className="p-3 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-xl transition-all duration-300 shadow-sm border border-white/30">
                {showModalUI ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
              </button>
              <button onClick={() => setSelectedNodeDetails(null)} className="p-3 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-xl transition-all duration-300 shadow-sm border border-white/30">
                <X size={18} strokeWidth={2} />
              </button>
            </div>
            
            <div className="absolute inset-0 z-0">
              <ReactiveModalBackground node={selectedNodeDetails} />
            </div>
            <div className={`absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent/10 z-10 pointer-events-none transition-opacity duration-500 ${showModalUI ? 'opacity-100' : 'opacity-0'}`}></div>
            
            <div className={`absolute bottom-0 left-0 w-full p-8 md:p-10 z-20 flex flex-col justify-end pointer-events-none transition-opacity duration-500 ${showModalUI ? 'opacity-100' : 'opacity-0'}`}>
              <div className="w-full origin-bottom-right scale-[0.9]">
                <div className="flex flex-col gap-1 mb-5 pointer-events-auto">
                  <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">{String(selectedNodeDetails.en)}</h2>
                  <div className="flex items-center gap-3"><span className="text-xl text-slate-300 font-medium tracking-tight drop-shadow-md">{String(selectedNodeDetails.zh)}</span></div>
                </div>
                <div className="bg-black/40 backdrop-blur-2xl border border-white/10 p-6 md:p-8 rounded-3xl shadow-xl w-full shrink-0 pointer-events-auto">
                  <ModalVocabularySlot node={selectedNodeDetails} onLoadingChange={handleCardDataLoading} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {chattingNode && <EntityChatModal node={chattingNode} onClose={()=>setChattingNode(null)} />}

      {isGameMode && (
        <div className={onboardingStep === 4 ? 'z-[500] relative' : ''}>
          <MindCabinet
            isOpen={showCabinet}
            onClose={() => setShowCabinet(false)}
            cabinet={cabinet}
            onDrop={handleCabinetDrop}
            onRemove={handleCabinetRemove}
            synergyGhosts={synergyGhosts}
          />
        </div>
      )}
      
      {hasStartedExploring && isGameMode && !gameResult && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[90] flex flex-col items-center pointer-events-auto">
          {!isBenchExpanded ? (
            <button
              onClick={() => setIsBenchExpanded(true)}
              className="flex items-center gap-2 px-5 py-3 bg-slate-950/70 backdrop-blur-xl border border-amber-500/40 text-amber-300 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:bg-slate-950/90 hover:scale-105 transition-all"
            >
              <Zap size={18} />
              <span className="text-sm font-bold tracking-wider">炼金术台</span>
            </button>
          ) : (
            <div className="relative flex items-center gap-3 px-6 py-4 bg-slate-950/70 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom-4 fade-in">
              <button
                onClick={() => setIsBenchExpanded(false)}
                className="absolute -top-2 -right-2 p-1.5 bg-slate-950 border border-white/[0.08] text-slate-400 hover:text-white rounded-full transition-colors shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
              >
                <X size={12} />
              </button>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropToSlot(e, 0)}
                onClick={() => setAlchemySlots(prev => { const n=[...prev]; n[0]=null; return n; })}
                className={`w-20 h-24 rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all select-none relative overflow-hidden ${alchemySlots[0] ? 'bg-amber-500/10 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.35)]' : 'bg-slate-900/50 border-white/[0.08] text-slate-600'} ${(onboardingStep === 1 && !alchemySlots[0]) || (onboardingStep === 0 && !alchemySlots[0]) ? 'z-[500] relative ring-4 ring-amber-400 animate-pulse' : ''}`}
                title={alchemySlots[0] ? `取出 ${alchemySlots[0].zh}` : '拖入节点'}
              >
                {!alchemySlots[0] && <div className="absolute inset-0 opacity-40 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[length:12px_12px]" />}
                {alchemySlots[0] ? (
                  <span className="text-xs font-bold text-center px-1 leading-tight">{alchemySlots[0].zh}</span>
                ) : (
                  <span className="text-2xl font-light">+</span>
                )}
              </div>

              <button
                onClick={handleSynthFromBench}
                disabled={!alchemySlots[0] || !alchemySlots[1]}
                className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center transition-all border-2 ${alchemySlots[0] && alchemySlots[1] ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white border-amber-200 shadow-[0_0_30px_rgba(245,158,11,0.4)] animate-pulse' : 'bg-slate-800 text-slate-500 border-slate-600'} ${onboardingStep === 2 ? 'z-[500] relative ring-4 ring-amber-400 animate-pulse' : ''}`}
              >
                <Zap size={24} />
              </button>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropToSlot(e, 1)}
                onClick={() => setAlchemySlots(prev => { const n=[...prev]; n[1]=null; return n; })}
                className={`w-20 h-24 rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all select-none relative overflow-hidden ${alchemySlots[1] ? 'bg-amber-500/10 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.35)]' : 'bg-slate-900/50 border-white/[0.08] text-slate-600'} ${(onboardingStep === 1 && !alchemySlots[1]) || (onboardingStep === 0 && !alchemySlots[1]) ? 'z-[500] relative ring-4 ring-amber-400 animate-pulse' : ''}`}
                title={alchemySlots[1] ? `取出 ${alchemySlots[1].zh}` : '拖入节点'}
              >
                {!alchemySlots[1] && <div className="absolute inset-0 opacity-40 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[length:12px_12px]" />}
                {alchemySlots[1] ? (
                  <span className="text-xs font-bold text-center px-1 leading-tight">{alchemySlots[1].zh}</span>
                ) : (
                  <span className="text-2xl font-light">+</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {isGameMode && onboardingStep >= 0 && (
        <SpotlightGuide step={onboardingStep} onSkip={finishOnboarding} />
      )}

      {!isGameMode && !hasStartedExploring && (
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 flex gap-4 z-30">
          <div className="flex-1 bg-slate-900/80 backdrop-blur-xl border border-white/20 rounded-full px-8 flex items-center">
            <Search className="text-emerald-500 mr-4" />
            <input value={inputText} onChange={e=>setInputText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&processTopicOrInput(inputText)} className="bg-transparent border-none flex-1 py-4 text-lg text-white outline-none" placeholder="输入任意概念 (如: 量子力学, 细胞壁)..." />
          </div>
          <button onClick={()=>processTopicOrInput(inputText)} className="p-4 bg-emerald-600 rounded-full text-white shadow-2xl hover:scale-110 transition-transform"><Send/></button>
        </div>
      )}
    </div>
  );
}

