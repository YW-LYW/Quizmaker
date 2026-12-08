require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/generate", async (req, res) => {
  try {
    const { text, type = "mixed", count = 5 } = req.body || {};

    if (typeof text !== "string" || text.trim().length < 30) {
      return res.status(400).json({ error: "학습 내용을 30자 이상 입력해 주세요." });
    }
    if (text.length > 12000) {
      return res.status(400).json({ error: "입력 내용은 12,000자 이하로 작성해 주세요." });
    }

    const allowedTypes = ["mixed", "multiple", "short", "ox"];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ error: "지원하지 않는 문제 유형입니다." });
    }

    const safeCount = Math.min(15, Math.max(1, Number(count) || 5));
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: ".env 파일에 OPENAI_API_KEY를 설정해 주세요."
      });
    }

    const typeGuide = {
      mixed: "객관식, 주관식, OX 문제를 골고루 섞어",
      multiple: "객관식으로만",
      short: "주관식으로만",
      ox: "OX 문제로만"
    };

    const prompt = `
너는 학습 내용을 바탕으로 정확한 퀴즈를 만드는 교육용 출제 도우미야.
아래 학습 자료에 근거해서 ${typeGuide[type]} 총 ${safeCount}문제를 만들어.
자료에 없는 사실을 정답처럼 만들어내지 마.
난이도는 쉬움, 보통, 어려움 중에서 문제에 맞게 정해.
객관식은 보기 4개를 만들고 정답은 보기 중 하나의 번호(1~4)로 표시해.
주관식은 짧고 명확한 모범 답안을 제시해.
OX는 정답을 "O" 또는 "X"로 표시해.
반드시 JSON 객체만 반환해. 마크다운 코드 블록은 쓰지 마.

반환 형식:
{
  "questions": [
    {
      "type": "multiple | short | ox",
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answer": "정답",
      "explanation": "정답 해설",
      "difficulty": "쉬움 | 보통 | 어려움"
    }
  ]
}

주관식과 OX 문제에는 options를 빈 배열로 넣어.
객관식 answer는 보기의 번호를 문자열로 넣어. OX answer는 O 또는 X로 넣어.

학습 자료:
${text.trim()}
`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You create accurate educational quizzes and return valid JSON only." },
          { role: "user", content: prompt }
        ],
        temperature: 0.4
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(502).json({
        error: data.error?.message || "AI 문제 생성 중 오류가 발생했습니다."
      });
    }

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return res.status(502).json({ error: "AI 응답을 받지 못했습니다. 다시 시도해 주세요." });
    }

    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed.questions)) {
      return res.status(502).json({ error: "문제 데이터 형식이 올바르지 않습니다." });
    }

    const questions = parsed.questions.slice(0, safeCount).map((q) => ({
      type: ["multiple", "short", "ox"].includes(q.type) ? q.type : "short",
      question: String(q.question || ""),
      options: Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : [],
      answer: String(q.answer || ""),
      explanation: String(q.explanation || ""),
      difficulty: String(q.difficulty || "보통")
    }));

    res.json({ questions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
  }
});

app.listen(PORT, () => {
  console.log(`AI Quiz Maker is running at http://localhost:${PORT}`);
});
