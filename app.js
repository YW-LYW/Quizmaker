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

studyText.addEventListener("input", () => {
  charCount.textContent = `${studyText.value.length.toLocaleString()} / 12,000자`;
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

function renderQuestions(questions) {
  questionList.replaceChildren();

  questions.forEach((q, index) => {
    const card = makeElement("article", "question-card");
    const meta = makeElement("div", "question-meta");
    meta.append(
      makeElement("span", "tag", typeNames[q.type] || "문제"),
      makeElement("span", "difficulty", q.difficulty || "보통")
    );

    const title = makeElement("h3", "question-title", `${index + 1}. ${q.question}`);
    card.append(meta, title);

    if (q.type === "multiple" && Array.isArray(q.options)) {
      const list = makeElement("ol", "options");
      q.options.forEach((option, optionIndex) => {
        list.append(makeElement("li", "option", `${optionIndex + 1}. ${option}`));
      });
      card.append(list);
    }

    const details = document.createElement("details");
    const summary = makeElement("summary", "", "정답과 해설 확인하기");
    const answer = makeElement("p", "answer", `정답: ${q.answer}`);
    const explanation = makeElement("p", "explanation", q.explanation || "해설이 제공되지 않았습니다.");
    details.append(summary, answer, explanation);
    card.append(details);
    questionList.append(card);
  });

  resultsSection.hidden = false;
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

generateButton.addEventListener("click", async () => {
  const text = studyText.value.trim();
  if (text.length < 30) {
    statusBox.textContent = "학습 내용을 30자 이상 입력해 주세요.";
    statusBox.className = "status";
    studyText.focus();
    return;
  }

  generateButton.disabled = true;
  generateButton.textContent = "문제를 만들고 있어요...";
  statusBox.textContent = "AI가 내용을 분석하고 문제를 출제하고 있습니다.";
  statusBox.className = "status";
  resultsSection.hidden = true;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        type: document.getElementById("questionType").value,
        count: Number(document.getElementById("questionCount").value)
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "문제 생성에 실패했습니다.");
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error("생성된 문제가 없습니다. 내용을 바꿔 다시 시도해 주세요.");
    }

    renderQuestions(data.questions);
    statusBox.textContent = `${data.questions.length}개의 문제가 만들어졌습니다!`;
    statusBox.className = "status success";
  } catch (error) {
    statusBox.textContent = error.message;
    statusBox.className = "status";
  } finally {
    generateButton.disabled = false;
    generateButton.innerHTML = "<span>✦</span> AI 문제 만들기";
  }
});
