import React from 'react';
import { LPProblem } from '../types';
import { CLASSIC_CASES } from '../data/cases';
import { MathView } from './MathView';
import { Briefcase, ArrowUpRight, Check, Tag } from 'lucide-react';

interface Props {
  activeCaseId: string;
  onSelectCase: (problem: LPProblem) => void;
}

export const CasesLibrarySlice: React.FC<Props> = ({ activeCaseId, onSelectCase }) => {
  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">模块 05</span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">六大经典运筹应用案例库 (Classic OR Case Library)</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              汇聚工厂产品定价、原料价格调配、人力弹性排班、物流运价调整、投资组合风险及供应链产能扩建等场景，一键载入开展参数灵敏度演播。
            </p>
          </div>
        </div>
      </div>

      {/* Case Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CLASSIC_CASES.map(caseItem => {
          const isSelected = caseItem.id === activeCaseId;

          return (
            <div
              key={caseItem.id}
              className={`rounded-xl p-4 border transition-all flex flex-col justify-between ${
                isSelected
                  ? 'bg-gradient-to-b from-blue-50/40 to-white border-blue-500 shadow-sm ring-1 ring-blue-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1">
                    <Tag className="w-2.5 h-2.5" />
                    {caseItem.category}
                  </span>
                  {isSelected && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white flex items-center gap-1">
                      <Check className="w-2.5 h-2.5" /> 演练中
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-slate-900 mb-1.5">
                  {caseItem.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed mb-3">
                  {caseItem.description}
                </p>

                {/* Math Preview */}
                <div className="bg-slate-50 rounded p-2.5 border border-slate-100 mb-2.5 space-y-1 text-xs text-slate-700">
                  <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">目标函数:</div>
                  <MathView
                    math={`\\max z = ${caseItem.variables.map(v => `${v.c}${v.symbol}`).join(' + ')}`}
                  />
                  <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider pt-1">主要约束:</div>
                  <div className="space-y-0.5">
                    {caseItem.constraints.slice(0, 2).map((c, i) => (
                      <div key={i} className="truncate text-[11px] text-slate-600">
                        • {c.name} (≤ {c.rhs})
                      </div>
                    ))}
                  </div>
                </div>

                {caseItem.decisionAdvice && (
                  <div className="text-[10px] text-slate-600 bg-amber-50/70 p-2 rounded border border-amber-200/70 mb-3 leading-normal">
                    <span className="font-semibold text-amber-900 block mb-0.5">💡 运筹决策洞察:</span>
                    {caseItem.decisionAdvice}
                  </div>
                )}
              </div>

              <button
                onClick={() => onSelectCase(caseItem)}
                className={`w-full py-1.5 px-3 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-2xs'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <span>{isSelected ? '正在实时演练' : '一键载入并演练'}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
