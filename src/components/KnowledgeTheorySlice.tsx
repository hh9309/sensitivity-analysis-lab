import React from 'react';
import { MathView } from './MathView';
import { BookOpen, Network, ShieldCheck, Cpu, GitBranch, ArrowRight, Lightbulb } from 'lucide-react';

export const KnowledgeTheorySlice: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">模块 08</span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">知识导引与运筹理论图谱 (Operations Research Theory Atlas)</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              深度解析矩阵摄动理论、对偶单纯形法续解机制、影子价格（对偶变量）经济涵义、100% 规则及参数线性规划的数学统一性。
            </p>
          </div>
        </div>
      </div>

      {/* Theory Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-slate-700">
        {/* Card 1: Matrix Perturbation Theory */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Network className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-tight">1. 矩阵摄动理论与单纯形表代数</h3>
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            线性规划最优解的全部信息均由基逆矩阵 <MathView math="B^{-1}" /> 唯一确定。单纯形表的任一状态可形式化表述为：
          </p>
          <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
            <MathView math="T(B) = \begin{bmatrix} B^{-1}A & B^{-1}b \\ c - c_B^T B^{-1}A & -c_B^T B^{-1}b \end{bmatrix}" block />
          </div>
          <ul className="space-y-1 text-[11px] list-disc list-inside text-slate-600">
            <li><strong>原问题可行性：</strong> <MathView math="x_B = B^{-1}b \ge 0" /> （常数项非负）</li>
            <li><strong>对偶问题可行性 (最优性)：</strong> <MathView math="\sigma_N^T = c_N^T - c_B^T B^{-1} N \le 0" /> （检验数非正）</li>
          </ul>
        </div>

        {/* Card 2: Dual Simplex Method */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Cpu className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-tight">2. 对偶单纯形法 (Dual Simplex Method) 续解机制</h3>
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            当引入更严格的新约束或资源削减导致 <MathView math="b_i < 0" /> 时，当前单纯形表满足<strong>对偶可行（<MathView math="\sigma \le 0" />）但原不可行（<MathView math="x_B < 0" />）</strong>。
          </p>
          <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
            <div className="text-[10px] font-semibold text-slate-700 mb-1">对偶主元选取规则 (Dual Ratio Test):</div>
            <MathView math="\theta = \min \left\{ \frac{\sigma_j}{y_{lj}} \;\middle|\; y_{lj} < 0 \right\}" block />
          </div>
          <p className="text-slate-500 text-[10px]">
            通过在保持对偶可行的前提下消除负分量，避免了添加人工变量和第一阶段从头求解的巨大算力开销。
          </p>
        </div>

        {/* Card 3: Shadow Price & Complementary Slackness */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-tight">3. 影子价格 (Shadow Price) 与互补松弛定理</h3>
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            影子价格向量 <MathView math="y^* = c_B^T B^{-1}" /> 在经济学上代表第 <MathView math="i" /> 种资源的边际贡献率（Marginal Productivity）。
          </p>
          <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
            <MathView math="y_i^* \cdot (b_i - A_i x^*) = 0, \quad \forall i = 1, \dots, m" block />
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            <strong>互补松弛定理推论：</strong> 若某种资源有富余（松弛变量 <MathView math="s_i > 0" />），则其影子价格必为 0（<MathView math="y_i^* = 0" />）；反之，若影子价格严格大于 0，则该资源必处于满负荷瓶颈状态（紧约束）。
          </p>
        </div>

        {/* Card 4: 100% Rule & Parametric LP */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <GitBranch className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-tight">4. 100% 规则与参数规划凸性分析</h3>
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            针对多个参数同时摄动，100% 规则给出了基维持不变的凸组合充分条件：
          </p>
          <div className="bg-slate-50 p-2.5 rounded border border-slate-200/80">
            <MathView math="\sum_{j: \Delta c_j > 0} \frac{\Delta c_j}{\Delta c_j^{\max}} + \sum_{j: \Delta c_j < 0} \frac{-\Delta c_j}{\Delta c_j^{\min}} \le 1" block />
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            <strong>参数规划凹凸性：</strong> 当极大化问题的目标系数随参数 <MathView math="\theta" /> 线性演变时，最优目标函数值 <MathView math="z^*(\theta) = \max_x (c + \theta d)^T x" /> 为凸的分段线性函数；而资源限量 <MathView math="b(\theta)" /> 变动时，<MathView math="z^*(\theta)" /> 为凹的分段线性函数。
          </p>
        </div>
      </div>

      {/* Operations Research Framework Map */}
      <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">运筹学灵敏度分析决策流线图 (Decision Workflow)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1 text-[11px]">Step 1. 摄动输入</span>
            <p className="text-slate-500 text-[10px]">检测发生变化的参数类型 (目标系数、资源限量、工艺定额、新变量/新约束)</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1 text-[11px]">Step 2. 代数校验</span>
            <p className="text-slate-500 text-[10px]">计算基逆常数项是否非负以及全变量检验数是否全部非正</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1 text-[11px]">Step 3. 分支策略</span>
            <p className="text-slate-500 text-[10px]">若仍满足条件，直接输出新最优值；若违背，进入相应单纯形迭代分支</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1 text-[11px]">Step 4. 单纯形续解</span>
            <p className="text-slate-500 text-[10px]">对偶可行启动对偶单纯形法；原可行启动常规单纯形法迭代</p>
          </div>
        </div>
      </div>
    </div>
  );
};
