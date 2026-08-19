import React, { useState, useMemo } from 'react';
import { LPProblem, SimplexTableau, Point2D } from '../types';
import { extractFeasibleRegion2D, formatNum } from '../utils/simplexEngine';
import { MathView } from './MathView';
import { FeasibleRegion3DViewer } from './FeasibleRegion3DViewer';
import {
  Compass,
  RotateCw,
  Sliders,
  Maximize2,
  RefreshCw,
  Eye,
  EyeOff,
  Layers,
  Info,
  Box,
  Wind,
  AlignJustify,
  TrendingUp,
  Sparkles
} from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
  onUpdateProblem: (p: LPProblem) => void;
}

export const FeasibleRegion2DSlice: React.FC<Props> = ({ problem, tableau, onUpdateProblem }) => {
  const [viewDimension, setViewDimension] = useState<'2D' | '3D'>('2D');
  const [showNormalVector, setShowNormalVector] = useState(true);
  const [showNormalCone, setShowNormalCone] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showFlowField, setShowFlowField] = useState(true);
  const [showContourFamily, setShowContourFamily] = useState(true);

  const c1 = problem.variables[0]?.c || 0;
  const c2 = problem.variables[1]?.c || 0;
  const zStar = tableau.zStar;

  // Geometry extraction
  const { vertices, lines, maxCoord, optimalPoint } = useMemo(() => {
    return extractFeasibleRegion2D(problem);
  }, [problem]);

  // SVG coordinate transformation helpers
  const svgSize = 480;
  const pad = 42;
  const plotSize = svgSize - pad * 2;

  const toSvgX = (x: number) => pad + (x / (maxCoord || 1)) * plotSize;
  const toSvgY = (y: number) => pad + plotSize - (y / (maxCoord || 1)) * plotSize;

  // Build SVG polygon points
  const polygonPoints = useMemo(() => {
    if (vertices.length < 3) return '';
    return vertices.map(v => `${toSvgX(v.x)},${toSvgY(v.y)}`).join(' ');
  }, [vertices, maxCoord]);

  // Optimal Isoprofit line calculation at z*
  const isoprofitPoints = useMemo(() => {
    if (!optimalPoint || (Math.abs(c1) < 1e-4 && Math.abs(c2) < 1e-4)) return null;

    if (Math.abs(c2) < 1e-4) {
      const xVal = zStar / c1;
      return {
        x1: toSvgX(xVal),
        y1: toSvgY(0),
        x2: toSvgX(xVal),
        y2: toSvgY(maxCoord * 1.1)
      };
    }

    const slope = -c1 / c2;
    const x0 = optimalPoint.x;
    const y0 = optimalPoint.y;

    const xLeft = 0;
    const yLeft = y0 + slope * (xLeft - x0);

    const xRight = maxCoord * 1.1;
    const yRight = y0 + slope * (xRight - x0);

    return {
      x1: toSvgX(xLeft),
      y1: toSvgY(yLeft),
      x2: toSvgX(xRight),
      y2: toSvgY(yRight)
    };
  }, [c1, c2, zStar, optimalPoint, maxCoord]);

  // Isoprofit contour lines family across the feasible region
  const contourFamily = useMemo(() => {
    if (!optimalPoint || (Math.abs(c1) < 1e-4 && Math.abs(c2) < 1e-4)) return [];

    const ratios = [0.25, 0.5, 0.75, 1.2];
    const slope = Math.abs(c2) > 1e-4 ? -c1 / c2 : 0;

    return ratios.map(ratio => {
      const targetZ = zStar * ratio;
      if (Math.abs(c2) < 1e-4) {
        const xVal = targetZ / (c1 || 1);
        return {
          zVal: Number(targetZ.toFixed(1)),
          ratio,
          x1: toSvgX(xVal),
          y1: toSvgY(0),
          x2: toSvgX(xVal),
          y2: toSvgY(maxCoord)
        };
      }

      // Find intercept with y-axis: y = targetZ / c2
      const yIntercept = targetZ / c2;
      const xLeft = 0;
      const yLeft = yIntercept;

      const xRight = maxCoord * 1.05;
      const yRight = yIntercept + slope * xRight;

      return {
        zVal: Number(targetZ.toFixed(1)),
        ratio,
        x1: toSvgX(xLeft),
        y1: toSvgY(yLeft),
        x2: toSvgX(xRight),
        y2: toSvgY(yRight)
      };
    });
  }, [c1, c2, zStar, optimalPoint, maxCoord]);

  // Micro-vector gradient flow field (grid of arrows pointing along ∇z)
  const flowFieldVectors = useMemo(() => {
    if (Math.abs(c1) < 1e-4 && Math.abs(c2) < 1e-4) return [];

    const gradLen = Math.sqrt(c1 * c1 + c2 * c2) || 1;
    const u = c1 / gradLen;
    const v = c2 / gradLen;
    const arrowLen = 14;

    const vectors: { x: number; y: number; dx: number; dy: number; opacity: number }[] = [];
    const steps = 6;

    for (let i = 1; i <= steps; i++) {
      for (let j = 1; j <= steps; j++) {
        const xVal = (maxCoord / (steps + 1)) * i;
        const yVal = (maxCoord / (steps + 1)) * j;

        // Check approximate distance from optimal or position
        const svgX = toSvgX(xVal);
        const svgY = toSvgY(yVal);

        vectors.push({
          x: svgX,
          y: svgY,
          dx: u * arrowLen,
          dy: -v * arrowLen, // Invert for SVG y-down coordinate
          opacity: 0.35 + 0.3 * (i / steps)
        });
      }
    }

    return vectors;
  }, [c1, c2, maxCoord]);

  // Normal vector (gradient direction ∇z = (c1, c2))
  const optSvgX = optimalPoint ? toSvgX(optimalPoint.x) : 0;
  const optSvgY = optimalPoint ? toSvgY(optimalPoint.y) : 0;

  const gradLen = Math.sqrt(c1 * c1 + c2 * c2) || 1;
  const normDx = (c1 / gradLen) * 55;
  const normDy = -(c2 / gradLen) * 55;

  const gradEndX = optSvgX + normDx;
  const gradEndY = optSvgY + normDy;

  // Handle coefficient changes
  const handleC1Change = (newC1: number) => {
    const updated = JSON.parse(JSON.stringify(problem)) as LPProblem;
    if (updated.variables[0]) updated.variables[0].c = newC1;
    onUpdateProblem(updated);
  };

  const handleC2Change = (newC2: number) => {
    const updated = JSON.parse(JSON.stringify(problem)) as LPProblem;
    if (updated.variables[1]) updated.variables[1].c = newC2;
    onUpdateProblem(updated);
  };

  const handleBChange = (constrIdx: number, newB: number) => {
    const updated = JSON.parse(JSON.stringify(problem)) as LPProblem;
    if (updated.constraints[constrIdx]) updated.constraints[constrIdx].rhs = newB;
    onUpdateProblem(updated);
  };

  // Normal cone rays from binding constraints
  const normalConeRays = useMemo(() => {
    if (!optimalPoint) return [];
    const activeConstraints = lines.filter(l => {
      const dist = Math.abs(l.a1 * optimalPoint.x + l.a2 * optimalPoint.y - l.b);
      return dist < 1e-3;
    });

    const rays = activeConstraints.map(c => {
      const len = Math.sqrt(c.a1 * c.a1 + c.a2 * c.a2) || 1;
      return {
        dx: (c.a1 / len) * 45,
        dy: -(c.a2 / len) * 45
      };
    });
    return rays;
  }, [optimalPoint, lines]);

  return (
    <div className="space-y-4">
      {/* 2D vs 3D Dimension Switch Header */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                模块 02
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                {viewDimension === '2D'
                  ? '2D 可行域几何与目标函数梯度流场演播'
                  : '3D WebGL 凸多面体可行域与等值超平面空间切触'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {viewDimension === '2D'
                ? '实时渲染 2D 凸多边形、等值线簇、微矢量梯度流场及最优法锥。拖动滑块体验极值顶点的势能切替。'
                : '基于 WebGL / Three.js 实时渲染三维决策空间凸多面体可行域，支持 360° 自由旋转、缩放与法锥观测。'}
            </p>
          </div>

          {/* Dimension Selector Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => setViewDimension('2D')}
              className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-all ${
                viewDimension === '2D'
                  ? 'bg-white text-blue-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>2D 平面与梯度流场</span>
            </button>
            <button
              onClick={() => setViewDimension('3D')}
              className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-all ${
                viewDimension === '3D'
                  ? 'bg-white text-purple-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5 text-purple-600" />
              <span>3D 凸多面体 (WebGL)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Render 3D Polyhedron Viewer if 3D is selected */}
      {viewDimension === '3D' ? (
        <FeasibleRegion3DViewer problem={problem} tableau={tableau} />
      ) : (
        /* Render 2D Geometry & Gradient Flow Field */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* SVG Interactive Canvas */}
          <div className="xl:col-span-7 bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col items-center justify-center">
            {/* Toolbar */}
            <div className="w-full flex flex-wrap items-center justify-between pb-2.5 mb-2 border-b border-slate-100 text-xs gap-2">
              <div className="flex flex-wrap items-center gap-3 text-slate-700">
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showNormalVector}
                    onChange={e => setShowNormalVector(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px]">梯度 ∇z</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showFlowField}
                    onChange={e => setShowFlowField(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px] text-blue-700 font-medium">微矢量流场</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showContourFamily}
                    onChange={e => setShowContourFamily(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px] text-purple-700 font-medium">等值线簇</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showNormalCone}
                    onChange={e => setShowNormalCone(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px]">法锥 (Normal Cone)</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showGrid}
                    onChange={e => setShowGrid(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px]">网格</span>
                </label>
              </div>
              <div className="text-slate-500 font-mono text-[11px]">
                标尺域: 0 ~ {Math.round(maxCoord)}
              </div>
            </div>

            {/* SVG Container */}
            <div className="relative w-full max-w-[500px] aspect-square flex items-center justify-center bg-slate-50/70 rounded-lg border border-slate-200/80 overflow-hidden">
              <svg
                viewBox={`0 0 ${svgSize} ${svgSize}`}
                className="w-full h-full select-none"
              >
                <defs>
                  {/* Feasible Region Pattern & Gradient */}
                  <linearGradient id="feasibleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.08" />
                  </linearGradient>

                  {/* Arrow markers */}
                  <marker id="arrowGrad" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
                  </marker>
                  <marker id="arrowCone" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                  </marker>
                  <marker id="arrowFlow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                    <path d="M 0 2 L 8 5 L 0 8 z" fill="#3b82f6" opacity="0.6" />
                  </marker>
                </defs>

                {/* Grid Lines */}
                {showGrid && (
                  <g className="opacity-25 stroke-slate-300 stroke-[0.8] stroke-dasharray-[2,2]">
                    {[0.25, 0.5, 0.75, 1].map((pct, i) => (
                      <React.Fragment key={i}>
                        <line x1={toSvgX(maxCoord * pct)} y1={toSvgY(0)} x2={toSvgX(maxCoord * pct)} y2={toSvgY(maxCoord)} />
                        <line x1={toSvgX(0)} y1={toSvgY(maxCoord * pct)} x2={toSvgX(maxCoord)} y2={toSvgY(maxCoord * pct)} />
                      </React.Fragment>
                    ))}
                  </g>
                )}

                {/* Micro-vector Gradient Flow Field Arrows (势能流场矢量) */}
                {showFlowField && (
                  <g className="transition-all duration-300">
                    {flowFieldVectors.map((v, i) => (
                      <g key={i} opacity={v.opacity}>
                        <line
                          x1={v.x}
                          y1={v.y}
                          x2={v.x + v.dx}
                          y2={v.y + v.dy}
                          stroke="#3b82f6"
                          strokeWidth="1.2"
                          markerEnd="url(#arrowFlow)"
                        />
                      </g>
                    ))}
                  </g>
                )}

                {/* Isoprofit Contour Family Lines (等值线簇) */}
                {showContourFamily && (
                  <g className="transition-all duration-200">
                    {contourFamily.map((cLine, idx) => (
                      <g key={idx}>
                        <line
                          x1={cLine.x1}
                          y1={cLine.y1}
                          x2={cLine.x2}
                          y2={cLine.y2}
                          stroke="#a855f7"
                          strokeWidth="1.1"
                          strokeDasharray="3,3"
                          className="opacity-45"
                        />
                        <text
                          x={cLine.x2 - 38}
                          y={cLine.y2 + 8}
                          className="text-[9px] font-mono fill-purple-700 opacity-60 select-none"
                        >
                          z={cLine.zVal}
                        </text>
                      </g>
                    ))}
                  </g>
                )}

                {/* Coordinate Axes */}
                <g className="stroke-slate-600 stroke-[1.5]">
                  {/* X1 Axis */}
                  <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(maxCoord * 1.05)} y2={toSvgY(0)} />
                  {/* X2 Axis */}
                  <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(0)} y2={toSvgY(maxCoord * 1.05)} />
                </g>

                {/* Axes Labels */}
                <text x={toSvgX(maxCoord * 1.02)} y={toSvgY(0) + 18} className="text-[11px] font-bold fill-slate-700 font-mono">
                  x₁ ({problem.variables[0]?.name.split(' ')[0] || 'x₁'})
                </text>
                <text x={toSvgX(0) - 30} y={toSvgY(maxCoord * 1.02)} className="text-[11px] font-bold fill-slate-700 font-mono">
                  x₂ ({problem.variables[1]?.name.split(' ')[0] || 'x₂'})
                </text>

                {/* Feasible Polygon */}
                {polygonPoints && (
                  <polygon
                    points={polygonPoints}
                    fill="url(#feasibleGrad)"
                    stroke="#2563eb"
                    strokeWidth="2"
                    className="transition-all duration-300 ease-out"
                  />
                )}

                {/* Constraint Boundary Lines */}
                {lines.map((l, idx) => {
                  let p1 = { x: 0, y: 0 };
                  let p2 = { x: 0, y: 0 };
                  if (Math.abs(l.a2) > 1e-4) {
                    p1 = { x: 0, y: l.b / l.a2 };
                    p2 = { x: maxCoord, y: (l.b - l.a1 * maxCoord) / l.a2 };
                  } else if (Math.abs(l.a1) > 1e-4) {
                    p1 = { x: l.b / l.a1, y: 0 };
                    p2 = { x: l.b / l.a1, y: maxCoord };
                  }
                  const strokeColors = ['#f97316', '#3b82f6', '#8b5cf6', '#10b981'];
                  const color = strokeColors[idx % strokeColors.length];

                  return (
                    <g key={l.id}>
                      <line
                        x1={toSvgX(p1.x)}
                        y1={toSvgY(p1.y)}
                        x2={toSvgX(p2.x)}
                        y2={toSvgY(p2.y)}
                        stroke={color}
                        strokeWidth="1.6"
                        strokeDasharray="4,3"
                        className="opacity-70"
                      />
                    </g>
                  );
                })}

                {/* Normal Cone at Optimal Vertex */}
                {showNormalCone && normalConeRays.length > 0 && (
                  <g>
                    {normalConeRays.map((ray, i) => (
                      <line
                        key={i}
                        x1={optSvgX}
                        y1={optSvgY}
                        x2={optSvgX + ray.dx}
                        y2={optSvgY + ray.dy}
                        stroke="#d97706"
                        strokeWidth="2"
                        markerEnd="url(#arrowCone)"
                        className="opacity-80"
                      />
                    ))}
                  </g>
                )}

                {/* Optimal Isoprofit Line */}
                {isoprofitPoints && (
                  <g className="transition-all duration-200">
                    <line
                      x1={isoprofitPoints.x1}
                      y1={isoprofitPoints.y1}
                      x2={isoprofitPoints.x2}
                      y2={isoprofitPoints.y2}
                      stroke="#ef4444"
                      strokeWidth="2.4"
                      strokeDasharray="5,3"
                    />
                  </g>
                )}

                {/* Normal Vector (Gradient Direction) */}
                {showNormalVector && optimalPoint && (
                  <g>
                    <line
                      x1={optSvgX}
                      y1={optSvgY}
                      x2={gradEndX}
                      y2={gradEndY}
                      stroke="#1d4ed8"
                      strokeWidth="2.6"
                      markerEnd="url(#arrowGrad)"
                    />
                    <text
                      x={gradEndX + 6}
                      y={gradEndY - 4}
                      className="text-[10px] font-bold fill-blue-900 font-mono"
                    >
                      ∇z = ({c1}, {c2})
                    </text>
                  </g>
                )}

                {/* Feasible Region Vertices */}
                {vertices.map((v, i) => {
                  const sx = toSvgX(v.x);
                  const sy = toSvgY(v.y);
                  const isOpt = v.isOptimal;

                  return (
                    <g key={i} className="cursor-pointer group">
                      <circle
                        cx={sx}
                        cy={sy}
                        r={isOpt ? 6 : 3.5}
                        fill={isOpt ? '#ef4444' : '#475569'}
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="transition-all duration-300 group-hover:scale-125"
                      />
                      {isOpt && (
                        <circle
                          cx={sx}
                          cy={sy}
                          r={11}
                          fill="none"
                          stroke="#ef4444"
                          strokeWidth="1.5"
                          className="animate-ping opacity-50"
                        />
                      )}
                      {/* Vertex Coordinate Tooltip */}
                      <text
                        x={sx + (v.x < maxCoord * 0.7 ? 8 : -45)}
                        y={sy - (v.y < maxCoord * 0.8 ? 8 : -14)}
                        className={`text-[10px] font-mono ${isOpt ? 'font-bold fill-rose-600' : 'fill-slate-600'}`}
                      >
                        ({formatNum(v.x, 1)}, {formatNum(v.y, 1)})
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="w-full flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="text-[11px]">
                  最优极值顶点 x* = ({formatNum(optimalPoint?.x || 0, 1)}, {formatNum(optimalPoint?.y || 0, 1)})
                </span>
              </div>
              <div className="font-bold text-blue-700 font-mono text-xs bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                z* = {formatNum(zStar, 2)}
              </div>
            </div>
          </div>

          {/* Sliders & Parameter Control Panel */}
          <div className="xl:col-span-5 space-y-3">
            {/* Objective Function Coefficients Sliders */}
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Sliders className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                  价值系数 $c_1, c_2$ 旋转等值线与流场
                </h3>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-700 font-medium text-[11px]">$c_1$ ({problem.variables[0]?.name}):</span>
                    <span className="font-bold font-mono text-blue-600 text-xs">{c1}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="150"
                    step="1"
                    value={c1}
                    onChange={e => handleC1Change(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-700 font-medium text-[11px]">$c_2$ ({problem.variables[1]?.name}):</span>
                    <span className="font-bold font-mono text-blue-600 text-xs">{c2}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="150"
                    step="1"
                    value={c2}
                    onChange={e => handleC2Change(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              </div>
            </div>

            {/* Right-hand side (b_i) Resource Limit Sliders */}
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Maximize2 className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                  资源限量 $b_i$ 平移可行域边界
                </h3>
              </div>
              <div className="mt-3 space-y-3">
                {problem.constraints.map((c, idx) => (
                  <div key={c.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-700 font-medium text-[11px]">
                        $b_{idx + 1}$ ({c.name}):
                      </span>
                      <span className="font-bold font-mono text-slate-900 text-xs">
                        {c.rhs} {c.unit || ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max={c.rhs * 2.2 || 200}
                      step="1"
                      value={c.rhs}
                      onChange={e => handleBChange(idx, Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Active Constraints / Slack Analysis */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs text-slate-700">
              <span className="font-bold text-slate-900 block mb-1.5 text-[11px] uppercase tracking-wider">
                约束饱和度与松弛变量分析:
              </span>
              <div className="space-y-1.5">
                {problem.constraints.map((c, i) => {
                  const used = (c.coefficients[0] || 0) * (optimalPoint?.x || 0) + (c.coefficients[1] || 0) * (optimalPoint?.y || 0);
                  const slack = Math.max(0, c.rhs - used);
                  const isTight = Math.abs(slack) < 1e-4;

                  return (
                    <div key={c.id} className="flex items-center justify-between p-1.5 bg-white rounded border border-slate-200/80">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${isTight ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                        <span className="font-medium text-[11px]">{c.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-mono text-[10px]">消耗: {formatNum(used, 1)} / {c.rhs}</span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${isTight ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                          {isTight ? '紧约束 (瓶颈)' : `松弛 s_${i+1}=${formatNum(slack, 1)}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
