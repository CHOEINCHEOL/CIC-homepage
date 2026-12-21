# CIC-homepage

파크골프장 이용 안내 웹페이지와 관련 앱을 모아 둔 저장소입니다.

## 구성

| 경로 | 내용 |
|---|---|
| `index.html` | 영암 파크골프장 모바일 이용법(초안). 공지사항, 점수표, 전화 예약 안내, 운영시간, 이용 요금 등을 한 화면에 담은 단일 HTML 페이지 |
| `parkgolf-welcome.svg` | `index.html`에서 쓰는 안내 이미지 |
| `parkgolf-app/` | `index.html`의 내용과 디자인을 옮긴 모바일 앱(Expo·React Native, Supabase 연동). 안드로이드·아이폰·웹 공용 |
| `ongreen-park/` | 온그린 파크골프장 체험판(가상 구장). Node.js 서버와 Vercel 배포 구성, Expo 모바일 앱 포함 |

## 바로 보기

`index.html`은 별도 설치 없이 브라우저로 열면 됩니다. 글씨를 크게 쓰고(본문 20px) 다크 모드를 지원하는 등 어르신 이용자를 기준으로 만들었습니다.

## 하위 프로젝트 실행

각 폴더의 README에 실행 방법이 자세히 있습니다.

- **parkgolf-app**: [`parkgolf-app/README.md`](parkgolf-app/README.md)
  ```bash
  cd parkgolf-app
  npm install
  npx expo start
  ```
- **ongreen-park**: [`ongreen-park/README.md`](ongreen-park/README.md)
  ```bash
  cd ongreen-park
  node server.cjs
  ```
  Node.js 22 이상이 필요하며, 실행 후 http://127.0.0.1:8093 으로 접속합니다.

## 유의사항

- `ongreen-park`의 솔빛·온그린 파크골프장은 가상 구장입니다. 영암파크골프장의 공식 예약 및 요금 정책과 관계가 없습니다.
- 체험판에는 실제 주민 정보나 결제 정보를 입력하지 마세요.
- 비밀번호·토큰 등 민감 정보는 저장소에 올리지 말고 환경 변수로 설정하세요(`parkgolf-app/.env.example` 참고).
