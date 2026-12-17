# 파크골프장 모바일 앱 (기본 틀)

Expo(React Native) SDK 58 · Expo Router 기반. 안드로이드·아이폰·웹 공용.

## 화면 구성

| 구분 | 경로 | 내용 |
|---|---|---|
| 홈 | `src/app/(tabs)/index.tsx` | 오늘 운영 여부·운영시간, 다가오는 내 예약, 공지, 이용요금, 문의처, 관리자 진입 |
| 예약 | `src/app/(tabs)/reserve.tsx` | 날짜(7일) → 코스 → 출발시간(남은 자리) → 인원 → 예약 |
| 코스 | `src/app/(tabs)/courses.tsx` | 코스별 사진·설명·홀별 파/거리 |
| 내 예약 | `src/app/(tabs)/my.tsx` | 예약 목록, 취소(2단계 확인) |
| 관리자 | `src/app/admin.tsx` | PIN 잠금 → 기본정보·요금·공지(사진)·코스(사진, 홀별 파/거리)·PIN 변경 |

## 실행

```bash
npm install
npx expo start
```

휴대폰에 Expo Go 앱을 설치하고 화면의 QR 코드를 찍으면 바로 실행됨. 웹은 `w` 키.

관리자 메뉴: 홈 맨 아래 '관리자' → 개발용 초기 PIN `0000`.

## 현재 한계 (운영 전 반드시 보완)

- 모든 데이터(예약·공지·코스·사진)는 앱 메모리에만 있음. 앱을 끄면 처음 값으로 돌아감.
- 관리자가 고친 내용은 **그 기기에서만** 보임. 다른 이용자에게 보이려면 서버(Supabase) 연결이 필요함.
- 관리자 PIN은 기기 안에서만 확인하는 개발용 잠금임. 실제 운영은 서버 로그인 + 관리자 권한(RLS)으로 바꿔야 함.
- 시설명·요금·운영시간·코스 수치는 모두 예시 값임.
- 다른 이용자 예약 인원은 가짜 값(`bookedByOthers`)으로 채움.

## 다음 단계 (Supabase 연결 시 바꿀 곳)

- `src/store/park-content.tsx` – `publish`를 DB 저장으로, PIN을 Supabase Auth로
- `src/store/reservations.tsx` – `reserve`/`cancel`을 DB 호출로 (중복·정원 초과는 DB 제약으로 막기)
- `src/lib/pick-photo.ts` – 사진을 Supabase Storage에 올리고 공개 URL 저장
