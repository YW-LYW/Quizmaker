# 퀴즈메이커 (AI Quiz Maker)

학습 내용을 입력하면 AI가 객관식, 주관식, OX 문제를 생성하는 간단한 웹앱입니다.

## 주요 기능
- 학습 내용 입력
- 혼합형 / 객관식 / 주관식 / OX 유형 선택
- 5 / 10 / 15문제 선택
- 정답과 해설 확인
- 모바일 화면 지원

## 실행 방법

### 1. Node.js 설치
Node.js 18 이상을 설치합니다.

### 2. 프로젝트 폴더에서 패키지 설치
```bash
npm install
```

### 3. API 키 설정
`.env.example` 파일을 복사해 `.env`로 이름을 바꾼 뒤 API 키를 입력합니다.

```env
OPENAI_API_KEY=여기에_API_키
OPENAI_MODEL=gpt-4o-mini
PORT=3000
```

API 키는 브라우저 코드에 넣지 마세요. `.env` 파일은 GitHub에 올리지 않도록 `.gitignore`에 등록되어 있습니다.

### 4. 서버 실행
```bash
npm start
```

브라우저에서 http://localhost:3000 으로 접속합니다.

## GitHub에 올리는 방법
1. GitHub에서 새 저장소(repository)를 만듭니다.
2. 이 프로젝트 파일을 저장소에 업로드합니다.
3. `.env` 파일이나 API 키는 절대 업로드하지 않습니다.

## 배포
이 프로젝트는 Node.js 서버가 필요합니다. Render, Railway 등 Node.js 서버 배포 서비스를 이용할 수 있습니다. 정적 사이트 전용 GitHub Pages만으로는 API 키를 안전하게 보관하고 서버 API를 실행할 수 없으므로 이 프로젝트를 그대로 운영할 수 없습니다.

배포 서비스의 환경 변수 설정 화면에 `OPENAI_API_KEY`와 `OPENAI_MODEL`을 등록하세요.

## 참고
- AI가 생성한 문제나 정답이 항상 완벽한 것은 아니므로 원문과 대조해 확인하세요.
- API 사용량에 따라 별도 비용이 발생할 수 있습니다.
