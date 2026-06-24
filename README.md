# AI 퀴즈 플랫폼

교육담당자가 자료를 업로드하면 AI가 자동으로 객관식 문제를 생성하고, 수강생은 참여 코드로 접속해 퀴즈를 풀 수 있는 플랫폼입니다.

## 주요 기능

- **자료 업로드**: PDF, Word(docx), 텍스트(txt), 마크다운(md) 파일 지원
- **AI 문제 생성**: OpenAI GPT-4o 기반 객관식(사지선다) 자동 생성
- **문제 관리**: 생성된 문제 검토 · 수정 · 삭제
- **퀴즈 발행**: 참여 코드 발급 및 공유
- **수강생 참여**: 코드 + 이름만으로 입장 (별도 회원가입 불필요)
- **자동 채점**: 서버에서 채점 (정답 비노출)
- **결과 & 해설**: 문제별 해설 포함 결과 확인
- **리더보드**: 점수/소요시간 기준 순위 (15초마다 자동 갱신)

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Next.js 15 (App Router, TypeScript) |
| 스타일링 | Tailwind CSS |
| AI | OpenAI API (GPT-4o, JSON mode) |
| DB | Firebase Firestore |
| 파일 저장 | Firebase Storage |
| 텍스트 추출 | pdf-parse (PDF), mammoth (Word) |
| 배포 | Vercel |

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.example`을 복사해 `.env.local`을 만들고 값을 채워 넣으세요.

```bash
cp .env.example .env.local
```

**필요한 값:**

#### OpenAI
- `OPENAI_API_KEY`: [platform.openai.com](https://platform.openai.com)에서 발급

#### Firebase
1. [Firebase Console](https://console.firebase.google.com)에서 새 프로젝트 생성
2. **Firestore** 데이터베이스 생성 (테스트 모드로 시작 후 보안 규칙 적용)
3. **Storage** 활성화
4. 프로젝트 설정 → 앱 추가 → 웹 → `NEXT_PUBLIC_FIREBASE_*` 값 복사
5. 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성 → JSON 전체를 `FIREBASE_SERVICE_ACCOUNT`에 한 줄로 입력

#### Firebase 보안 규칙 배포

```bash
npm install -g firebase-tools
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules
```

### 3. 개발 서버 실행

```bash
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

### 4. 샘플 데이터 시드 (선택)

Firebase 연결 후, 샘플 퀴즈를 자동 생성합니다:

```bash
npm run seed
```

샘플 퀴즈 참여 코드: **SAMPLE**

## 사용 방법

### 교육담당자

1. `/admin` 접속
2. **새 퀴즈** 버튼으로 퀴즈 생성
3. 퀴즈 클릭 → 자료 업로드 (PDF/Word/텍스트)
4. 문제 개수 설정 후 **AI 생성하기** 클릭
5. 생성된 문제 검토·수정
6. **발행하기** 클릭 → 참여 코드 공유

### 수강생

1. `/` (홈) 접속
2. 참여 코드 + 이름 입력
3. 문제 풀기 → 제출
4. 결과 및 해설 확인
5. 리더보드에서 순위 확인

## 배포 (Vercel)

```bash
npm install -g vercel
vercel --prod
```

Vercel 대시보드에서 환경변수를 동일하게 설정하세요.

## 프로젝트 구조

```
app/
├── page.tsx                    # 수강생 홈 (코드 입장)
├── admin/
│   ├── page.tsx                # 퀴즈 목록
│   └── [quizId]/page.tsx       # 퀴즈 관리 (업로드/생성/발행)
├── quiz/[code]/
│   ├── page.tsx                # 문제 풀이
│   ├── result/page.tsx         # 결과 & 해설
│   └── leaderboard/page.tsx    # 리더보드
└── api/
    ├── quizzes/                # 퀴즈 CRUD
    ├── attempts/               # 답안 제출 & 채점
    └── quiz/[code]/            # 공개 API (정답 미포함)
lib/
├── firebase.ts                 # 클라이언트 SDK
├── firebase-admin.ts           # 서버 Admin SDK
├── types.ts                    # TypeScript 타입
└── utils.ts                    # 유틸리티 함수
```
