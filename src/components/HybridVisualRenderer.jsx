import React, { memo, useState, useEffect } from 'react';
import { Loader2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { dictCache, wikiCache } from '../utils/imageCache.js';
import { fetchJsonDeepSeek, triggerImageGen } from '../utils/api.js';
import { PREDEFINED_WIKIS } from '../data/wikis.js';
import { DEEPSEEK_API_KEY } from '../config/constants.js';


// 图片已禁�?- 返回纯色背景
const HybridVisualRenderer = memo(({ node, imgUrl, imgState }) => {
  // 只接�?props，不自己订阅状态，避免循环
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
// 详情�?- 按需生成教学记忆卡片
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
  if (node.isSynthesized) {
    return <CorruptedDataView />;
  }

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
      } catch (e) {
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
                } catch(e) {}
              }
            }
          }
          wikiCache.set(node.id, fullText);
          if (isMounted) setWikiLoading(false);
        } catch (e) {
          if (isMounted) { setWikiData(`科普模块连接异常: ${e.message}`); setWikiLoading(false); }
          console.error('[DeepSeek Wiki]', e.message);
        }
      };
      fetchWikiStream();
      return () => { isMounted = false; };
    }
  }, [node.id, node.en, node.zh, wikiLoading]);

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
