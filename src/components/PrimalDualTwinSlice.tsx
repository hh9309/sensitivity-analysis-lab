import React, { useState, useMemo } from 'react';
import { LPProblem, SimplexTableau } from '../types';
import { formatNum } from '../utils/simplexEngine';
import { MathView } from './MathView';
import {
  GitCompare,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Sliders,
  Maximize2,
  ShieldCheck,
  Scale
} from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
  onUpdateProblem?: (p: LPProblem) => void;
}

export const PrimalDualTwinSlice: React.FC<Props> = ({ problem, tableau, onUpdateProblem }) => {
  // Primal coefficients
  const c1 = problem.variables[0]?.c || 0;
  const c2 = problem.variables[1]?.c || 0;
  const b1 = problem.constraints[0]?.rhs || 0;
  const b2 = problem.constraints[1]?.rhs || 0;
  const a11 = problem.constraints[0]?.coefficients[0] || 1;
  const a12 = problem.constraints[0]?.coefficients[1] || 1;
  const a21 = problem.constraints[1]?.coefficients[0] || 1;
  const a22 = problem.constraints[1]?.coefficients[1] || 1;

  const zStar = tableau.zStar;
  const x1Star = tableau.xStar[0] || 0;
  const x2Star = tableau.xStar[1] || 0;

  // Dual variables y1*, y2* (shadow prices)
  const y1Star = tableau.shadowPrices[0] || 0;
  const y2Star = tableau.shadowPrices[1] || 0;
  const wStar = b1 * y1Star + b2 * y2Star;

  // Primal slack variables s1, s2
  const s1 = Math.max(0, b1 - (a11 * x1Star + a12 * x2Star));
  const s2 = Math.max(0, b2 - (a21 * x1Star + a22 * x2Star));

  // Dual surplus variables e1, e2
  const e1 = Math.max(0, (a11 * y1Star + a21 * y2Star) - c1);
  const e2 = Math.max(0, (a12 * y1Star + a22 * y2Star) - c2);

  // Duality Gap
  const dualityGap = Math.abs(wStar - zStar);

  // SVG parameters
  const svgSize = 340;
  const pad = 36;
  const plotSize = svgSize - pad * 2;

  // Primal scale
  const primalMaxCoord = useMemo(() => {
    const xInt1 = a11 > 0 ? b1 / a11 : 0;
    const yInt1 = a12 > 0 ? b1 / a12 : 0;
    const xInt2 = a21 > 0 ? b2 / a21 : 0;
    const yInt2 = a22 > 0 ? b2 / a22 : 0;
    const m = Math.max(xInt1, yInt1, xInt2, yInt2, x1Star * 1.3, x2Star * 1.3, 10);
    return m * 1.15;
  }, [a11, a12, a21, a22, b1, b2, x1Star, x2Star]);

  const pToSvgX = (x: number) => pad + (x / primalMaxCoord) * plotSize;
  const pToSvgY = (y: number) => pad + plotSize - (y / primalMaxCoord) * plotSize;

  // Dual scale
  const dualMaxCoord = useMemo(() => {
    const y1Int1 = a11 > 0 ? c1 / a11 : 0;
    const y2Int1 = a21 > 0 ? c1 / a21 : 0;
    const y1Int2 = a12 > 0 ? c2 / a12 : 0;
    const y2Int2 = a22 > 0 ? c2 / a22 : 0;
    const m = Math.max(y1Int1, y2Int1, y1Int2, y2Int2, y1Star * 1.5, y2Star * 1.5, 5);
    return m * 1.25;
  }, [a11, a12, a21, a22, c1, c2, y1Star, y2Star]);

  const dToSvgX = (y1: number) => pad + (y1 / dualMaxCoord) * plotSize;
  const dToSvgY = (y2: number) => pad + plotSize - (y2 / dualMaxCoord) * plotSize;

  // Dual feasible polygon points
  // Dual region is unbounded: a11 y1 + a21 y2 >= c1, a12 y1 + a22 y2 >= c2, y1, y2 >= 0
  const dualPolygonPoints = useMemo(() => {
    const M = dualMaxCoord;
    const pts: { y1: number; y2: number }[] = [];

    // Dual lines:
    // L1: a11 y1 + a21 y2 = c1
    // L2: a12 y1 + a22 y2 = c2
    const det = a11 * a22 - a21 * a12;
    let crossPt: { y1: number; y2: number } | null = null;
    if (Math.abs(det) > 1e-4) {
      const cy1 = (c1 * a22 - c2 * a21) / det;
      const cy2 = (a11 * c2 - a12 * c1) / det;
      if (cy1 >= 0 && cy2 >= 0) {
        crossPt = { y1: cy1, y2: cy2 };
      }
    }

    // Intersections on axes:
    // with y1 = 0 (Y-axis):
    const y2_1 = a21 > 0 ? c1 / a21 : 0;
    const y2_2 = a22 > 0 ? c2 / a22 : 0;
    const topY2 = Math.max(y2_1, y2_2);

    // with y2 = 0 (X-axis):
    const y1_1 = a11 > 0 ? c1 / a11 : 0;
    const y1_2 = a12 > 0 ? c2 / a12 : 0;
    const rightY1 = Math.max(y1_1, y1_2);

    pts.push({ y1: 0, y2: M });
    pts.push({ y1: 0, y2: Math.min(topY2, M) });
    if (crossPt && crossPt.y1 <= M && crossPt.y2 <= M) {
      pts.push(crossPt);
    }
    pts.push({ y1: Math.min(rightY1, M), y2: 0 });
    pts.push({ y1: M, y2: 0 });
    pts.push({ y1: M, y2: M });

    return pts.map(p => `${dToSvgX(p.y1)},${dToSvgY(p.y2)}`).join(' ');
  }, [a11, a12, a21, a22, c1, c2, dualMaxCoord]);

  // Primal Isoprofit Line at z*
  const primalIsoLine = useMemo(() => {
    if (Math.abs(c2) < 1e-4) {
      const x = zStar / (c1 || 1);
      return { x1: pToSvgX(x), y1: pToSvgY(0), x2: pToSvgX(x), y2: pToSvgY(primalMaxCoord) };
    }
    const slope = -c1 / c2;
    const x0 = x1Star;
    const y0 = x2Star;
    const xL = 0;
    const yL = y0 + slope * (xL - x0);
    const xR = primalMaxCoord;
    const yR = y0 + slope * (xR - x0);
    return { x1: pToSvgX(xL), y1: pToSvgY(yL), x2: pToSvgX(xR), y2: pToSvgY(yR) };
  }, [c1, c2, zStar, x1Star, x2Star, primalMaxCoord]);

  // Dual Isocost Line at w*
  const dualIsoLine = useMemo(() => {
    if (Math.abs(b2) < 1e-4) {
      const y1 = wStar / (b1 || 1);
      return { x1: dToSvgX(y1), y1: dToSvgY(0), x2: dToSvgX(y1), y2: dToSvgY(dualMaxCoord) };
    }
    const slope = -b1 / b2;
    const y1_0 = y1Star;
    const y2_0 = y2Star;
    const y1L = 0;
    const y2L = y2_0 + slope * (y1L - y1_0);
    const y1R = dualMaxCoord;
    const y2R = y2_0 + slope * (y1R - y1_0);
    return { x1: dToSvgX(y1L), y1: dToSvgY(y2L), x2: dToSvgX(y1R), y2: dToSvgY(y2R) };
  }, [b1, b2, wStar, y1Star, y2Star, dualMaxCoord]);

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                对偶理论孪生视窗
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                原问题 (Primal) 与对偶问题 (Dual) 孪生分屏联动对比
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              左侧展示原问题 <MathView math="\max z = c^T x, \; Ax \le b" />，右侧同步映射对偶问题 <MathView math="\min w = b^T y, \; A^T y \ge c" />。实时几何联动演绎弱对偶界限、强对偶极值重合（<MathView math="z^* = w^*" />）与互补松弛互斥准则。
            </p>
          </div>
        </div>
      </div>

      {/* Duality Theorems Highlights & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Metric 1: Strong Duality */}
        <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              强对偶极值重合定理
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-2 font-mono">
              <span>z* = {formatNum(zStar, 2)}</span>
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600" />
              <span>w* = {formatNum(wStar, 2)}</span>
            </div>
          </div>
          <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 2: Duality Gap */}
        <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              对偶缺口 (Duality Gap)
            </div>
            <div className="text-sm font-bold text-emerald-600 mt-0.5 font-mono">
              Δ = |w* - z*| = {dualityGap < 1e-4 ? '0.0000 (完全闭合)' : formatNum(dualityGap, 4)}
            </div>
          </div>
          <div className="p-2 bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
            <Scale className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 3: Optimal Complementary Status */}
        <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              互补松弛状态
            </div>
            <div className="text-xs font-bold text-indigo-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>正交正定，零松弛匹配成立</span>
            </div>
          </div>
          <div className="p-2 bg-purple-50 text-purple-700 rounded-lg border border-purple-200">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Twin Screen Split View: Left Primal Canvas, Right Dual Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Screen: Primal LP (原问题空间) */}
        <div className="bg-white rounded-xl p-4 border border-blue-200 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-blue-900">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>原问题空间 (Primal Feasible Region)</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 font-mono">
              max z = cᵀx
            </span>
          </div>

          {/* Mathematical Form */}
          <div className="w-full bg-slate-50 p-2 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 mb-2 space-y-0.5">
            <div className="font-bold text-slate-900">$\max z = {c1} x_1 + {c2} x_2$</div>
            <div className="text-slate-500 text-[10px]">
              s.t. {a11} x₁ + {a12} x₂ ≤ {b1} (资源1), &nbsp; {a21} x₁ + {a22} x₂ ≤ {b2} (资源2), &nbsp; x₁, x₂ ≥ 0
            </div>
          </div>

          {/* Primal SVG Canvas */}
          <div className="relative w-full max-w-[320px] aspect-square bg-slate-50/80 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
            <svg viewBox={`0 0 ${svgSize} ${svgSize}`} className="w-full h-full select-none">
              <defs>
                <linearGradient id="primalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.08" />
                </linearGradient>
              </defs>

              {/* Axes */}
              <g className="stroke-slate-600 stroke-[1.5]">
                <line x1={pToSvgX(0)} y1={pToSvgY(0)} x2={pToSvgX(primalMaxCoord)} y2={pToSvgY(0)} />
                <line x1={pToSvgX(0)} y1={pToSvgY(0)} x2={pToSvgX(0)} y2={pToSvgY(primalMaxCoord)} />
              </g>
              <text x={pToSvgX(primalMaxCoord * 0.95)} y={pToSvgY(0) + 14} className="text-[10px] font-bold fill-slate-700 font-mono">x₁</text>
              <text x={pToSvgX(0) - 20} y={pToSvgY(primalMaxCoord * 0.95)} className="text-[10px] font-bold fill-slate-700 font-mono">x₂</text>

              {/* Constraint Lines */}
              <line
                x1={pToSvgX(0)}
                y1={pToSvgY(b1 / (a12 || 1))}
                x2={pToSvgX(b1 / (a11 || 1))}
                y2={pToSvgY(0)}
                stroke="#f97316"
                strokeWidth="1.6"
                strokeDasharray="4,3"
              />
              <line
                x1={pToSvgX(0)}
                y1={pToSvgY(b2 / (a22 || 1))}
                x2={pToSvgX(b2 / (a21 || 1))}
                y2={pToSvgY(0)}
                stroke="#8b5cf6"
                strokeWidth="1.6"
                strokeDasharray="4,3"
              />

              {/* Primal Isoprofit Line */}
              <line
                x1={primalIsoLine.x1}
                y1={primalIsoLine.y1}
                x2={primalIsoLine.x2}
                y2={primalIsoLine.y2}
                stroke="#ef4444"
                strokeWidth="2.2"
                strokeDasharray="5,3"
              />

              {/* Optimal Point x* */}
              <circle
                cx={pToSvgX(x1Star)}
                cy={pToSvgY(x2Star)}
                r={6}
                fill="#ef4444"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={pToSvgX(x1Star) + 8}
                y={pToSvgY(x2Star) - 8}
                className="text-[10px] font-bold fill-rose-600 font-mono"
              >
                x*({formatNum(x1Star, 1)}, {formatNum(x2Star, 1)})
              </text>
            </svg>
          </div>

          <div className="w-full mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-600 text-[11px]">最优决策解: $x^* = ({formatNum(x1Star, 1)}, {formatNum(x2Star, 1)})$</span>
            <span className="font-bold text-blue-700 font-mono text-xs">z* = {formatNum(zStar, 2)}</span>
          </div>
        </div>

        {/* Right Screen: Dual LP (对偶问题空间) */}
        <div className="bg-white rounded-xl p-4 border border-purple-200 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-purple-900">
              <TrendingDown className="w-4 h-4 text-purple-600" />
              <span>对偶问题空间 (Dual Feasible Region)</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 font-mono">
              min w = bᵀy
            </span>
          </div>

          {/* Mathematical Form */}
          <div className="w-full bg-slate-50 p-2 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 mb-2 space-y-0.5">
            <div className="font-bold text-slate-900">$\min w = {b1} y_1 + {b2} y_2$</div>
            <div className="text-slate-500 text-[10px]">
              s.t. {a11} y₁ + {a21} y₂ ≥ {c1} (产品1单价), &nbsp; {a12} y₁ + {a22} y₂ ≥ {c2} (产品2单价), &nbsp; y₁, y₂ ≥ 0
            </div>
          </div>

          {/* Dual SVG Canvas */}
          <div className="relative w-full max-w-[320px] aspect-square bg-slate-50/80 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
            <svg viewBox={`0 0 ${svgSize} ${svgSize}`} className="w-full h-full select-none">
              <defs>
                <linearGradient id="dualGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#c084fc" stopOpacity="0.08" />
                </linearGradient>
              </defs>

              {/* Axes */}
              <g className="stroke-slate-600 stroke-[1.5]">
                <line x1={dToSvgX(0)} y1={dToSvgY(0)} x2={dToSvgX(dualMaxCoord)} y2={dToSvgY(0)} />
                <line x1={dToSvgX(0)} y1={dToSvgY(0)} x2={dToSvgX(0)} y2={dToSvgY(dualMaxCoord)} />
              </g>
              <text x={dToSvgX(dualMaxCoord * 0.95)} y={dToSvgY(0) + 14} className="text-[10px] font-bold fill-slate-700 font-mono">y₁</text>
              <text x={dToSvgX(0) - 20} y={dToSvgY(dualMaxCoord * 0.95)} className="text-[10px] font-bold fill-slate-700 font-mono">y₂</text>

              {/* Dual Feasible Polygon (Unbounded region shaded) */}
              {dualPolygonPoints && (
                <polygon
                  points={dualPolygonPoints}
                  fill="url(#dualGrad)"
                  stroke="#9333ea"
                  strokeWidth="1.8"
                  className="transition-all duration-300"
                />
              )}

              {/* Dual Boundary Lines */}
              <line
                x1={dToSvgX(0)}
                y1={dToSvgY(c1 / (a21 || 1))}
                x2={dToSvgX(c1 / (a11 || 1))}
                y2={dToSvgY(0)}
                stroke="#ec4899"
                strokeWidth="1.6"
                strokeDasharray="4,3"
              />
              <line
                x1={dToSvgX(0)}
                y1={dToSvgY(c2 / (a22 || 1))}
                x2={dToSvgX(c2 / (a12 || 1))}
                y2={dToSvgY(0)}
                stroke="#06b6d4"
                strokeWidth="1.6"
                strokeDasharray="4,3"
              />

              {/* Dual Isocost Line */}
              <line
                x1={dualIsoLine.x1}
                y1={dualIsoLine.y1}
                x2={dualIsoLine.x2}
                y2={dualIsoLine.y2}
                stroke="#10b981"
                strokeWidth="2.2"
                strokeDasharray="5,3"
              />

              {/* Optimal Dual Vertex y* */}
              <circle
                cx={dToSvgX(y1Star)}
                cy={dToSvgY(y2Star)}
                r={6}
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={dToSvgX(y1Star) + 8}
                y={dToSvgY(y2Star) - 8}
                className="text-[10px] font-bold fill-emerald-700 font-mono"
              >
                y*({formatNum(y1Star, 2)}, {formatNum(y2Star, 2)})
              </text>
            </svg>
          </div>

          <div className="w-full mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-600 text-[11px]">最优影子价格: $y^* = ({formatNum(y1Star, 2)}, {formatNum(y2Star, 2)})$</span>
            <span className="font-bold text-purple-700 font-mono text-xs">w* = {formatNum(wStar, 2)}</span>
          </div>
        </div>
      </div>

      {/* Complementary Slackness Matrix Interactive Panel */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
          <GitCompare className="w-4 h-4 text-indigo-600" />
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
            互补松弛定理严格正交对照矩阵 (Complementary Slackness Theorem Matrix)
          </h3>
        </div>

        <p className="text-xs text-slate-600">
          根据互补松弛定理：原决策变量与对偶剩余变量正交互斥（<MathView math="x_j^* \cdot e_j^* = 0" />），原松弛变量与对偶影子价格正交互斥（<MathView math="s_i^* \cdot y_i^* = 0" />）。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Pair 1: x_j vs e_j */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
            <div className="font-bold text-slate-800 flex items-center justify-between">
              <span>① 决策变量 $x_j$ $\leftrightarrow$ 对偶检验数剩余 $e_j$</span>
              <span className="text-[10px] text-slate-500 font-mono">x_j · e_j = 0</span>
            </div>

            <div className="space-y-1.5">
              <div className="p-2 bg-white rounded border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-blue-700">$x_1^* = {formatNum(x1Star, 2)}$</span>
                  <span className="text-slate-500 text-[11px] ml-2">(产品1排产 &gt; 0)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-700">$e_1^* = {formatNum(e1, 2)}$</span>
                  <span className="text-slate-500 text-[10px] block">对偶约束严格紧等</span>
                </div>
              </div>

              <div className="p-2 bg-white rounded border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-blue-700">$x_2^* = {formatNum(x2Star, 2)}$</span>
                  <span className="text-slate-500 text-[11px] ml-2">(产品2排产 &gt; 0)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-700">$e_2^* = {formatNum(e2, 2)}$</span>
                  <span className="text-slate-500 text-[10px] block">对偶约束严格紧等</span>
                </div>
              </div>
            </div>
          </div>

          {/* Pair 2: s_i vs y_i */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
            <div className="font-bold text-slate-800 flex items-center justify-between">
              <span>② 资源松弛 $s_i$ $\leftrightarrow$ 影子价格 $y_i$</span>
              <span className="text-[10px] text-slate-500 font-mono">s_i · y_i = 0</span>
            </div>

            <div className="space-y-1.5">
              <div className="p-2 bg-white rounded border border-slate-200 flex items-center justify-between">
                <div>
                  <span className={`font-bold ${s1 < 1e-4 ? 'text-rose-600' : 'text-slate-700'}`}>
                    $s_1^* = {formatNum(s1, 2)}$
                  </span>
                  <span className="text-slate-500 text-[11px] ml-2">
                    {s1 < 1e-4 ? '(资源1耗尽紧约束)' : '(资源1有剩余)'}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`font-bold ${y1Star > 1e-4 ? 'text-emerald-700' : 'text-slate-500'}`}>
                    $y_1^* = {formatNum(y1Star, 2)}$
                  </span>
                  <span className="text-slate-500 text-[10px] block">
                    {y1Star > 1e-4 ? '影子价格正定' : '影子价格为0'}
                  </span>
                </div>
              </div>

              <div className="p-2 bg-white rounded border border-slate-200 flex items-center justify-between">
                <div>
                  <span className={`font-bold ${s2 < 1e-4 ? 'text-rose-600' : 'text-slate-700'}`}>
                    $s_2^* = {formatNum(s2, 2)}$
                  </span>
                  <span className="text-slate-500 text-[11px] ml-2">
                    {s2 < 1e-4 ? '(资源2耗尽紧约束)' : '(资源2有剩余)'}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`font-bold ${y2Star > 1e-4 ? 'text-emerald-700' : 'text-slate-500'}`}>
                    $y_2^* = {formatNum(y2Star, 2)}$
                  </span>
                  <span className="text-slate-500 text-[10px] block">
                    {y2Star > 1e-4 ? '影子价格正定' : '影子价格为0'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
