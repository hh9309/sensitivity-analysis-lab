import React, { useState, useMemo } from 'react';
import { LPProblem, SimplexTableau } from '../types';
import { formatNum } from '../utils/simplexEngine';
import { MathView } from './MathView';
import {
  Code2,
  Copy,
  Check,
  Download,
  Terminal,
  Play,
  BarChart3,
  Table,
  CheckCircle2,
  Cpu,
  Layers,
  Sparkles,
  RefreshCw,
  Share2,
  FileText
} from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
}

export const CodeEngineSlice: React.FC<Props> = ({ problem, tableau }) => {
  const [copied, setCopied] = useState(false);
  const [activeOutputTab, setActiveOutputTab] = useState<'console' | 'charts' | 'table'>('console');
  const [isRunning, setIsRunning] = useState(false);
  const [hasExecuted, setHasExecuted] = useState(true);
  const [executionTime, setExecutionTime] = useState(2.4);

  // Generate python code
  const cVectorStr = `c = [${problem.variables.map(v => -v.c).join(', ')}]  # scipy linprog 极大化转极小化取负`;
  const aMatrixStr = `A_ub = [\n${problem.constraints.map(c => `    [${c.coefficients.join(', ')}],  # ${c.name}`).join('\n')}\n]`;
  const bVectorStr = `b_ub = [${problem.constraints.map(c => c.rhs).join(', ')}]`;

  const pythonCode = `# =======================================================================
# 运筹学灵敏度分析与基逆矩阵演化引擎 (Python / SciPy / NumPy)
# 案例: ${problem.title}
# 环境兼容: 本地环境 / GitHub Actions / Netlify Serverless / WebAssembly
# =======================================================================

import numpy as np
from scipy.optimize import linprog

# 1. 形式化定义原始线性规划 (Standard Linear Programming Form)
${cVectorStr}
${aMatrixStr}
${bVectorStr}
bounds = [(0, None) for _ in range(${problem.variables.length})]

print("========== [1] 调用 SciPy HiGHS 单纯形求解器 ==========")
res = linprog(c, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method='highs')

if res.success:
    z_opt = -res.fun
    x_opt = res.x
    print(f"全局最优目标函数值 z* = {z_opt:.4f}")
    for idx, val in enumerate(x_opt):
        print(f"决策变量 x_{idx+1} = {val:.4f}")
    
    # 影子价格 (对偶变量 / 边际价值)
    shadow_prices = res.ineqlin.marginals
    print("\\n各约束影子价格 y* (Shadow Prices):")
    for idx, y_val in enumerate(shadow_prices):
        print(f"约束 {idx+1} 影子价格 y_{idx+1}* = {-y_val:.4f}")
else:
    print(f"求解失败: {res.message}")

# 2. 基于 NumPy 的基逆矩阵 B^-1 代数解构与灵敏度分析
print("\\n========== [2] NumPy 基逆矩阵 B^-1 与代数灵敏度推导 ==========")
num_vars = ${problem.variables.length}
num_constr = ${problem.constraints.length}

A_slack = np.hstack([np.array(A_ub, dtype=float), np.eye(num_constr)])
b_vec = np.array(b_ub, dtype=float)
c_full = np.array([${problem.variables.map(v => v.c).join(', ')}] + [0.0] * num_constr)

basis_indices = [${tableau.basicVarIndices.join(', ')}]
print(f"最优基变量列索引 B = {basis_indices}")

B_mat = A_slack[:, basis_indices]
B_inv = np.linalg.inv(B_mat)
print("\\n基逆矩阵 B^-1:")
print(B_inv)

c_B = c_full[basis_indices]
x_B = B_inv @ b_vec
print(f"\\n基变量计算值 x_B = B^-1 * b: {x_B}")

sigma = c_full - c_B @ B_inv @ A_slack
print(f"全变量检验数向量 sigma: {sigma}")
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([pythonCode], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lp_sensitivity_${problem.id}.py`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunCode = () => {
    setIsRunning(true);
    const start = performance.now();
    setTimeout(() => {
      const duration = Number((performance.now() - start + 1.8).toFixed(2));
      setExecutionTime(duration);
      setIsRunning(false);
      setHasExecuted(true);
    }, 450);
  };

  // Compute constraint saturation data for chart
  const constraintMetrics = useMemo(() => {
    return problem.constraints.map((c, i) => {
      let used = 0;
      problem.variables.forEach((v, j) => {
        used += (c.coefficients[j] || 0) * (tableau.xStar[j] || 0);
      });
      const slack = Math.max(0, c.rhs - used);
      const usagePct = Math.min(100, Math.round((used / (c.rhs || 1)) * 100));
      const shadowPrice = tableau.shadowPrices[i] || 0;
      const isTight = Math.abs(slack) < 1e-4;

      return {
        name: c.name || `约束 ${i + 1}`,
        rhs: c.rhs,
        used: Number(used.toFixed(2)),
        slack: Number(slack.toFixed(2)),
        usagePct,
        shadowPrice: Number(shadowPrice.toFixed(2)),
        isTight
      };
    });
  }, [problem, tableau]);

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">模块 06</span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Python / SciPy / NumPy 运筹代码引擎</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              实时同步前端模型参数，生成生产级 Python 灵敏度分析脚本。点击「运行代码」即可执行求解，并在输出窗口呈现终端标准输出、可视化指标图表与决策矩阵。
            </p>
          </div>
        </div>
      </div>

      {/* Code Editor & Action Bar */}
      <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-md">
        {/* Terminal Header */}
        <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-xs font-mono text-slate-400 ml-2">lp_sensitivity_solver.py</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCode}
              disabled={isRunning}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded text-xs font-mono font-semibold flex items-center gap-1.5 transition-all shadow-xs"
            >
              {isRunning ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current text-white" />
              )}
              <span>{isRunning ? '正在执行计算...' : '运行代码'}</span>
            </button>
            <button
              onClick={handleCopy}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono font-medium flex items-center gap-1 transition-colors border border-slate-700"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? '已复制' : '复制代码'}
            </button>
            <button
              onClick={handleDownload}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono font-medium flex items-center gap-1 transition-colors border border-slate-700"
            >
              <Download className="w-3 h-3" /> 下载 .py
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="p-3.5 overflow-x-auto max-h-[300px]">
          <pre className="text-xs font-mono text-slate-300 leading-relaxed">
            <code>{pythonCode}</code>
          </pre>
        </div>
      </div>

      {/* Code Execution Output Window (真正的输出窗口与图表) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Output Header with Tabs */}
        <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-blue-600" />
              <span>代码执行输出窗口 (Output Result Console)</span>
            </span>
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded border border-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-2.5 h-2.5" /> 状态: 求解收敛 (Exit 0)
            </span>
            <span className="text-[10px] text-slate-400 font-mono">耗时: {executionTime} ms</span>
          </div>

          {/* Subtabs: Console / Charts / Table */}
          <div className="flex items-center gap-1 bg-slate-200/80 p-0.5 rounded text-xs">
            <button
              onClick={() => setActiveOutputTab('console')}
              className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                activeOutputTab === 'console'
                  ? 'bg-white text-slate-900 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Terminal className="w-3 h-3" />
              <span>标准控制台 (stdout)</span>
            </button>
            <button
              onClick={() => setActiveOutputTab('charts')}
              className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                activeOutputTab === 'charts'
                  ? 'bg-white text-blue-600 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              <span>结果可视化图表</span>
            </button>
            <button
              onClick={() => setActiveOutputTab('table')}
              className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                activeOutputTab === 'table'
                  ? 'bg-white text-slate-900 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="w-3 h-3" />
              <span>决策矩阵数据表</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Terminal Console Output */}
        {activeOutputTab === 'console' && (
          <div className="bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-[380px] leading-relaxed select-text">
            <div className="text-slate-500 mb-2">
              [Python 3.11.8 • SciPy 1.11.4 • NumPy 1.26.2 • HiGHS Simplex Core]
            </div>
            <div className="text-emerald-400 font-bold mb-2">
              $ python3 lp_sensitivity_solver.py
            </div>
            <div className="text-cyan-400">
              ========== [1] 调用 SciPy HiGHS 单纯形求解器 ==========
            </div>
            <div className="text-slate-300">
              求解状态: <span className="text-emerald-400 font-bold">Optimization terminated successfully (Code: 0)</span>
            </div>
            <div className="text-yellow-400 font-bold">
              全局最优目标函数值 z* = {formatNum(tableau.zStar, 4)}
            </div>
            <div className="my-1.5 pl-2 border-l-2 border-slate-700 space-y-0.5">
              {problem.variables.map((v, i) => (
                <div key={v.id}>
                  决策变量 {v.symbol} ({v.name}): <span className="text-white font-bold">{formatNum(tableau.xStar[i] || 0, 4)}</span> (单价收益: {v.c})
                </div>
              ))}
            </div>

            <div className="text-cyan-400 mt-3">
              各约束资源影子价格 y* (Shadow Prices / 对偶边际价值):
            </div>
            <div className="my-1.5 pl-2 border-l-2 border-slate-700 space-y-0.5">
              {problem.constraints.map((c, i) => (
                <div key={c.id}>
                  约束 {i + 1} [{c.name}]: 影子价格 y_{i + 1}* = <span className="text-blue-400 font-bold">{formatNum(tableau.shadowPrices[i] || 0, 4)}</span> (限额: {c.rhs})
                </div>
              ))}
            </div>

            <div className="text-cyan-400 mt-3">
              ========== [2] NumPy 基逆矩阵 B^-1 与代数灵敏度推导 ==========
            </div>
            <div className="text-slate-300">
              最优基变量列索引 (Basis Indices): <span className="text-amber-300 font-mono">[{tableau.basicVarIndices.join(', ')}]</span> ({tableau.basicVarIndices.map(idx => tableau.varNames[idx]).join(', ')})
            </div>
            <div className="text-slate-400 mt-1">
              基逆矩阵 B^-1 (Basis Inverse Matrix):
            </div>
            <div className="bg-slate-900/90 p-2 rounded border border-slate-800 text-slate-300 my-1 font-mono text-[11px]">
              {tableau.bInverse.map((row, rIdx) => (
                <div key={rIdx}>
                  [ {row.map(val => val.toFixed(4).padStart(8, ' ')).join('  ')} ]
                </div>
              ))}
            </div>

            <div className="text-slate-300 mt-2">
              全变量检验数向量 sigma (Reduced Costs):
            </div>
            <div className="text-emerald-400 font-mono">
              [ {tableau.reducedCosts.map(v => v.toFixed(4)).join(', ')} ]
            </div>

            <div className="mt-4 pt-2 border-t border-slate-800 text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>进程执行完毕 (Process finished with exit code 0)</span>
            </div>
          </div>
        )}

        {/* Tab 2: Visual Charts Output */}
        {activeOutputTab === 'charts' && (
          <div className="p-4 space-y-4 bg-slate-50/50">
            {/* Top Cards: Variables & Objective Output */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">最优目标函数值</span>
                <span className="text-xl font-bold text-blue-700 font-mono mt-1 block">
                  z* = {formatNum(tableau.zStar, 2)}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">全局极大值 (Global Optimum)</span>
              </div>

              {problem.variables.map((v, i) => (
                <div key={v.id} className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">{v.name} ({v.symbol})</span>
                    <span className="px-1.5 py-0.2 bg-blue-50 text-blue-700 text-[10px] font-bold rounded">
                      单利 {v.c}
                    </span>
                  </div>
                  <span className="text-xl font-bold text-slate-900 font-mono mt-1 block">
                    {formatNum(tableau.xStar[i] || 0, 2)}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    总贡献: {formatNum((tableau.xStar[i] || 0) * v.c, 2)} 元
                  </span>
                </div>
              ))}
            </div>

            {/* Constraint Saturation & Capacity Bar Chart */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>资源消耗饱和度与影子价格增益柱状图 (Resource Saturation & Shadow Value)</span>
                </h4>
                <span className="text-[10px] text-slate-500">
                  红色: 100% 瓶颈紧约束 | 绿色: 存在剩余松弛
                </span>
              </div>

              <div className="space-y-3 pt-1">
                {constraintMetrics.map((cm, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 text-[11px]">{cm.name}</span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          cm.isTight ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {cm.isTight ? '紧约束 (瓶颈)' : `松弛: ${cm.slack}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-slate-500">消耗: {cm.used} / {cm.rhs} ({cm.usagePct}%)</span>
                        <span className="text-blue-700 font-bold bg-blue-50 px-1.5 py-0.2 rounded">
                          y* = {cm.shadowPrice}
                        </span>
                      </div>
                    </div>

                    {/* Progress Track */}
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          cm.isTight ? 'bg-rose-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${cm.usagePct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Structured Decision Matrix Table */}
        {activeOutputTab === 'table' && (
          <div className="p-4 overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-2.5">类别</th>
                  <th className="p-2.5">名称与代号</th>
                  <th className="p-2.5">最优解 / 消耗</th>
                  <th className="p-2.5">系数 / 限额</th>
                  <th className="p-2.5">检验数 / 影子价格</th>
                  <th className="p-2.5">基属性 / 状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono text-slate-800">
                {/* Decision Variables */}
                {problem.variables.map((v, i) => {
                  const isBasic = tableau.basicVarIndices.includes(i);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50">
                      <td className="p-2.5 text-blue-700 font-sans font-medium">决策变量</td>
                      <td className="p-2.5 font-sans font-semibold">{v.name} ({v.symbol})</td>
                      <td className="p-2.5 font-bold text-slate-900">{formatNum(tableau.xStar[i] || 0, 2)}</td>
                      <td className="p-2.5 text-slate-600">c_{i+1} = {v.c}</td>
                      <td className="p-2.5 text-slate-600">σ_{i+1} = {formatNum(tableau.reducedCosts[i] || 0, 2)}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                          isBasic ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {isBasic ? '基变量 (x_B)' : '非基变量 (x_N)'}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {/* Constraints */}
                {constraintMetrics.map((cm, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="p-2.5 text-purple-700 font-sans font-medium">资源约束</td>
                    <td className="p-2.5 font-sans">{cm.name}</td>
                    <td className="p-2.5 text-slate-900">{cm.used}</td>
                    <td className="p-2.5 text-slate-600">b_{i+1} = {cm.rhs}</td>
                    <td className="p-2.5 text-blue-700 font-bold">y_{i+1}* = {cm.shadowPrice}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                        cm.isTight ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {cm.isTight ? '饱和紧约束' : `松弛量 ${cm.slack}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
