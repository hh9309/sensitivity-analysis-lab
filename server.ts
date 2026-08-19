import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || "";
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API Routes
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// AI Chat & Diagnosis Endpoint for Operations Research / LP Sensitivity Analysis
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, modelContext, conversationHistory = [] } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        reply: `【系统提示】检测到未配置 GEMINI_API_KEY。为您提供运筹学理论分析：
针对您关于「${message}」的问题：
1. 在线性规划中，基逆矩阵 $B^{-1}$ 是灵敏度分析的核心转换器。
2. 资源限量 $b_i$ 的允许范围由 $B^{-1}(b + \Delta b) \ge 0$ 确定。当 $b_i$ 越界时，当前基解将丧失可行性，系统发生基变换，影子价格 $y^* = c_B^T B^{-1}$ 产生阶梯跃迁。
3. 检验数 $\\sigma_j = c_j - c_B^T B^{-1} P_j$ 刻画了增加一单位非基变量 $x_j$ 对目标函数的边际贡献。当 $\\sigma_j \\le 0$（极大化问题）时，当前基保持最优。
可在“设置”面板中配置 Gemini API Key 获取更深度针对当前实时矩阵的生成式诊断。`,
        success: true,
      });
    }

    const ai = getGeminiClient();

    const systemInstruction = `你是一位世界顶级的运筹学（Operations Research）教授与线性规划算法专家。
你正在运筹学灵敏度分析与参数演化实验室中指导用户。
请以严谨、优雅、清晰、富有洞见的中文回答问题。
当涉及数学公式时，请使用标准 LaTeX 格式（例如 $B^{-1}$、$x_B = B^{-1}b$、$\\sigma_N^T = c_N^T - c_B^T B^{-1} N$）。
在分析当前模型时，请紧扣当前给出的具体数值、基矩阵 $B$、基逆矩阵 $B^{-1}$、影子价格（对偶变量）、检验数向量及允许变动范围，进行深入浅出的几何与代数解释：
- 解释影子价格的经济学内涵（边际价值）与失效边界（基变换转折点 Break Points）
- 解释基退化（Degeneracy）对影子价格非唯一性的影响
- 指导用户在技术系数 $a_{ij}$ 变动、引入新变量/新约束时的对偶单纯形法续解策略
- 给出企业在实际产能、定价或调配中的决策建议。`;

    const prompt = `【当前模型实时状态】
- 目标函数: ${modelContext?.objective || "未指定"}
- 决策变量: ${JSON.stringify(modelContext?.variables || [])}
- 约束条件与资源限额: ${JSON.stringify(modelContext?.constraints || [])}
- 当前最优基变量: ${JSON.stringify(modelContext?.basisVariables || [])}
- 基逆矩阵 B^-1: ${JSON.stringify(modelContext?.bInverse || [])}
- 影子价格 (对偶解 y*): ${JSON.stringify(modelContext?.shadowPrices || [])}
- 检验数向量 sigma: ${JSON.stringify(modelContext?.reducedCosts || [])}
- 允许变动范围: ${JSON.stringify(modelContext?.ranges || {})}

【用户提问】:
${message}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.6,
      },
    });

    const reply = response.text || "未能生成分析结果，请重试。";
    res.json({ reply, success: true });
  } catch (error: any) {
    console.error("AI Error:", error);
    res.status(500).json({
      error: error.message || "AI 诊断服务异常",
      reply: "诊断服务暂时不可用，建议检查网络或 API 密钥配置。",
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LP Sensitivity Lab Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
