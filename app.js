
const studyText = document.getElementById("studyText");
const charCount = document.getElementById("charCount");
const generateButton = document.getElementById("generateButton");
const statusBox = document.getElementById("status");
const resultsSection = document.getElementById("resultsSection");
const questionList = document.getElementById("questionList");

const typeNames = {
  multiple: "객관식",
  short: "주관식",
  ox: "OX 퀴즈"
};

const stopWords = new Set([
  "그리고", "그러나", "하지만", "때문에", "통해서",
  "대한", "위해", "있는", "한다", "하는", "것이다",
  "이러한", "그것", "이는", "있다", "없다", "매우",
  "또한", "따라서", "경우", "가장", "모든", "우리"
]);

let currentQuestions = [];
let isSubmitted = false;

studyText.addEventListener("input", () => {
  charCount.textContent =
    `${studyText.value.length.toLocaleString()} / 12,000자`;
});

document.getElementById("clearText").addEventListener("click", () => {
  studyText.value = "";
  studyText.dispatchEvent(new Event("input"));
  studyText.focus();
});

document.getElementById("resetButton").addEventListener("click", () => {
  resultsSection.hidden = true;
  questionList.replaceChildren();
  currentQuestions = [];
  isSubmitted = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function makeElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

// 문장 추출
function extractSentences(text) {
  return text
    .replace(/\r/g, "")
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 12);
}

// 핵심 단어 추출
function extractKeywords(text) {
  return [...new Set(
    (text.match(/[가-힣A-Za-z0-9]{2,}/g) || [])
      .filter(word => !stopWords.has(word))
  )];
}

// 배열 섞기
function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

// 문제 생성
function createQuestions(text, selectedType, count) {
  const sentences = extractSentences(text);
  const keywords = extractKeywords(text);

  if (sentences.length === 0) {
    throw new Error("문장 형태의 학습 내용을 입력해 주세요.");
  }

  if (keywords.length < 2) {
    throw new Error("문제를 만들 핵심 단어가 부족합니다. 내용을 더 입력해 주세요.");
  }

  const types = selectedType === "mixed"
    ? ["multiple", "short", "ox"]
    : [selectedType];

  const questions = [];

  for (let i = 0; i < count; i++) {
    const sentence = sentences[i % sentences.length];
    const words = extractKeywords(sentence);

    const answer = words
      .filter(word => keywords.includes(word))
      .sort((a, b) => b.length - a.length)[0];

    if (!answer) continue;

    const type = types[i % types.length];

    if (type === "multiple") {
      const distractors = shuffle(
        keywords.filter(word => word !== answer)
      ).slice(0, 3);

      if (distractors.length < 3) continue;

      questions.push({
        type,
        question: `다음 설명에서 핵심이 되는 단어는 무엇일까요?\n\n"${sentence.replace(answer, "□□□")}"`,
        options: shuffle([answer, ...distractors]),
        answer,
        explanation: `입력한 학습 내용에서 "${answer}"가 포함된 문장을 찾을 수 있습니다.`
      });
    }

    else if (type === "short") {
      questions.push({
        type,
        question: `다음 문장의 빈칸에 들어갈 알맞은 단어를 적어 보세요.\n\n"${sentence.replace(answer, "________")}"`,
        answer,
        explanation: `정답은 "${answer}"입니다.`
      });
    }

    else if (type === "ox") {
      const replacement = shuffle(
        keywords.filter(word => word !== answer)
      )[0];

      const isTrue = i % 2 === 0 || !replacement;
      const statement = isTrue
        ? sentence
        : sentence.replace(answer, replacement);

      questions.push({
        type,
        question: `다음 설명은 입력한 학습 내용과 일치할까요?\n\n"${statement}"`,
        answer: isTrue ? "O" : "X",
        explanation: isTrue
          ? "입력한 원문과 같은 내용입니다."
          : `원문에서는 "${answer}"라고 되어 있습니다.`
      });
    }
  }

  if (questions.length === 0) {
    throw new Error("문제를 만들기에 내용이 부족합니다. 더 긴 글을 입력해 주세요.");
  }

  return questions;
}

// 답안 선택지 만들기
function createRadioOptions(card, options, index) {
  const container = makeElement("div", "answer-options");

  options.forEach(option => {
    const label = makeElement("label", "answer-option");
    const input = document.createElement("input");

    input.type = "radio";
    input.name = `answer-${index}`;
    input.value = option;

    label.append(input, document.createTextNode(option));
    container.append(label);
  });

  card.append(container);
}

// 답안 정규화
function normalizeAnswer(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[.,!?。！？"'`]/g, "");
}

// 최종 채점
function gradeQuiz() {
  if (isSubmitted) return;

  let score = 0;
  let unanswered = 0;

  const results = currentQuestions.map((q, index) => {
    const card = questionList.querySelector(
      `[data-question-index="${index}"]`
    );

    let userAnswer = "";

    if (q.type === "short") {
      const input = card.querySelector(".short-answer-input");
      userAnswer = input.value.trim();
    } else {
      const selected = card.querySelector(
        `input[name="answer-${index}"]:checked`
      );

      userAnswer = selected ? selected.value : "";
    }

    if (!userAnswer) unanswered++;

    const correct = q.type === "short"
      ? normalizeAnswer(userAnswer) === normalizeAnswer(q.answer)
      : userAnswer === q.answer;

    if (correct) score++;

    return {
      userAnswer,
      correct
    };
  });

  isSubmitted = true;

  // 점수 표시
  const percentage = Math.round(
    (score / currentQuestions.length) * 100
  );

  const summary = makeElement("section", "quiz-summary");

  summary.append(
    makeElement("h2", "", "채점 결과"),
    makeElement(
      "p",
      "quiz-score",
      `${score} / ${currentQuestions.length}점`
    ),
    makeElement(
      "p",
      "",
      `정답률: ${percentage}%`
    ),
    makeElement(
      "p",
      "",
      `맞힌 문제 ${score}개 · 틀린 문제 ${currentQuestions.length - score}개`
    )
  );

  if (unanswered > 0) {
    summary.append(
      makeElement(
        "p",
        "",
        `미응답 문제: ${unanswered}개`
      )
    );
  }

  questionList.prepend(summary);

  // 문제별 정답 및 해설 공개
  currentQuestions.forEach((q, index) => {
    const card = questionList.querySelector(
      `[data-question-index="${index}"]`
    );

    const result = results[index];

    const resultText = makeElement(
      "p",
      result.correct ? "answer correct" : "answer incorrect",
      result.correct ? "정답입니다!" : "오답입니다."
    );

    const userText = makeElement(
      "p",
      "user-answer",
      `내 답: ${result.userAnswer || "미응답"}`
    );

    const answerText = makeElement(
      "p",
      "correct-answer",
      `정답: ${q.answer}`
    );

    const details = document.createElement("details");
    const summaryText = makeElement(
      "summary",
      "",
      "풀이 및 해설 보기"
    );

    const explanation = makeElement(
      "p",
      "explanation",
      q.explanation
    );

    details.append(summaryText, explanation);

    card.append(resultText, userText, answerText, details);

    card.querySelectorAll("input").forEach(input => {
      input.disabled = true;
    });
  });

  const submitButton = questionList.querySelector(".submit-quiz");
  submitButton.disabled = true;
  submitButton.textContent = "채점 완료";

  statusBox.textContent = "모든 문제의 채점이 완료되었습니다!";
  statusBox.className = "status success";

  summary.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// 문제 화면 표시
function renderQuestions(questions) {
  questionList.replaceChildren();

  currentQuestions = questions;
  isSubmitted = false;

  questions.forEach((q, index) => {
    const card = makeElement("article", "question-card");
    card.dataset.questionIndex = index;

    const meta = makeElement("div", "question-meta");

    meta.append(
      makeElement("span", "tag", typeNames[q.type]),
      makeElement("span", "difficulty", "자동 생성")
    );

    const title = makeElement(
      "h3",
      "question-title",
      `${index + 1}. ${q.question}`
    );

    card.append(meta, title);

    if (q.type === "multiple") {
      createRadioOptions(card, q.options, index);
    }

    else if (q.type === "short") {
      const input = document.createElement("input");

      input.type = "text";
      input.className = "short-answer-input";
      input.placeholder = "정답을 입력하세요";
      input.name = `answer-${index}`;
      input.autocomplete = "off";

      card.append(input);
    }

    else if (q.type === "ox") {
      createRadioOptions(card, ["O", "X"], index);
    }

    questionList.append(card);
  });

  const submitButton = makeElement(
    "button",
    "submit-quiz",
    "최종 제출 및 채점하기"
  );

  submitButton.type = "button";
  submitButton.addEventListener("click", gradeQuiz);

  questionList.append(submitButton);

  resultsSection.hidden = false;

  resultsSection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// 생성 버튼
generateButton.addEventListener("click", () => {
  const text = studyText.value.trim();

  if (text.length < 30) {
    statusBox.textContent = "학습 내용을 30자 이상 입력해 주세요.";
    studyText.focus();
    return;
  }

  generateButton.disabled = true;
  generateButton.textContent = "문제를 만들고 있어요...";
  statusBox.textContent = "학습 내용에서 문제를 만들고 있습니다.";
  resultsSection.hidden = true;

  try {
    const type = document.getElementById("questionType").value;
    const count = Number(
      document.getElementById("questionCount").value
    );

    const questions = createQuestions(text, type, count);

    renderQuestions(questions);

    statusBox.textContent =
      `${questions.length}개의 문제가 만들어졌습니다!`;
    statusBox.className = "status success";

  } catch (error) {
    statusBox.textContent = error.message;
    statusBox.className = "status";

  } finally {
    generateButton.disabled = false;
    generateButton.textContent = "문제 만들기";
  }
});
