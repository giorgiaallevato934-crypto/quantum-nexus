import React, { memo, useState, useEffect } from 'react';
import { MousePointerClick } from 'lucide-react';
import { imageCache, imageListeners, updateImageCache } from '../utils/imageCache.js';

const GraphNode = memo(({ node, onNodeClick, langToggle, isGameMode, gameResult }) => {
  const [imgState, setImgState] = useState(imageCache.get(node.id) || { status: 'idle', url: null });
  const [isHovered, setIsHovered] = useState(false);

  const handleDragStart = (e) => {
    e.dataTransfer.setData('application/json', JSON.stringify(node));
    e.dataTransfer.effectAllowed = 'copy';
    const scale = 0.28;
    const size = displaySize * scale;
    const el = document.createElement('div');
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.borderRadius = '9999px';
    const isSynth = node.isSynthesized;
    el.style.background = 'rgba(2,6,23,0.9)';
    el.style.border = `2px solid ${isSynth ? 'rgba(251,191,36,0.7)' : 'rgba(34,211,238,0.7)'}`;
    el.style.boxShadow = `0 0 20px ${isSynth ? 'rgba(251,191,36,0.35)' : 'rgba(34,211,238,0.35)'}`;
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.flexDirection = 'column';
    el.style.position = 'fixed';
    el.style.top = '-1000px';
    el.style.left = '-1000px';
    el.style.pointerEvents = 'none';

    const zhStr = String(node.zh);
    const enStr = String(node.en).toUpperCase();
    const zhSize = Math.max(10, Math.min(displaySize / 5.5, (displaySize * 0.65) / Math.max(1, zhStr.length))) * 0.95 * scale;
    const enSize = Math.max(8, Math.min(displaySize / 9, (displaySize * 0.8) / Math.max(1, enStr.length))) * 0.95 * scale;

    const zhSpan = document.createElement('span');
    zhSpan.textContent = zhStr;
    zhSpan.style.color = 'white';
    zhSpan.style.fontWeight = 'bold';
    zhSpan.style.textAlign = 'center';
    zhSpan.style.lineHeight = '1.2';
    zhSpan.style.padding = '0 4px';
    zhSpan.style.fontSize = zhSize + 'px';

    const enSpan = document.createElement('span');
    enSpan.textContent = enStr;
    enSpan.style.color = node.isSynthesized ? '#fbbf24' : '#22d3ee';
    enSpan.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    enSpan.style.textAlign = 'center';
    enSpan.style.letterSpacing = '0.05em';
    enSpan.style.marginTop = '2px';
    enSpan.style.fontSize = enSize + 'px';

    el.appendChild(zhSpan);
    el.appendChild(enSpan);
    document.body.appendChild(el);
    e.dataTransfer.setDragImage(el, size / 2, size / 2);
    requestAnimationFrame(() => document.body.removeChild(el));
  };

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



  const getNodeStyles = (depth) => {
    if (isGameMode) {
      if (node.isSynthesized) {
        return "border-[2px] border-amber-400/70 bg-slate-950/80 shadow-[0_0_20px_rgba(245,158,11,0.35)] hover:scale-[1.08] hover:bg-slate-950 hover:border-amber-300";
      }
      return "border-[2px] border-cyan-400/60 bg-slate-950/80 shadow-[0_0_20px_rgba(34,211,238,0.25)] hover:scale-[1.08] hover:bg-slate-950 hover:border-cyan-300";
    }
    
    switch(depth) {
      case 0: return "border-[2px] border-emerald-500/60 bg-black/60 shadow-[0_0_30px_rgba(16,185,129,0.3)] hover:scale-[1.02] hover:bg-black/80";
      case 1: return "border-[1px] border-blue-400/50 bg-black/50 shadow-[0_0_20px_rgba(59,130,246,0.2)] hover:scale-[1.02] hover:bg-black/70";
      case 2: return "border-[1px] border-indigo-400/40 bg-black/40 shadow-sm hover:scale-[1.02] hover:bg-black/60";
      default: return "border-[1px] border-slate-500/30 bg-black/30 shadow-sm hover:scale-[1.02] hover:bg-black/50";
    }
  };

  const isHoverModeApplicable = false; 
  const displaySize = node.size || 100;
  const zIndexClass = isHovered ? 'z-50' : (node.depth === 0 || isGameMode ? 'z-30' : node.depth === 1 ? 'z-20' : 'z-10');

  const renderUnknownNodeText = () => {
    const zhStr = String(node.zh);
    const enStr = String(node.en).toUpperCase();
    const dynamicZhSize = Math.max(10, Math.min(displaySize / 5.5, (displaySize * 0.65) / Math.max(1, zhStr.length))) * 0.95;
    const dynamicEnSize = Math.max(8, Math.min(displaySize / 9, (displaySize * 0.8) / Math.max(1, enStr.length))) * 0.95;

    return (
      <div className="relative flex flex-col items-center justify-center w-full h-full">
        <span className="text-white font-bold text-center break-words leading-tight drop-shadow-md px-1" style={{ fontSize: dynamicZhSize }}>{zhStr}</span>
        <span className="text-emerald-400 font-mono text-center tracking-widest break-words leading-tight drop-shadow-md mt-0.5 px-1" style={{ fontSize: dynamicEnSize }}>{enStr}</span>
        {!isGameMode && <MousePointerClick className="absolute bottom-2 md:bottom-3 w-4 h-4 text-emerald-400 opacity-0 -translate-y-2 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none" />}
      </div>
    );
  };

  return (
    <div 
      className="absolute flex flex-col items-center justify-center group"
      style={{ 
        transform: `translate(${node.x}px, ${node.y}px)`,
        width: displaySize,
        height: displaySize + 40,
        zIndex: isHovered ? 100 : (10 - (node.depth || 0))
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        className={`relative rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 ${getNodeStyles(node.depth)} ${isHovered ? 'scale-[1.08]' : 'scale-100'} ${zIndexClass}`}
        style={{ 
          width: displaySize, 
          height: displaySize
        }}
        onClick={() => onNodeClick(node)}
        draggable={!!isGameMode && !gameResult}
        onDragStart={handleDragStart}
      >
        {isGameMode && <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.12),transparent_60%)] pointer-events-none" />}
        {renderUnknownNodeText()}
      </div>
    </div>
  );
});

// ==========================================
// 空间坐标轴背景渲染器 (Plan B - UI强化版)
// ==========================================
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

export default GraphNode;
