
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

// 문제 화면 표시
function renderQuestions(questions) {
  questionList.replaceChildren();

  questions.forEach((q, index) => {
    const card = makeElement("article", "question-card");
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
      const list = makeElement("ol", "options");

      q.options.forEach((option, optionIndex) => {
        list.append(
          makeElement("li", "option", `${optionIndex + 1}. ${option}`)
        );
      });

      card.append(list);
    }

    const details = document.createElement("details");
    const summary = makeElement("summary", "", "정답과 해설 확인하기");
    const answer = makeElement("p", "answer", `정답: ${q.answer}`);
    const explanation = makeElement(
      "p",
      "explanation",
      q.explanation
    );

    details.append(summary, answer, explanation);
    card.append(details);
    questionList.append(card);
  });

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
