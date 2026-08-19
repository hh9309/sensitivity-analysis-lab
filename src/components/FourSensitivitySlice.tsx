import React, { useState } from 'react';
import { LPProblem, SimplexTableau, SensitivityAnalysis } from '../types';
import { computeSensitivity, formatNum, solveLP } from '../utils/simplexEngine';
import { MathView } from './MathView';
import { PrimalDualTwinSlice } from './PrimalDualTwinSlice';
import { TrendingUp, RefreshCw, PlusCircle, AlertTriangle, CheckCircle2, ShieldAlert, Cpu, GitCompare } from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
  onUpdateProblem: (p: LPProblem) => void;
}

export const FourSensitivitySlice: React.FC<Props> = ({ problem, tableau, onUpdateProblem }) => {
  const [activeTab, setActiveTab] = useState<'cj' | 'bi' | 'aij' | 'new_item' | 'primal_dual'>('cj');

  // Compute sensitivity data
  const sensitivity: SensitivityAnalysis = computeSensitivity(problem, tableau);

  // State for new variable test
  const [newVarName, setNewVarName] = useState('高端升级品 (x₃)');
  const [newVarC, setNewVarC] = useState(55);
  const [newVarCoeffs, setNewVarCoeffs] = useState<number[]>([2, 1.5, 1]);

  // State for new constraint test
  const [newConstrName, setNewConstrName] = useState('严苛质检环保限制');
  const [newConstrCoeffs, setNewConstrCoeffs] = useState<number[]>([1, 1]);
  const [newConstrRhs, setNewConstrRhs] = useState(35);

  // Evaluate new variable
  const newVarReducedCost = (() => {
    let shadowCost = 0;
    for (let i = 0; i < problem.constraints.length; i++) {
      const sp = tableau.shadowPrices[i] || 0;
      const ai = newVarCoeffs[i] || 0;
      shadowCost += sp * ai;
    }
    return newVarC - shadowCost;
  })();

  // Evaluate new constraint against current x*
  const newConstrEval = (() => {
    const x1 = tableau.xStar[0] || 0;
    const x2 = tableau.xStar[1] || 0;
    const lhs = (newConstrCoeffs[0] || 0) * x1 + (newConstrCoeffs[1] || 0) * x2;
    const isSatisfied = lhs <= newConstrRhs + 1e-4;
    return { lhs, isSatisfied, violation: lhs - newConstrRhs };
  })();

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">模块 03</span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">四大灵敏度变动分析与最优基维持引擎</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              基于基逆矩阵 $B^{'{'}-1{'}'}$ 与对偶单纯形法，演算价值系数 $c_j$、资源限量 $b_i$、技术系数 $a_{'{'}ij{'}'}$ 摄动范围，以及引入新产品与新约束的快速再优化。
            </p>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="flex items-center gap-2 mt-3 border-b border-slate-200 text-xs font-medium">
          <button
            onClick={() => setActiveTab('cj')}
            className={`pb-2.5 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'cj'
                ? 'border-blue-600 text-blue-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>① 价值系数 $c_j$ 变动</span>
          </button>
          <button
            onClick={() => setActiveTab('bi')}
            className={`pb-2.5 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'bi'
                ? 'border-blue-600 text-blue-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>② 资源限量 $b_i$ 变动</span>
          </button>
          <button
            onClick={() => setActiveTab('aij')}
            className={`pb-2.5 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'aij'
                ? 'border-blue-600 text-blue-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>③ 技术系数 $a_{'{'}ij{'}'}$ 变动</span>
          </button>
          <button
            onClick={() => setActiveTab('new_item')}
            className={`pb-2.5 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'new_item'
                ? 'border-blue-600 text-blue-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>④ 增加新变量/新约束 (对偶单纯形)</span>
          </button>
          <button
            onClick={() => setActiveTab('primal_dual')}
            className={`pb-2.5 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'primal_dual'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>⑤ 原-对偶孪生分屏对比 (Primal-Dual Twin View)</span>
          </button>
        </div>
      </div>

      {/* Tab 1: C_j Sensitivity */}
      {activeTab === 'cj' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">价值系数 $c_j$ 允许变动区间与最优性准则 ($\sigma_N \le 0$)</h3>
              <span className="text-[11px] text-slate-500">
                保持当前最优基 $B$ 的最优性不变
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sensitivity.cRanges.map((range, idx) => (
                <div key={idx} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${range.isBasic ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'}`}>
                        {range.isBasic ? '基变量' : '非基变量'}
                      </span>
                      <span className="font-bold text-xs text-slate-900">
                        {problem.variables[idx]?.name} (${range.varName}$)
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">当前 $c_{idx + 1} = {range.currentC}$</span>
                  </div>

                  <div className="my-2 p-2.5 bg-white rounded border border-slate-200/80">
                    <div className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider font-semibold">允许变动区间 (Allowable Range):</div>
                    <div className="text-sm font-bold text-blue-700 font-mono flex items-center justify-between">
                      <MathView
                        math={`[${range.minC === -Infinity ? '-\\infty' : formatNum(range.minC, 2)}, \\; ${range.maxC === Infinity ? '+\\infty' : formatNum(range.maxC, 2)}]`}
                      />
                      <span className="text-[11px] font-normal text-slate-500">
                        (下浮: {range.allowableDecrease === Infinity ? '∞' : formatNum(range.allowableDecrease, 2)}, 上浮: {range.allowableIncrease === Infinity ? '∞' : formatNum(range.allowableIncrease, 2)})
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1">
                    <div className="flex items-center justify-between">
                      <span>代数推导条件:</span>
                      <MathView math={range.formula} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {range.isBasic
                        ? '作为基变量，改变其利润系数将同时扰动所有非基变量检验数。'
                        : `非基变量检验数当前为 ${formatNum(tableau.reducedCosts[idx], 2)}，利润上浮超过检验数绝对值时方值得生产。`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: B_i Sensitivity & Shadow Prices */}
      {activeTab === 'bi' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">资源限量 $b_i$ 允许变动区间与影子价格 (Shadow Price)</h3>
              <span className="text-[11px] text-slate-500">
                保持当前基可行性 ($x_B = B^{'{'}-1{'}'}b \ge 0$)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {sensitivity.bRanges.map((range, idx) => (
                <div key={idx} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-slate-900">
                      {range.constraintName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      当前 $b_{idx + 1} = {range.currentB}$
                    </span>
                  </div>

                  <div className="my-2 p-2.5 bg-white rounded border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">影子价格 $y_{idx + 1}^*$:</span>
                      <span className={`font-mono font-bold text-xs ${range.shadowPrice > 0 ? 'text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded' : 'text-slate-500'}`}>
                        {formatNum(range.shadowPrice, 2)}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                      <div>允许范围 (Feasibility Range):</div>
                      <div className="font-bold text-slate-900 font-mono mt-0.5 text-xs">
                        <MathView
                          math={`[${formatNum(range.minB, 1)}, \\; ${range.maxB === Infinity ? '+\\infty' : formatNum(range.maxB, 1)}]`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 leading-relaxed">
                    {range.shadowPrice > 0
                      ? `紧约束。在此范围内，每追加 1 单位该资源，总收益提升 ${formatNum(range.shadowPrice, 2)} 元。`
                      : '松弛资源，追加该资源不会产生任何边际增量收益。'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: A_ij Technical Coefficients */}
      {activeTab === 'aij' && (
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">技术系数 $a_{'{'}ij{'}'}$ 摄动代数推导与基稳定性</h3>
            <span className="text-[11px] text-slate-500">工艺革新与物料消耗定额变动</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 text-xs block">1. 非基变量技术系数列 $P_j$ 摄动</span>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                设非基变量 $x_j$ 的工艺消耗列变为 $P_j' = P_j + \Delta P_j$。因其不参与基矩阵 $B$，基逆 $B^{'{'}-1{'}'}$ 保持不变。只需检验新检验数：
              </p>
              <div className="bg-white p-2 rounded border border-slate-200">
                <MathView math="\sigma_j' = c_j - c_B^T B^{-1} P_j' = c_j - y^* P_j' \le 0" block />
              </div>
              <p className="text-slate-500 text-[10px]">
                只要综合影子成本 $y^* P_j'$ 依然大于等于单位收益 $c_j$，现有最优生产组合便不受影响。
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 text-xs block">2. 基变量技术系数列 $P_k$ 摄动</span>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                若基变量 $x_k$ 的消耗系数改变，基矩阵变为 $B' = B + \Delta P_k e_k^T$。利用 Sherman-Morrison 逆矩阵摄动公式：
              </p>
              <div className="bg-white p-2 rounded border border-slate-200">
                <MathView math="(B')^{-1} = B^{-1} - \frac{B^{-1} \Delta P_k e_k^T B^{-1}}{1 + e_k^T B^{-1} \Delta P_k}" block />
              </div>
              <p className="text-slate-500 text-[10px]">
                需同时满足分母非零（基非奇异）、$(B')^{'{'}-1{'}'}b \ge 0$（可行性）与 $\sigma_N' \le 0$（最优性）。
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Adding New Variable / New Constraint (Dual Simplex) */}
      {activeTab === 'new_item' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* New Variable Evaluation */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <PlusCircle className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">引入新产品/新变量评估 ($x_{'{'}n+1{'}'}$)</h3>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1 text-[11px]">新产品名称与代号:</label>
                <input
                  type="text"
                  value={newVarName}
                  onChange={e => setNewVarName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-600 font-medium block mb-1 text-[11px]">预期单件利润 $c_{'{'}n+1{'}'}$:</label>
                  <input
                    type="number"
                    value={newVarC}
                    onChange={e => setNewVarC(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1 text-[11px]">约束1消耗 ($a_{'{'}1,n+1{'}'}$):</label>
                  <input
                    type="number"
                    value={newVarCoeffs[0] || 0}
                    onChange={e => setNewVarCoeffs([Number(e.target.value), newVarCoeffs[1] || 0])}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Evaluation Outcome */}
              <div className={`p-3 rounded-lg border ${newVarReducedCost > 0 ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs">
                    检验数 $\sigma_{'{'}n+1{'}'} = c_{'{'}n+1{'}'} - y^* P_{'{'}n+1{'}'}$:
                  </span>
                  <span className={`font-mono font-bold text-xs ${newVarReducedCost > 0 ? 'text-amber-700' : 'text-blue-800'}`}>
                    {formatNum(newVarReducedCost, 2)}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px]">
                  {newVarReducedCost > 0 ? (
                    <div className="flex items-start gap-1.5 text-amber-800">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        $\sigma_{'{'}n+1{'}'} &gt; 0$！生产该新产品有利可图，当前最优解被打破，将作为进基变量触发常规单纯形法迭代。
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-1.5 text-blue-800">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        $\sigma_{'{'}n+1{'}'} \le 0$。新产品利润不及所耗资源的影子价值，保持 $x_{'{'}n+1{'}'}^* = 0$ 不生产，当前最优基维持稳定。
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* New Constraint & Dual Simplex Re-optimization */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Cpu className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">增加新约束与对偶单纯形法续解</h3>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1 text-[11px]">新约束名称:</label>
                <input
                  type="text"
                  value={newConstrName}
                  onChange={e => setNewConstrName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-slate-600 font-medium block mb-1 text-[11px]">$x_1$ 系数:</label>
                  <input
                    type="number"
                    value={newConstrCoeffs[0] || 0}
                    onChange={e => setNewConstrCoeffs([Number(e.target.value), newConstrCoeffs[1] || 0])}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1 text-[11px]">$x_2$ 系数:</label>
                  <input
                    type="number"
                    value={newConstrCoeffs[1] || 0}
                    onChange={e => setNewConstrCoeffs([newConstrCoeffs[0] || 0, Number(e.target.value)])}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1 text-[11px]">限额 $b_{'{'}m+1{'}'}$:</label>
                  <input
                    type="number"
                    value={newConstrRhs}
                    onChange={e => setNewConstrRhs(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded border border-slate-300 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Check if current optimal solution violates new constraint */}
              <div className={`p-3 rounded-lg border ${newConstrEval.isSatisfied ? 'bg-blue-50 border-blue-200' : 'bg-rose-50 border-rose-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs">
                    代入当前最优解 $x^* = ({formatNum(tableau.xStar[0], 1)}, {formatNum(tableau.xStar[1], 1)})$
                  </span>
                  <span className="font-mono text-[11px]">
                    LHS = {formatNum(newConstrEval.lhs, 1)} / 限额 {newConstrRhs}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px]">
                  {newConstrEval.isSatisfied ? (
                    <div className="flex items-start gap-1.5 text-blue-800">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        当前最优解满足新约束！无需重新计算，现有解依然是全局最优解。
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-1.5 text-rose-800">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        违背新约束（超额 {formatNum(newConstrEval.violation, 1)}）！添加松弛变量后常数项为负，启动<strong>对偶单纯形法 (Dual Simplex)</strong> 续解，无需从头重算！
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Primal-Dual Twin View */}
      {activeTab === 'primal_dual' && (
        <PrimalDualTwinSlice
          problem={problem}
          tableau={tableau}
          onUpdateProblem={onUpdateProblem}
        />
      )}
    </div>
  );
};
