import React, { useState, useMemo } from 'react';
import { LPProblem, SimplexTableau } from './types';
import { CLASSIC_CASES } from './data/cases';
import { solveLP } from './utils/simplexEngine';
import { ModelingBasisSlice } from './components/ModelingBasisSlice';
import { FeasibleRegion2DSlice } from './components/FeasibleRegion2DSlice';
import { FourSensitivitySlice } from './components/FourSensitivitySlice';
import { ParametricEvolutionSlice } from './components/ParametricEvolutionSlice';
import { CasesLibrarySlice } from './components/CasesLibrarySlice';
import { CodeEngineSlice } from './components/CodeEngineSlice';
import { AiAssistantSlice } from './components/AiAssistantSlice';
import { KnowledgeTheorySlice } from './components/KnowledgeTheorySlice';
import {
  Layers,
  Compass,
  Sliders,
  LineChart,
  Briefcase,
  Code2,
  Bot,
  BookOpen,
  ChevronDown,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Cpu,
  Download
} from 'lucide-react';

export default function App() {
  // Active problem state
  const [problem, setProblem] = useState<LPProblem>(CLASSIC_CASES[0]);
  // Active slice tab
  const [activeSlice, setActiveSlice] = useState<number>(1);

  // Compute live Simplex Tableau
  const tableau: SimplexTableau = useMemo(() => {
    return solveLP(problem);
  }, [problem]);

  const handleResetCase = () => {
    const original = CLASSIC_CASES.find(c => c.id === problem.id) || CLASSIC_CASES[0];
    setProblem(JSON.parse(JSON.stringify(original)));
  };

  const handleSelectCase = (newProblem: LPProblem) => {
    setProblem(JSON.parse(JSON.stringify(newProblem)));
  };

  const SLICE_TABS = [
    { id: 1, tag: '01', name: '建模基础', icon: Layers },
    { id: 2, tag: '02', name: '2D可行域', icon: Compass },
    { id: 3, tag: '03', name: '参数分析', icon: Sliders },
    { id: 4, tag: '04', name: '区间演播', icon: LineChart },
    { id: 5, tag: '05', name: '案例库', icon: Briefcase },
    { id: 6, tag: '06', name: '代码引擎', icon: Code2 },
    { id: 7, tag: '07', name: 'AI助手', icon: Bot },
    { id: 8, tag: '08', name: '知识导引', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-slate-800 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Top Header - High Density Pro Style */}
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-sm shadow-2xs">
            Σ
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              <span>运筹学灵敏度分析与参数演化实验室</span>
              <span className="hidden md:inline-block text-slate-400 font-normal text-xs font-mono">v2.4.0-Pro</span>
            </h1>
          </div>
        </div>

        {/* Action Controls & Case Selector */}
        <div className="flex items-center gap-2">
          {/* Case Dropdown */}
          <div className="relative">
            <select
              value={problem.id}
              onChange={e => {
                const found = CLASSIC_CASES.find(c => c.id === e.target.value);
                if (found) handleSelectCase(found);
              }}
              className="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-medium rounded pl-2.5 pr-7 py-1.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {CLASSIC_CASES.map(c => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={handleResetCase}
            title="重置当前案例至初始基准参数"
            className="p-1.5 text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <span className="hidden sm:inline-flex px-2.5 py-1 bg-blue-50 text-blue-600 text-xs font-medium rounded border border-blue-100 items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <span>实时计算中</span>
          </span>

          <button
            onClick={() => setActiveSlice(7)}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded flex items-center gap-1 transition-colors"
          >
            <Bot className="w-3 h-3 text-blue-400" />
            <span>AI 诊断</span>
          </button>
        </div>
      </header>

      {/* 8-Slice Dense Navigation Bar */}
      <nav className="h-12 bg-slate-50 border-b border-slate-200 grid grid-cols-4 sm:grid-cols-8 divide-x divide-slate-200 shrink-0 sticky top-14 z-30">
        {SLICE_TABS.map(tab => {
          const isActive = activeSlice === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSlice(tab.id)}
              className={`flex flex-col items-center justify-center transition-colors group relative ${
                isActive
                  ? 'bg-white border-b-2 border-blue-600 text-blue-600 font-bold'
                  : 'hover:bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className={`text-[10px] uppercase font-bold ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-500'}`}>
                {tab.tag}
              </span>
              <span className="text-xs">{tab.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {/* Slice 1: LP Modeling & Basis Engine */}
        {activeSlice === 1 && (
          <ModelingBasisSlice problem={problem} tableau={tableau} />
        )}

        {/* Slice 2: 2D Feasible Region & Isoprofit Line Animation */}
        {activeSlice === 2 && (
          <FeasibleRegion2DSlice
            problem={problem}
            tableau={tableau}
            onUpdateProblem={setProblem}
          />
        )}

        {/* Slice 3: Four Sensitivity Modules */}
        {activeSlice === 3 && (
          <FourSensitivitySlice
            problem={problem}
            tableau={tableau}
            onUpdateProblem={setProblem}
          />
        )}

        {/* Slice 4: Parametric Evolution & 100% Rule */}
        {activeSlice === 4 && (
          <ParametricEvolutionSlice problem={problem} tableau={tableau} />
        )}

        {/* Slice 5: Six Classic Cases Library */}
        {activeSlice === 5 && (
          <CasesLibrarySlice
            activeCaseId={problem.id}
            onSelectCase={selected => {
              handleSelectCase(selected);
              setActiveSlice(2); // Jump to 2D view after loading
            }}
          />
        )}

        {/* Slice 6: Python / SciPy / NumPy Code Engine */}
        {activeSlice === 6 && (
          <CodeEngineSlice problem={problem} tableau={tableau} />
        )}

        {/* Slice 7: AI Operations Research Dialog Window */}
        {activeSlice === 7 && (
          <AiAssistantSlice problem={problem} tableau={tableau} />
        )}

        {/* Slice 8: Theory Atlas & Knowledge Guidance */}
        {activeSlice === 8 && <KnowledgeTheorySlice />}
      </main>

      {/* High Density Footer */}
      <footer className="h-8 bg-slate-900 flex items-center px-4 sm:px-6 justify-between text-[10px] text-slate-400 shrink-0 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
            <span>Engine: SciPy 1.11 / NumPy 1.26</span>
          </span>
          <span className="opacity-40">|</span>
          <span>Matrix Mode: Sparse Basis $B^{'{'}-1{'}'}$</span>
          <span className="opacity-40">|</span>
          <span>Dual Simplex: Active</span>
        </div>
        <div className="hidden sm:block text-slate-500">
          运筹学灵敏度分析与参数演化实验室 • 严谨代数与几何协同
        </div>
      </footer>
    </div>
  );
}
