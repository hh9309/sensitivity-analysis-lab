import React, { useState, useMemo } from 'react';
import { LPProblem, SimplexTableau, ParametricPoint, SensitivityAnalysis } from '../types';
import { computeParametricCurve, computeSensitivity, formatNum } from '../utils/simplexEngine';
import { MathView } from './MathView';
import { LineChart, Activity, Gauge, Split, Zap } from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
}

export const ParametricEvolutionSlice: React.FC<Props> = ({ problem, tableau }) => {
  const [selectedParam, setSelectedParam] = useState<'c1' | 'c2' | 'b1' | 'b2'>('c1');
  const [theta, setTheta] = useState(problem.variables[0]?.c || 40);

  // 100% Rule state for simultaneous changes
  const [deltaC1, setDeltaC1] = useState(0);
  const [deltaC2, setDeltaC2] = useState(0);

  // Compute sensitivity bounds
  const sensitivity: SensitivityAnalysis = useMemo(() => {
    return computeSensitivity(problem, tableau);
  }, [problem, tableau]);

  // Determine parameter sweep bounds
  const [minSweep, maxSweep] = useMemo(() => {
    if (selectedParam === 'c1') return [0, 150];
    if (selectedParam === 'c2') return [0, 150];
    if (selectedParam === 'b1') return [10, (problem.constraints[0]?.rhs || 100) * 2];
    return [10, (problem.constraints[1]?.rhs || 80) * 2];
  }, [selectedParam, problem]);

  // Compute Piecewise Linear Curve data
  const parametricPoints: ParametricPoint[] = useMemo(() => {
    return computeParametricCurve(problem, selectedParam, minSweep, maxSweep, 50);
  }, [problem, selectedParam, minSweep, maxSweep]);

  // Find current z* and basis for active theta
  const activePoint = useMemo(() => {
    if (parametricPoints.length === 0) return null;
    let closest = parametricPoints[0];
    let minDiff = Math.abs(closest.theta - theta);
    for (const p of parametricPoints) {
      const diff = Math.abs(p.theta - theta);
      if (diff < minDiff) {
        minDiff = diff;
        closest = p;
      }
    }
    return closest;
  }, [parametricPoints, theta]);

  // Identify Break Points (基变换转折点)
  const breakPoints = useMemo(() => {
    const bps: { theta: number; fromBasis: string; toBasis: string; zStar: number }[] = [];
    for (let i = 0; i < parametricPoints.length - 1; i++) {
      if (parametricPoints[i].basis !== parametricPoints[i + 1].basis) {
        bps.push({
          theta: Number(((parametricPoints[i].theta + parametricPoints[i + 1].theta) / 2).toFixed(1)),
          fromBasis: parametricPoints[i].basis,
          toBasis: parametricPoints[i + 1].basis,
          zStar: parametricPoints[i].zStar
        });
      }
    }
    return bps;
  }, [parametricPoints]);

  // SVG dimensions for Piecewise Chart
  const svgWidth = 600;
  const svgHeight = 240;
  const pad = { top: 20, right: 30, bottom: 35, left: 50 };
  const plotW = svgWidth - pad.left - pad.right;
  const plotH = svgHeight - pad.top - pad.bottom;

  const minZ = useMemo(() => Math.min(...parametricPoints.map(p => p.zStar), 0), [parametricPoints]);
  const maxZ = useMemo(() => Math.max(...parametricPoints.map(p => p.zStar), 100) * 1.1, [parametricPoints]);

  const mapX = (th: number) => pad.left + ((th - minSweep) / (maxSweep - minSweep || 1)) * plotW;
  const mapY = (z: number) => pad.top + plotH - ((z - minZ) / (maxZ - minZ || 1)) * plotH;

  const polylinePoints = useMemo(() => {
    return parametricPoints.map(p => `${mapX(p.theta)},${mapY(p.zStar)}`).join(' ');
  }, [parametricPoints, minSweep, maxSweep, minZ, maxZ]);

  // 100% Rule Calculations
  const hundredRule = useMemo(() => {
    const c1Range = sensitivity.cRanges[0];
    const c2Range = sensitivity.cRanges[1];

    let r1 = 0;
    if (deltaC1 > 0 && c1Range && c1Range.allowableIncrease !== Infinity && c1Range.allowableIncrease > 0) {
      r1 = deltaC1 / c1Range.allowableIncrease;
    } else if (deltaC1 < 0 && c1Range && c1Range.allowableDecrease !== Infinity && c1Range.allowableDecrease > 0) {
      r1 = Math.abs(deltaC1) / c1Range.allowableDecrease;
    }

    let r2 = 0;
    if (deltaC2 > 0 && c2Range && c2Range.allowableIncrease !== Infinity && c2Range.allowableIncrease > 0) {
      r2 = deltaC2 / c2Range.allowableIncrease;
    } else if (deltaC2 < 0 && c2Range && c2Range.allowableDecrease !== Infinity && c2Range.allowableDecrease > 0) {
      r2 = Math.abs(deltaC2) / c2Range.allowableDecrease;
    }

    const total = (r1 + r2) * 100;
    return {
      r1Pct: r1 * 100,
      r2Pct: r2 * 100,
      totalPct: total,
      isGuaranteed: total <= 100
    };
  }, [deltaC1, deltaC2, sensitivity]);

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">模块 04</span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">参数敏感性、分段线性连续函数与 100% 规则</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              演播目标函数值 $z^*(\theta)$ 随参数连续变化的分段线性函数曲线，高亮基变换转折点（Break Points）与多参数联动 100% 规则。
            </p>
          </div>
        </div>

        {/* Parameter Selector Pills */}
        <div className="flex items-center gap-2 mt-3 text-xs">
          <span className="text-slate-500 font-medium text-[11px]">演播参数:</span>
          {(['c1', 'c2', 'b1', 'b2'] as const).map(p => (
            <button
              key={p}
              onClick={() => {
                setSelectedParam(p);
                if (p === 'c1') setTheta(problem.variables[0]?.c || 40);
                if (p === 'c2') setTheta(problem.variables[1]?.c || 30);
                if (p === 'b1') setTheta(problem.constraints[0]?.rhs || 100);
                if (p === 'b2') setTheta(problem.constraints[1]?.rhs || 80);
              }}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-all ${
                selectedParam === p
                  ? 'bg-blue-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p === 'c1' && `$c_1$ (${problem.variables[0]?.name.split(' ')[0]})`}
              {p === 'c2' && `$c_2$ (${problem.variables[1]?.name.split(' ')[0]})`}
              {p === 'b1' && `$b_1$ (${problem.constraints[0]?.name})`}
              {p === 'b2' && `$b_2$ (${problem.constraints[1]?.name})`}
            </button>
          ))}
        </div>
      </div>

      {/* Main Piecewise Linear Chart Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <LineChart className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                分段线性目标函数曲线 $z^*(\theta)$ (Piecewise Linear Function)
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              斜率 = 瞬时边际价值
            </span>
          </div>

          {/* SVG Piecewise Linear Curve */}
          <div className="w-full overflow-hidden bg-slate-50/70 rounded-lg border border-slate-200/80 p-2">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto select-none">
              {/* Axes */}
              <line
                x1={pad.left}
                y1={pad.top + plotH}
                x2={pad.left + plotW}
                y2={pad.top + plotH}
                stroke="#64748b"
                strokeWidth="1.2"
              />
              <line
                x1={pad.left}
                y1={pad.top}
                x2={pad.left}
                y2={pad.top + plotH}
                stroke="#64748b"
                strokeWidth="1.2"
              />

              {/* Axis labels */}
              <text x={pad.left + plotW - 10} y={pad.top + plotH + 25} className="text-[10px] fill-slate-600 font-mono">
                θ ({selectedParam})
              </text>
              <text x={pad.left - 42} y={pad.top + 10} className="text-[10px] fill-slate-600 font-mono">
                z*(θ)
              </text>

              {/* Piecewise Line */}
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                points={polylinePoints}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Break Points Markers */}
              {breakPoints.map((bp, i) => (
                <g key={i}>
                  <line
                    x1={mapX(bp.theta)}
                    y1={pad.top}
                    x2={mapX(bp.theta)}
                    y2={pad.top + plotH}
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="3,3"
                  />
                  <circle
                    cx={mapX(bp.theta)}
                    cy={mapY(bp.zStar)}
                    r="4"
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={mapX(bp.theta) + 4}
                    y={mapY(bp.zStar) - 6}
                    className="text-[9px] fill-amber-700 font-mono font-bold"
                  >
                    转折点 θ={bp.theta}
                  </text>
                </g>
              ))}

              {/* Active Theta Cursor Line */}
              {activePoint && (
                <g>
                  <line
                    x1={mapX(activePoint.theta)}
                    y1={pad.top}
                    x2={mapX(activePoint.theta)}
                    y2={pad.top + plotH}
                    stroke="#1e3a8a"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={mapX(activePoint.theta)}
                    cy={mapY(activePoint.zStar)}
                    r="5.5"
                    fill="#1d4ed8"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={mapX(activePoint.theta) + 7}
                    y={mapY(activePoint.zStar) + 3}
                    className="text-[10px] fill-slate-950 font-bold font-mono"
                  >
                    z* = {formatNum(activePoint.zStar, 1)}
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Dynamic Slider for Theta */}
          <div className="pt-1">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-800 text-[11px]">
                拖动滑块演播参数连续变动:
              </span>
              <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-xs">
                {selectedParam} = {theta}
              </span>
            </div>
            <input
              type="range"
              min={minSweep}
              max={maxSweep}
              step="1"
              value={theta}
              onChange={e => setTheta(Number(e.target.value))}
              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>

          {/* Active State Metrics Bar */}
          <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded border border-slate-200">
            <div>
              <span className="text-slate-500 block text-[10px]">当前基结构 (Basis):</span>
              <span className="font-bold text-slate-900 font-mono text-[11px]">
                {activePoint?.basis || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">瞬时斜率 (dz/dθ):</span>
              <span className="font-bold text-blue-700 font-mono text-[11px]">
                {formatNum(activePoint?.slope || 0, 2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">转折点数量:</span>
              <span className="font-bold text-amber-700 font-mono text-[11px]">
                {breakPoints.length} 个
              </span>
            </div>
          </div>
        </div>

        {/* 100% Rule Interactive Calculator */}
        <div className="lg:col-span-4 bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Gauge className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">100% 规则联动容忍度计算器</h3>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed">
            当多个参数同时变动时，若各自变动量占允许最大变动量的百分比之和不超过 100%，则<strong>最优基结构保持不变</strong>。
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-700 text-[11px]">$\Delta c_1$ (摄动量):</span>
                <span className="font-mono font-bold text-slate-900 text-xs">{deltaC1 > 0 ? `+${deltaC1}` : deltaC1}</span>
              </div>
              <input
                type="range"
                min="-20"
                max="30"
                step="1"
                value={deltaC1}
                onChange={e => setDeltaC1(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                消耗允许额度: {formatNum(hundredRule.r1Pct, 1)}%
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-700 text-[11px]">$\Delta c_2$ (摄动量):</span>
                <span className="font-mono font-bold text-slate-900 text-xs">{deltaC2 > 0 ? `+${deltaC2}` : deltaC2}</span>
              </div>
              <input
                type="range"
                min="-20"
                max="30"
                step="1"
                value={deltaC2}
                onChange={e => setDeltaC2(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                消耗允许额度: {formatNum(hundredRule.r2Pct, 1)}%
              </span>
            </div>

            {/* Total 100% Rule Gauge */}
            <div className={`p-3 rounded border ${hundredRule.isGuaranteed ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-slate-900 text-[11px]">综合摄动总百分比:</span>
                <span className={`font-mono font-bold text-xs ${hundredRule.isGuaranteed ? 'text-blue-800' : 'text-amber-800'}`}>
                  {formatNum(hundredRule.totalPct, 1)}%
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mb-1.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${hundredRule.isGuaranteed ? 'bg-blue-600' : 'bg-amber-600'}`}
                  style={{ width: `${Math.min(hundredRule.totalPct, 100)}%` }}
                />
              </div>

              <div className="text-[10px] text-slate-700 leading-relaxed">
                {hundredRule.isGuaranteed ? (
                  <span className="text-blue-800 font-medium">
                    ✓ 总额度 ≤ 100%：理论证明当前最优基变量维持全局最优！
                  </span>
                ) : (
                  <span className="text-amber-800 font-medium">
                    ⚠️ 总额度 &gt; 100%：超出 100% 规则保证上限，最优基可能发生跃迁转移。
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
