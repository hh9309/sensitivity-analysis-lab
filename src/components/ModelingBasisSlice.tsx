import React, { useState } from 'react';
import { LPProblem, SimplexTableau } from '../types';
import { MathView } from './MathView';
import { formatNum } from '../utils/simplexEngine';
import { Layers, Database, Sparkles, HelpCircle, ArrowRight, Table, Maximize2, Minimize2 } from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
}

export const ModelingBasisSlice: React.FC<Props> = ({ problem, tableau }) => {
  // Toggle between 'compact' (High Density stripped-down) and 'expanded' (detailed)
  const [viewMode, setViewMode] = useState<'compact' | 'expanded'>('expanded');

  const { m, n, basicVarIndices, matrix, bInverse, cB, varNames, zStar, reducedCosts, shadowPrices } = tableau;

  // Format B^-1 matrix LaTeX
  const bInvLatex = `B^{-1} = \\begin{bmatrix} ${bInverse.map(row => row.map(v => formatNum(v, 2)).join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;

  // Format c_B vector LaTeX
  const cbLatex = `c_B^T = \\begin{bmatrix} ${cB.map(v => formatNum(v, 1)).join(' & ')} \\end{bmatrix}`;

  // Format b vector
  const bVec = problem.constraints.map(c => c.rhs);

  return (
    <div className="space-y-4">
      {/* Module Overview Banner with High-Density Layout & Mode Toggle */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
              模块 01
            </span>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              运筹建模形式化与基逆矩阵 $B^{'{'}-1{'}'}$ 结构
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            线性规划标准型形式化定义，解构最优单纯形表：基变量 $x_B = B^{'{'}-1{'}'}b$、检验数向量 $\sigma_N^T$ 与影子价格 $y^* = c_B^T B^{'{'}-1{'}'}$。
          </p>
        </div>

        {/* View Mode Toggle: Compact vs Expanded */}
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 self-end sm:self-auto shrink-0">
          <button
            onClick={() => setViewMode('compact')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-all ${
              viewMode === 'compact'
                ? 'bg-white text-blue-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="切换为高密度紧凑表格视图"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>紧凑视图 (Compact)</span>
          </button>
          <button
            onClick={() => setViewMode('expanded')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-all ${
              viewMode === 'expanded'
                ? 'bg-white text-blue-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="切换为完整代数推导展开视图"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>展开视图 (Expanded)</span>
          </button>
        </div>
      </div>

      {/* Grid: Formal Model & Key Formulas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Standard Form */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Database className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">当前模型标准型表达</h3>
          </div>
          <div className={`mt-3 ${viewMode === 'compact' ? 'space-y-2 text-xs' : 'space-y-3 text-sm'} text-slate-700`}>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">目标函数 (Objective)</div>
              <div className="text-sm font-semibold text-slate-900">
                <MathView math={`\\max z = ${problem.variables.map((v, i) => `${v.c} ${v.symbol}`).join(' + ')}`} block />
              </div>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">约束条件 (Constraints s.t.)</div>
              <div className="space-y-1 text-xs">
                {problem.constraints.map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between py-0.5 border-b border-slate-200/60 last:border-0">
                    <span className="text-[11px] text-slate-500">{c.name}:</span>
                    <MathView
                      math={`${c.coefficients.map((a, j) => `${a !== 1 ? a : ''}${problem.variables[j].symbol}`).filter((_, idx) => c.coefficients[idx] !== 0).join(' + ')} \\le ${c.rhs}`}
                    />
                  </div>
                ))}
                <div className="flex items-center justify-between py-0.5 text-[11px] text-slate-500">
                  <span>非负约束:</span>
                  <MathView math={`${problem.variables.map(v => v.symbol).join(', ')} \\ge 0`} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Basis & B^-1 Inversion Core */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">基矩阵 $B$ 与基逆矩阵 $B^{'{'}-1{'}'}$ 解构</h3>
          </div>
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block font-semibold">最优基变量 $x_B$</span>
                <span className="text-sm font-bold text-blue-700 font-mono">
                  {basicVarIndices.map(idx => varNames[idx]).join(', ')}
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block font-semibold">最优目标值 $z^*$</span>
                <span className="text-sm font-bold text-slate-900 font-mono">
                  {formatNum(zStar, 2)}
                </span>
              </div>
            </div>

            <div className="bg-slate-900 text-blue-300 p-3 rounded-lg font-mono text-xs border border-slate-800 flex flex-col items-center justify-center shadow-inner">
              <span className="text-[10px] text-slate-400 mb-1 font-sans uppercase tracking-wider">基逆矩阵 (Basis Inverse Matrix $B^{-1}$)</span>
              <div className="text-center">
                <MathView math={bInvLatex} block className="text-xs" />
              </div>
            </div>

            <div className="bg-slate-50 p-2 rounded border border-slate-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-500 text-[11px]">基费用向量 $c_B^T$:</span>
              <MathView math={cbLatex} />
            </div>
          </div>
        </div>
      </div>

      {/* Simplex Tableau (Supporting High-Density Compact vs Expanded Modes) */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
              最终单纯形表 (Optimal Simplex Tableau) — {viewMode === 'compact' ? '高密度紧凑模式' : '标准解析模式'}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono hidden sm:inline-block">
            $[B^{'{'}-1{'}'}A \mid B^{'{'}-1{'}'}b]$ · $[\sigma_N^T \mid z^*]$
          </span>
        </div>

        {/* High Density Table */}
        <div className="mt-3 overflow-x-auto">
          <table className={`w-full text-center border-collapse ${viewMode === 'compact' ? 'text-[11px]' : 'text-xs'}`}>
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                <th className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-semibold text-left`}>基变量 $x_B$</th>
                <th className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-semibold`}>$c_B$</th>
                <th className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-semibold bg-amber-50/70 text-amber-900`}>常数项 $b$ ($B^{'{'}-1{'}'}b$)</th>
                {varNames.map((name, j) => (
                  <th key={name} className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-semibold`}>
                    <MathView math={name} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {basicVarIndices.map((basicIdx, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-blue-50/40 transition-colors">
                  <td className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} text-left font-bold text-blue-700 bg-slate-50/50 font-mono`}>
                    <MathView math={varNames[basicIdx]} />
                  </td>
                  <td className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} text-slate-600 font-mono`}>
                    {formatNum(cB[rowIdx], 1)}
                  </td>
                  <td className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-bold text-slate-900 bg-amber-50/30 font-mono`}>
                    {formatNum(matrix[rowIdx][n], 2)}
                  </td>
                  {varNames.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-mono ${
                        basicVarIndices.includes(colIdx) ? 'text-slate-400 bg-slate-50/20 font-normal' : 'text-slate-800 font-medium'
                      }`}
                    >
                      {formatNum(matrix[rowIdx][colIdx], 2)}
                    </td>
                  ))}
                </tr>
              ))}
              {/* Reduced cost row */}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                <td className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} text-left text-slate-900`} colSpan={2}>
                  检验数 $\sigma_j = c_j - c_B^T B^{'{'}-1{'}'} P_j$
                </td>
                <td className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} text-blue-700 bg-blue-50 font-mono ${viewMode === 'compact' ? 'text-xs' : 'text-sm'}`}>
                  {formatNum(zStar, 2)}
                </td>
                {reducedCosts.map((sigma, j) => (
                  <td
                    key={j}
                    className={`${viewMode === 'compact' ? 'py-1.5 px-2' : 'py-2.5 px-3'} font-mono ${Math.abs(sigma) < 1e-4 ? 'text-slate-400' : 'text-rose-600 font-bold'}`}
                  >
                    {formatNum(sigma, 2)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Perturbation Algebra Card (Shown in expanded mode or compact pill in compact mode) */}
      {viewMode === 'expanded' ? (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-2.5">
            <HelpCircle className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">参数摄动代数推导法则 (Perturbation Mechanics)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700">
            <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs">
              <span className="font-bold text-slate-900 block mb-1 text-[11px]">① 目标系数摄动 $\Delta c$</span>
              <p className="text-slate-600 mb-1.5 text-[11px]">基变量 $c_B$ 变动影响全表检验数：</p>
              <MathView math="\sigma_N' = c_N - (c_B + \Delta c_B)^T B^{-1} N \le 0" block />
            </div>
            <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs">
              <span className="font-bold text-slate-900 block mb-1 text-[11px]">② 资源限量摄动 $\Delta b$</span>
              <p className="text-slate-600 mb-1.5 text-[11px]">常数项变动需保持解非负可行：</p>
              <MathView math="x_B' = B^{-1}(b + \Delta b) \ge 0" block />
            </div>
            <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs">
              <span className="font-bold text-slate-900 block mb-1 text-[11px]">③ 影子价格 $y^*$ 与对偶</span>
              <p className="text-slate-600 mb-1.5 text-[11px]">资源边际价值即为对偶最优解：</p>
              <MathView math="y^* = c_B^T B^{-1}, \quad \Delta z^* = y^* \Delta b" block />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">代数法则速查:</span>
            <span>$x_B = B^{-1}b \ge 0$ (原可行)</span>
            <span>·</span>
            <span>$\sigma_N = c_N - c_B^T B^{-1}N \le 0$ (对偶可行)</span>
            <span>·</span>
            <span>$y^* = c_B^T B^{-1}$ (影子价格)</span>
          </div>
          <button
            onClick={() => setViewMode('expanded')}
            className="text-blue-600 hover:text-blue-700 font-semibold underline text-[10px]"
          >
            展开推导公式
          </button>
        </div>
      )}
    </div>
  );
};
