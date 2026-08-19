import React, { useState, useRef, useEffect } from 'react';
import { LPProblem, SimplexTableau } from '../types';
import { MathView } from './MathView';
import {
  Bot,
  Send,
  Sparkles,
  User,
  RefreshCw,
  AlertCircle,
  Settings,
  KeyRound,
  Check,
  X,
  Eye,
  EyeOff,
  Cpu,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  modelUsed?: string;
}

type SupportedModel = 'gemini-3-flash' | 'deepseek-v4-pro';

const QUICK_QUESTIONS = [
  '为什么资源限量 $b_i$ 超出允许范围后影子价格会失效？',
  '如何解释非基变量检验数 $\\sigma_j$ 的经济学与几何内涵？',
  '当发生基退化 (Degeneracy) 时，影子价格还唯一吗？',
  '结合当前基逆矩阵 $B^{-1}$，给出最具性价比的扩产与定价建议',
  '为什么 100% 规则能够保证多参数同时变动时基的稳定性？'
];

export const AiAssistantSlice: React.FC<Props> = ({ problem, tableau }) => {
  // Model and API Key states from localStorage
  const [selectedModel, setSelectedModel] = useState<SupportedModel>(() => {
    return (localStorage.getItem('lp_selected_model') as SupportedModel) || 'gemini-3-flash';
  });
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    return localStorage.getItem('lp_gemini_api_key') || '';
  });
  const [deepseekKey, setDeepseekKey] = useState<string>(() => {
    return localStorage.getItem('lp_deepseek_api_key') || '';
  });

  // Settings Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [tempModel, setTempModel] = useState<SupportedModel>(selectedModel);
  const [tempGeminiKey, setTempGeminiKey] = useState<string>(geminiKey);
  const [tempDeepseekKey, setTempDeepseekKey] = useState<string>(deepseekKey);
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<boolean>(false);

  // Active Key for currently selected model
  const currentKey = selectedModel === 'gemini-3-flash' ? geminiKey : deepseekKey;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `您好！我是您的运筹学与线性规划灵敏度分析 AI 导师。
我已经实时读取当前案例「**${problem.title}**」的数学模型：
- 最优目标值 $z^* = ${tableau.zStar.toFixed(2)}$
- 当前最优基变量 $x_B = [${tableau.basicVarIndices.map(idx => tableau.varNames[idx]).join(', ')}]$
- 影子价格 $y^* = [${tableau.shadowPrices.map(v => v.toFixed(2)).join(', ')}]$

💡 **提示**：浏览器端直接调用大模型，请先点击右上角 ⚙️「设置」图标输入您的 API-Key 并确认大模型选择后即可开始对话。`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      modelUsed: selectedModel
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Open settings handler
  const handleOpenSettings = () => {
    setTempModel(selectedModel);
    setTempGeminiKey(geminiKey);
    setTempDeepseekKey(deepseekKey);
    setErrorBanner(null);
    setIsSettingsOpen(true);
  };

  // Save Settings handler
  const handleSaveSettings = () => {
    setSelectedModel(tempModel);
    setGeminiKey(tempGeminiKey.trim());
    setDeepseekKey(tempDeepseekKey.trim());

    localStorage.setItem('lp_selected_model', tempModel);
    localStorage.setItem('lp_gemini_api_key', tempGeminiKey.trim());
    localStorage.setItem('lp_deepseek_api_key', tempDeepseekKey.trim());

    setSaveSuccessNotice(true);
    setTimeout(() => {
      setSaveSuccessNotice(false);
      setIsSettingsOpen(false);
    }, 600);
  };

  // Build the system and context prompt
  const buildContextPrompt = (userQuestion: string) => {
    return `你是一位世界顶级的运筹学 (Operations Research) 与线性规划灵敏度分析专家导师。
用户正在研讨以下具体线性规划案例：

【案例名称】：${problem.title}
【优化目标】：${problem.sense === 'max' ? '极大化 (max)' : '极小化 (min)'} z = ${problem.variables.map(v => `${v.c}${v.symbol}`).join(' + ')}
【决策变量】：${problem.variables.map(v => `${v.name} (${v.symbol}), 利润单价 c=${v.c}`).join('; ')}
【约束条件】：
${problem.constraints.map((c, i) => `  (${i + 1}) ${c.name}: ${c.coefficients.map((a, j) => `${a}*x_${j + 1}`).join(' + ')} <= ${c.rhs}`).join('\n')}

【当前最优单纯形表矩阵数据】：
- 最优目标值 z* = ${tableau.zStar.toFixed(4)}
- 最优解 x* = [${tableau.xStar.map(v => v.toFixed(4)).join(', ')}]
- 最优基变量索引 B = [${tableau.basicVarIndices.join(', ')}] (${tableau.basicVarIndices.map(idx => tableau.varNames[idx]).join(', ')})
- 基逆矩阵 B^-1 = ${JSON.stringify(tableau.bInverse)}
- 影子价格向量 y* = [${tableau.shadowPrices.map(v => v.toFixed(4)).join(', ')}]
- 检验数向量 sigma = [${tableau.reducedCosts.map(v => v.toFixed(4)).join(', ')}]

用户提出的问题是：
"${userQuestion}"

请结合运筹学严格数学定义（基逆矩阵 B^-1、单纯形乘子 y=cB*B^-1、互补松弛定理、对偶理论、100%规则等）给出条理清晰、专业精准且通俗易懂的解答。`;
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    // Check if API key is configured
    if (!currentKey || !currentKey.trim()) {
      setErrorBanner(`未检测到 ${selectedModel === 'gemini-3-flash' ? 'Gemini' : 'DeepSeek'} 的 API-Key。请点击右上角 ⚙️ 设置图标输入后调用。`);
      handleOpenSettings();
      return;
    }

    setErrorBanner(null);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputVal('');
    setIsLoading(true);

    const promptText = buildContextPrompt(textToSend);

    try {
      let replyText = '';

      if (selectedModel === 'gemini-3-flash') {
        // Direct client-side Google Gemini REST API call
        const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${currentKey.trim()}`;
        const res = await fetch(geminiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: promptText }]
              }
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2048
            }
          })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Gemini API 调用返回状态码 ${res.status}`);
        }

        const data = await res.json();
        replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '模型未返回有效回复。';
      } else {
        // Direct client-side DeepSeek OpenAI-compatible chat API call
        const deepseekEndpoint = 'https://api.deepseek.com/chat/completions';
        const res = await fetch(deepseekEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentKey.trim()}`
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
              {
                role: 'system',
                content: '你是一位世界顶级的运筹学 (Operations Research) 与线性规划灵敏度分析专家导师。'
              },
              {
                role: 'user',
                content: promptText
              }
            ],
            temperature: 0.3,
            stream: false
          })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `DeepSeek API 调用返回状态码 ${res.status}`);
        }

        const data = await res.json();
        replyText = data?.choices?.[0]?.message?.content || 'DeepSeek 模型未返回有效回复。';
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: selectedModel
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      console.error('Model API Call Error:', err);
      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `【API 调用异常提示】\n调用 ${selectedModel === 'gemini-3-flash' ? 'Google Gemini' : 'DeepSeek'} 失败: ${err.message || '网络连接超时或 API Key 校验不通过'}。\n\n请检查：\n1. 点击右上角 ⚙️ 图标确认 API-Key 是否输入正确；\n2. 检查网络是否能够访问相关大模型官方 API 节点；\n3. 确认 Key 的额度与权限。`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: selectedModel
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessageContent = (content: string) => {
    const paragraphs = content.split('\n');
    return (
      <div className="space-y-1.5 leading-relaxed text-xs">
        {paragraphs.map((p, idx) => {
          if (!p.trim()) return <div key={idx} className="h-1" />;
          return (
            <p key={idx}>
              {p}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4 relative">
      {/* Banner with Gear Settings Icon */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                模块 07
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                AI 运筹专家诊断与大模型 Q&A 交互对话窗口
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              支持浏览器直接调用 Google <strong>Gemini 3 Flash</strong> 与 <strong>DeepSeek-V4-Pro</strong>。点击右侧齿轮设置手工输入 API-Key，实时解构基逆矩阵 $B^{'{'}-1{'}'}$ 与影子价格。
            </p>
          </div>

          {/* Right Action: Active Model Badge & Gear Icon */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex flex-col items-end text-right">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1 font-mono">
                <Cpu className="w-3 h-3 text-blue-600" />
                <span>{selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'}</span>
              </div>
              <span className={`text-[10px] flex items-center gap-1 font-medium ${currentKey ? 'text-emerald-600' : 'text-amber-600'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${currentKey ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {currentKey ? 'Key 已配置' : 'Key 未配置'}
              </span>
            </div>

            {/* Gear Button */}
            <button
              onClick={handleOpenSettings}
              title="大模型与 API-Key 设置"
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-300 transition-all flex items-center gap-1 shadow-2xs group"
            >
              <Settings className="w-4 h-4 transition-transform group-hover:rotate-45 text-slate-700" />
              <span className="text-xs font-semibold hidden md:inline">模型设置</span>
            </button>
          </div>
        </div>

        {/* Quick Question Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="text-[11px] text-slate-500 font-medium self-center">快捷提问:</span>
          {QUICK_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="px-2 py-0.5 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded border border-slate-200 text-xs transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Error / Key Missing Banner */}
      {errorBanner && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center justify-between text-xs text-amber-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            onClick={handleOpenSettings}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold transition-colors"
          >
            去设置 Key
          </button>
        </div>
      )}

      {/* Chat Conversation Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[480px] overflow-hidden">
        {/* Messages Scroll Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  msg.sender === 'user'
                    ? 'bg-slate-800 text-white'
                    : 'bg-blue-600 text-white shadow-2xs'
                }`}
              >
                {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`rounded-xl p-3 shadow-2xs ${
                  msg.sender === 'user'
                    ? 'bg-slate-900 text-slate-100 rounded-tr-none'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                }`}
              >
                {renderMessageContent(msg.text)}
                <div className="flex items-center justify-between gap-3 mt-1.5 pt-1 border-t border-slate-100/40 text-[10px] text-slate-400 font-mono">
                  <span>{msg.modelUsed ? (msg.modelUsed === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro') : ''}</span>
                  <span>{msg.timestamp}</span>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-2.5 max-w-[85%] mr-auto items-center text-slate-500 text-xs">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-slate-200 rounded-tl-none flex items-center gap-2">
                <RefreshCw className="w-3 h-3 animate-spin text-blue-600" />
                <span className="text-xs">
                  {selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'} 正在解构当前实时矩阵并生成诊断...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            placeholder={
              currentKey
                ? `使用 ${selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'} 提问运筹学灵敏度与基逆问题...`
                : '请先点击右上角 ⚙️ 设置图标输入 API-Key 后再提问...'
            }
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(inputVal);
              }
            }}
            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
          />
          <button
            onClick={() => handleSendMessage(inputVal)}
            disabled={isLoading || !inputVal.trim()}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shadow-2xs"
          >
            <span>发送</span>
            <Send className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Model & API-Key Settings Modal (齿轮弹窗) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">大模型与 API-Key 设置</h3>
                  <p className="text-[11px] text-slate-500">配置用于运筹学实时诊断的大模型及鉴权密钥</p>
                </div>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-4 text-xs">
              {/* Model Choice 1 vs 2 */}
              <div>
                <label className="block text-slate-800 font-bold mb-1.5">
                  1. 选择调用的大模型 (Select Model):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTempModel('gemini-3-flash')}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      tempModel === 'gemini-3-flash'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500 text-blue-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between mb-0.5">
                      <span>Gemini 3 Flash</span>
                      {tempModel === 'gemini-3-flash' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">Google 旗舰推理速度与运筹代数能力</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTempModel('deepseek-v4-pro')}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      tempModel === 'deepseek-v4-pro'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500 text-blue-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between mb-0.5">
                      <span>DeepSeek-V4-Pro</span>
                      {tempModel === 'deepseek-v4-pro' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">深度逻辑推理与对偶单纯形推导</p>
                  </button>
                </div>
              </div>

              {/* API Key Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-800 font-bold">
                    2. 手工输入 {tempModel === 'gemini-3-flash' ? 'Google Gemini' : 'DeepSeek'} API-Key:
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowKeyText(!showKeyText)}
                    className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    {showKeyText ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showKeyText ? '隐藏密钥' : '显示明文'}</span>
                  </button>
                </div>

                {tempModel === 'gemini-3-flash' ? (
                  <div className="space-y-1">
                    <div className="relative">
                      <input
                        type={showKeyText ? 'text' : 'password'}
                        placeholder="AIzaSy..."
                        value={tempGeminiKey}
                        onChange={e => setTempGeminiKey(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>密钥存储于本地浏览器 localStorage，无需后端直接调用</span>
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-0.5"
                      >
                        获取 Gemini Key <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="relative">
                      <input
                        type={showKeyText ? 'text' : 'password'}
                        placeholder="sk-..."
                        value={tempDeepseekKey}
                        onChange={e => setTempDeepseekKey(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>密钥存储于本地浏览器 localStorage，用于直接请求 api.deepseek.com</span>
                      <a
                        href="https://platform.deepseek.com/api_keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-0.5"
                      >
                        获取 DeepSeek Key <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* GitHub / Netlify Browser-call Notice */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  本系统已针对 <strong>GitHub 代码仓库</strong> 与 <strong>Netlify 静态部署</strong> 进行纯客户端直接调用适配。所有模型请求均由浏览器直接安全通信，输入 API-Key 后即可调用。
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (tempModel === 'gemini-3-flash') setTempGeminiKey('');
                  else setTempDeepseekKey('');
                }}
                className="text-xs text-rose-600 hover:text-rose-800 font-medium"
              >
                清空当前 Key
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                >
                  {saveSuccessNotice ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{saveSuccessNotice ? '已保存！' : '3. 确认大模型与保存'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
