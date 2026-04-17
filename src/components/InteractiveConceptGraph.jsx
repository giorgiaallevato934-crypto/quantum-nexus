import React, { memo, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { imageCache, updateImageCache } from '../utils/imageCache.js';
import { getSeededRandom } from '../utils/helpers.js';
import GraphNode from './GraphNode.jsx';

const SpatialAxesBackground = memo(({ axes, projectionMode }) => {
  if (!axes) return null;
  return (
    <g className="pointer-events-none opacity-60 transition-all duration-[600ms]">
      {/* 坐标原点发光标记 */}
      <circle cx="0" cy="0" r="15" fill="#ffffff" opacity="0.2" className="animate-pulse" />
      <circle cx="0" cy="0" r="4" fill="#ffffff" opacity="0.8" />

      {/* 动态渲染轴，根据视角隐藏不需要的轴 */}
      {(projectionMode === 'XYZ' || projectionMode === 'XY' || projectionMode === 'XZ') && (
        <g style={{ filter: 'drop-shadow(0px 0px 8px rgba(248,113,113,0.8))' }}>
          <line x1="-2000" y1="0" x2="2000" y2="0" stroke="#f87171" strokeWidth="4" strokeDasharray="15,15" />
          <text x="1900" y="-30" fill="#000" fontSize="36" fontWeight="900" textAnchor="end" stroke="#000" strokeWidth="6">{axes.x} (+)</text>
          <text x="1900" y="-30" fill="#fca5a5" fontSize="36" fontWeight="900" textAnchor="end">{axes.x} (+)</text>
          <text x="-1900" y="-30" fill="#000" fontSize="36" fontWeight="900" textAnchor="start" stroke="#000" strokeWidth="6">{axes.x} (-)</text>
          <text x="-1900" y="-30" fill="#fca5a5" fontSize="36" fontWeight="900" textAnchor="start">{axes.x} (-)</text>
        </g>
      )}
      
      {(projectionMode === 'XYZ' || projectionMode === 'XY' || projectionMode === 'YZ') && (
        <g style={{ filter: 'drop-shadow(0px 0px 8px rgba(96,165,250,0.8))' }}>
          <line x1="0" y1="-2000" x2="0" y2="2000" stroke="#60a5fa" strokeWidth="4" strokeDasharray="15,15" />
          <text x="30" y="-1900" fill="#000" fontSize="36" fontWeight="900" stroke="#000" strokeWidth="6">{axes.y} (+)</text>
          <text x="30" y="-1900" fill="#93c5fd" fontSize="36" fontWeight="900">{axes.y} (+)</text>
          <text x="30" y="1900" fill="#000" fontSize="36" fontWeight="900" stroke="#000" strokeWidth="6">{axes.y} (-)</text>
          <text x="30" y="1900" fill="#93c5fd" fontSize="36" fontWeight="900">{axes.y} (-)</text>
        </g>
      )}
      
      {(projectionMode === 'XYZ' || projectionMode === 'XZ' || projectionMode === 'YZ') && (
        <g style={{ filter: 'drop-shadow(0px 0px 8px rgba(52,211,153,0.8))' }}>
          <line x1="-1500" y1="1500" x2="1500" y2="-1500" stroke="#34d399" strokeWidth="4" strokeDasharray="15,15" />
          <text x="1400" y="-1530" fill="#000" fontSize="36" fontWeight="900" textAnchor="end" stroke="#000" strokeWidth="6">{axes.z} (+)</text>
          <text x="1400" y="-1530" fill="#6ee7b7" fontSize="36" fontWeight="900" textAnchor="end">{axes.z} (+)</text>
          <text x="-1400" y="1530" fill="#000" fontSize="36" fontWeight="900" textAnchor="start" stroke="#000" strokeWidth="6">{axes.z} (-)</text>
          <text x="-1400" y="1530" fill="#6ee7b7" fontSize="36" fontWeight="900" textAnchor="start">{axes.z} (-)</text>
        </g>
      )}
    </g>
  );
});
// ==========================================
// 分形树状图谱与空间网格渲染引擎
// ==========================================
const InteractiveConceptGraph = memo(({ data, isGameMode, onNodeClick, aiThinkingState, permanentLinks, gameResult }) => {
  const transformRef = useRef({ x: 0, y: 0, scale: 0.3 });
  const dragState = useRef({ isDragging: false, startX: 0, startY: 0 });
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const [langToggle, setLangToggle] = useState('zh');
  // 新增：投影模式状态
  const [projectionMode, setProjectionMode] = useState('XYZ');

  useEffect(() => {
    const timer = setInterval(() => { setLangToggle(prev => prev === 'zh' ? 'en' : 'zh'); }, 5000);
    return () => clearInterval(timer);
  }, []);

  const applyTransform = useCallback((newTransform) => {
    transformRef.current = newTransform;
    if (containerRef.current) { containerRef.current.style.transform = `translate(${newTransform.x}px, ${newTransform.y}px) scale(${newTransform.scale})`; }
  }, []);

  useEffect(() => { applyTransform(transformRef.current); }, [applyTransform]);

  const resetView = () => applyTransform({ x: 0, y: 0, scale: 0.8 });

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const scaleAdjust = e.deltaY > 0 ? 0.9 : 1.1;
    applyTransform({ ...transformRef.current, scale: Math.min(Math.max(0.2, transformRef.current.scale * scaleAdjust), 3) });
  }, [applyTransform]);

  // 使用原生事件监听来支持 passive: false
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handlePointerDown = (e) => {
    dragState.current.isDragging = true;
    dragState.current.startX = e.clientX - transformRef.current.x;
    dragState.current.startY = e.clientY - transformRef.current.y;
    if (wrapperRef.current) wrapperRef.current.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.isDragging) return;
    applyTransform({ ...transformRef.current, x: e.clientX - dragState.current.startX, y: e.clientY - dragState.current.startY });
  };

  const handlePointerUp = () => {
    dragState.current.isDragging = false;
    if (wrapperRef.current) wrapperRef.current.style.cursor = 'grab';
  };

  const { nodes, links, axes } = useMemo(() => {
    if (!data) return { nodes: [], links: [], axes: null };
    
    const isSpatial = data && data.isSpatial;
    const dataArray = isSpatial ? data.nodes : (Array.isArray(data) ? data : []);
    const domainAxes = isSpatial ? data.axes : null;

    if (!dataArray || dataArray.length === 0) {
      console.log('Empty dataArray');
      return { nodes: [], links: [], axes: null };
    }

    // 游戏模式：节点通过 3D val 投影到当前视角
    if (isGameMode) {
      const projectedNodes = dataArray.map(node => {
        const val = node.val || [node.x || 0, node.y || 0, 0];
        const S = 1.7;
        const x = val[0], y = val[1], z = val[2];
        let px = 0, py = 0;
        const jitterX = (getSeededRandom(node.id + 'x') - 0.5) * 50;
        const jitterY = (getSeededRandom(node.id + 'y') - 0.5) * 50;
        if (projectionMode === 'XYZ') {
          px = (x - y) * Math.cos(Math.PI / 6) * S + jitterX;
          py = ((x + y) * Math.sin(Math.PI / 6) - z) * S + jitterY;
        } else if (projectionMode === 'XY') {
          px = x * S + jitterX;
          py = -y * S + jitterY;
        } else if (projectionMode === 'XZ') {
          px = x * S + jitterX;
          py = -z * S + jitterY;
        } else if (projectionMode === 'YZ') {
          px = y * S + jitterX;
          py = -z * S + jitterY;
        }
        return {
          ...node,
          x: px,
          y: py,
          size: node.size || 100,
          opacity: 1
        };
      });
      const MAX_BRIGHT = 5;
      const MAX_VISIBLE = 12;
      const sortedPermLinks = [...(permanentLinks || [])].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const bundleMap = new Map();
      sortedPermLinks.forEach((l, i) => {
        if (i >= MAX_VISIBLE) return;
        if (!bundleMap.has(l.targetId)) bundleMap.set(l.targetId, []);
        bundleMap.get(l.targetId).push({ ...l, index: i });
      });
      const gameLinks = [];
      bundleMap.forEach((group) => {
        const oldestIndex = group[group.length - 1].index;
        let opacity = 0.85;
        let width = 3.5;
        if (oldestIndex >= MAX_BRIGHT) {
          const t = (oldestIndex - MAX_BRIGHT) / (MAX_VISIBLE - MAX_BRIGHT);
          opacity = 0.85 - t * 0.75;
          width = 3.5 - t * 3;
        }
        group.forEach(g => {
          gameLinks.push({
            sourceId: g.sourceId,
            targetId: g.targetId,
            type: 'synthesis',
            isPermanent: true,
            fadeOpacity: opacity,
            fadeWidth: width
          });
        });
      });
      return { nodes: projectedNodes, links: gameLinks, axes: { x: '物质 (Matter)', y: '能量 (Energy)', z: '信息 (Information)' } };
    }

    const flatNodes = [];
    const flatLinks = [];
    const aesthetics = { sizes: [180, 110, 70, 45], opacities: [1, 0.95, 0.85, 0.75] };

    if (isSpatial) {
      // Plan B: 空间投影变换渲染算法
      const traverseSpatial = (node, parentId, depth = 0) => {
        const id = node.id || 'node-' + Math.random().toString(36).substr(2, 9);
        node.id = id;
        
        let px = 0, py = 0, zScale = 1;
        const S = 4; // 全局放大系数 - 减小以让节点更紧凑
        
        if (node.val && node.val.length >= 3) {
          const x = node.val[0];
          const y = node.val[1];
          const z = node.val[2];
          
          // 伪随机微小偏移防完全重叠
          const jitterX = (getSeededRandom(id + 'x') - 0.5) * 40;
          const jitterY = (getSeededRandom(id + 'y') - 0.5) * 40;

          if (projectionMode === 'XYZ') {
            // 等距视角 (Isometric Projection)
            px = (x - y) * Math.cos(Math.PI / 6) * S + jitterX;
            py = ((x + y) * Math.sin(Math.PI / 6) - z) * S + jitterY;
            zScale = 1 + (x + y + z) / 600; // 综合深度
          } else if (projectionMode === 'XY') {
            px = x * S + jitterX;
            py = -y * S + jitterY;
            zScale = 1 + z / 200;
          } else if (projectionMode === 'XZ') {
            px = x * S + jitterX;
            py = -z * S + jitterY;
            zScale = 1 + y / 200;
          } else if (projectionMode === 'YZ') {
            px = y * S + jitterX;
            py = -z * S + jitterY;
            zScale = 1 + x / 200;
          }
        } else {
          // Fallback if missing val completely
          px = (Math.random() - 0.5) * 400;
          py = (Math.random() - 0.5) * 400;
        }

        const safeDepth = Math.min(depth, 3);
        flatNodes.push({ 
          ...node, id, 
          x: px, y: py, 
          size: aesthetics.sizes[safeDepth] * zScale, 
          depth: depth, 
          opacity: aesthetics.opacities[safeDepth] 
        });

        if (parentId) flatLinks.push({ source: parentId, target: id, depth: depth });
        if (node.children) node.children.forEach(c => traverseSpatial(c, id, depth + 1));
      };
      
      dataArray.forEach(root => traverseSpatial(root, null, 0));
    } else {
      // 传统的极坐标发散树状渲染
      const N = dataArray.length;
      const R = N > 1 ? 400 + (N - 2) * 150 : 0; 
      dataArray.forEach((rootConcept, graphIndex) => {
        const angle = graphIndex * (2 * Math.PI / N) - Math.PI / 2;
        const offsetX = R * Math.cos(angle);
        const offsetY = R * Math.sin(angle);

        const traverse = (node, depth, x, y, parentAngle, angleRange, currentRadius, parentId) => {
          const id = node.id || 'node-' + Math.random().toString(36).substr(2, 9); 
          node.id = id; 
          const safeDepth = Math.min(depth, 3);
          flatNodes.push({ ...node, id, x, y, size: aesthetics.sizes[safeDepth], depth, opacity: aesthetics.opacities[safeDepth] });
          if (parentId) flatLinks.push({ source: parentId, target: id, depth, x1: x, y1: y });

          if (node.children && node.children.length > 0) {
            const numChildren = node.children.length;
            node.children.forEach((child, i) => {
              let childAngle = depth === 0 ? i * (2 * Math.PI / numChildren) : (numChildren === 1 ? parentAngle : (parentAngle - angleRange / 2) + i * (angleRange / (numChildren - 1)));
              childAngle += (Math.random() - 0.5) * 0.25;
              traverse(child, depth + 1, x + Math.cos(childAngle) * currentRadius, y + Math.sin(childAngle) * currentRadius, childAngle, angleRange * 0.6, currentRadius * 0.7, id);
            });
          }
        };
        traverse(rootConcept, 0, offsetX, offsetY, 0, Math.PI * 2, 320, null);
      });
    }

    flatLinks.forEach(link => {
      const sourceNode = flatNodes.find(n => n.id === link.source);
      if (sourceNode) { link.x2 = sourceNode.x; link.y2 = sourceNode.y; }
    });

    return { nodes: flatNodes, links: flatLinks, axes: domainAxes };
  }, [data, isGameMode, projectionMode, permanentLinks]);

  useEffect(() => {
    nodes.forEach(n => {
      if (!imageCache.has(n.id)) updateImageCache(n.id, { status: 'idle', url: null });
    });
  }, [nodes, isGameMode]);

  const getLinkColor = (depth) => {
    switch(depth) {
      case 1: return "rgba(255,255,255,0.4)"; 
      case 2: return "rgba(255,255,255,0.2)"; 
      case 3: return "rgba(255,255,255,0.1)"; 
      default: return "rgba(255,255,255,0.05)"; 
    }
  };

  // 检查是否有数据可显示
  const hasData = data && (
    (Array.isArray(data) && data.length > 0) || 
    (data.nodes && data.nodes.length > 0)
  );
  
  if (!hasData && !isGameMode) return null;

  return (
    <div ref={wrapperRef} className="absolute inset-0 z-0 overflow-hidden" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp} style={{ cursor: 'grab', touchAction: 'none' }}>
      
      {/* 注入全局动画样式 */}
      <style dangerouslySetInnerHTML={{__html:`
        @keyframes shrink { from { width: 100%; } to { width: 0%; } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-10px); } 75% { transform: translateX(10px); } }
        @keyframes flow-line { to { stroke-dashoffset: -20; } }
        @keyframes text-glitch {
          0% { opacity: 1; transform: translate(0); }
          20% { opacity: 0.8; transform: translate(-2px, 1px); }
          40% { opacity: 1; transform: translate(2px, -1px); }
          60% { opacity: 0.9; transform: translate(-1px, 2px); }
          80% { opacity: 1; transform: translate(1px, -2px); }
          100% { opacity: 1; transform: translate(0); }
        }
        /* 统一投影切换动画 - 节点和连接线同步 */
        .projection-transition {
          transition: all 800ms cubic-bezier(0.4, 0, 0.2, 1);
        }
        .projection-transition-fast {
          transition: all 600ms cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}}/>

      {axes && (
        <div className="absolute top-40 right-8 z-[80] flex items-center h-10 bg-slate-950/60 backdrop-blur-2xl border border-white/[0.08] rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] pointer-events-auto p-1">
          {['XY', 'XZ', 'YZ', 'XYZ'].map(mode => (
            <button
              key={mode}
              onClick={() => setProjectionMode(mode)}
              className={`relative w-12 h-8 rounded-lg text-xs font-bold tracking-widest transition-all duration-300 ${projectionMode === mode ? 'bg-emerald-500/15 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              {mode}
              {projectionMode === mode && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />}
            </button>
          ))}
        </div>
      )}

      <div className="absolute bottom-12 left-8 z-[80] flex flex-col gap-1 p-1.5 bg-slate-950/60 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] pointer-events-auto">
        <button onClick={() => { const c = transformRef.current; applyTransform({...c, scale: Math.min(c.scale * 1.2, 3)}); }} className="p-2.5 bg-transparent hover:bg-white/10 text-white rounded-xl transition-all duration-300"><ZoomIn size={18} strokeWidth={2.5} /></button>
        <button onClick={() => { const c = transformRef.current; applyTransform({...c, scale: Math.max(c.scale * 0.8, 0.2)}); }} className="p-2.5 bg-transparent hover:bg-white/10 text-white rounded-xl transition-all duration-300"><ZoomOut size={18} strokeWidth={2.5} /></button>
        <button onClick={resetView} className="p-2.5 bg-transparent hover:bg-white/10 text-white rounded-xl transition-all duration-300"><Maximize size={18} strokeWidth={2.5} /></button>
      </div>

      <div ref={containerRef} 
        className="absolute top-1/2 left-1/2 flex items-center justify-center z-[50]"
        style={{ width: 0, height: 0 }}
      >
        <svg className="absolute pointer-events-none" style={{ width: '8000px', height: '8000px', left: '-4000px', top: '-4000px', overflow: 'visible' }}>
          <g transform="translate(4000, 4000)">
            
            <SpatialAxesBackground axes={axes} projectionMode={projectionMode} />

            {links.map((link, index) => {
              const isSynthesis = link.type === 'synthesis';
              let x1 = link.x1, y1 = link.y1, x2 = link.x2, y2 = link.y2;
              
              if (isGameMode || isSynthesis || axes) {
                const sNode = nodes.find(n => n.id === link.sourceId || n.id === link.source);
                const tNode = nodes.find(n => n.id === link.targetId || n.id === link.target);
                if (!sNode || !tNode) return null;
                x1 = sNode.x; y1 = sNode.y; x2 = tNode.x; y2 = tNode.y;
              }
              
              if (x1 == null || y1 == null || x2 == null || y2 == null) return null;

              if (isSynthesis) {
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.sqrt(dx*dx + dy*dy) || 1;
                const tNode = nodes.find(n => n.id === link.targetId);
                const offset = (tNode?.size || 100) * 0.5 + 10;
                const ratio = Math.max(0, (len - offset) / len);
                const ax = x1 + dx * ratio;
                const ay = y1 + dy * ratio;
                const pathStr = `M${x1},${y1} L${ax},${ay}`;
                return (
                  <g key={`link-${index}`} className="projection-transition">
                    <line 
                      x1={x1} y1={y1} x2={ax} y2={ay} 
                      stroke="#00F2FE" 
                      strokeWidth={link.fadeWidth ?? 3.5}
                      strokeOpacity={link.fadeOpacity ?? 0.85}
                      strokeLinecap="round"
                      strokeDasharray="8, 12" 
                      style={{ animation: 'flow-line 1s linear infinite' }}
                    />
                    <polygon
                      points="0,-9 22,0 0,9"
                      fill="#00F2FE"
                      opacity={link.fadeOpacity ?? 0.85}
                    >
                      <animateMotion
                        path={pathStr}
                        dur="1s"
                        repeatCount="indefinite"
                        rotate="auto"
                      />
                    </polygon>
                  </g>
                );
              }

              return (
                <line 
                  key={`link-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} 
                  stroke={link.sourceId ? "#F59E0B" : getLinkColor(link.depth)} 
                  strokeWidth={link.sourceId ? 2 : Math.max(1, 3 - link.depth * 0.5)} 
                  strokeOpacity={link.sourceId ? 0.75 : 1} 
                  strokeDasharray={link.depth > 1 || link.sourceId ? "6,6" : "none"} 
                  className={link.sourceId ? "drop-shadow-[0_0_10px_rgba(245,158,11,0.6)] projection-transition" : "projection-transition-fast"} 
                />
              );
            })}
            
          </g>
        </svg>

        {nodes.map((node, index) => (
          <GraphNode 
            key={node.id} node={node} onNodeClick={onNodeClick} index={index} 
            langToggle={langToggle}
            isGameMode={isGameMode}
            gameResult={gameResult}
          />
        ))}
      </div>
    </div>
  );
});

export default InteractiveConceptGraph;
