# Match — 같이 덕질할 사람

오타쿠 취향·목적 기반 만남 매칭 웹 MVP.  
소개팅 앱이 아니라 **덕질 동행**을 찾는 서비스입니다.

## 현재 연결된 프로젝트

- Supabase 프로젝트: `otacu-match` (`kbxeqtusxatecthdspqe`, ap-northeast-2)
- API URL: `https://kbxeqtusxatecthdspqe.supabase.co`
- 스키마/RLS/태그 45개/더미 프로필 10명 적용 완료
- 로컬 앱: http://localhost:3000 (`pnpm dev`)

## 로그인 방식

**카카오 / Google OAuth만** 사용합니다. (이메일·비밀번호·매직링크 UI 없음)

생년월일·닉네임·취향은 소셜 로그인 후 **온보딩**에서 입력합니다.

---

## OAuth 세팅 (필수)

### 공통 — Supabase Redirect URL

1. 열기: https://supabase.com/dashboard/project/kbxeqtusxatecthdspqe/auth/url-configuration
2. 설정:
   - **Site URL** → `http://localhost:3000`
   - **Redirect URLs** → `http://localhost:3000/auth/callback` 추가 후 저장

**카카오·구글 콘솔에 넣을 Supabase 콜백 (복사):**  
`https://kbxeqtusxatecthdspqe.supabase.co/auth/v1/callback`

---

### Google

1. https://console.cloud.google.com/apis/credentials/consent  
   - OAuth 동의 화면 구성 (외부)  
   - 테스트 중이면 테스트 사용자에 본인 Gmail 추가
2. https://console.cloud.google.com/apis/credentials  
   - **사용자 인증 정보 만들기 → OAuth 클라이언트 ID → 웹 애플리케이션**  
   - **승인된 리디렉션 URI**에 추가:  
     `https://kbxeqtusxatecthdspqe.supabase.co/auth/v1/callback`
3. https://supabase.com/dashboard/project/kbxeqtusxatecthdspqe/auth/providers  
   - **Google** Enable ON → Client ID / Secret 붙여넣기 → 저장

공식 가이드: https://supabase.com/docs/guides/auth/social-login/auth-google

---

### Kakao

1. https://developers.kakao.com/console/app  
   - 애플리케이션 추가
2. 앱 키에서 **REST API 키** 복사 (= Client ID)
3. **제품 설정 → 카카오 로그인**
   - 활성화 ON  
   - Redirect URI: `https://kbxeqtusxatecthdspqe.supabase.co/auth/v1/callback`
4. **카카오 로그인 → 보안**  
   - Client Secret 코드 발급·활성화
5. **카카오 로그인 → 동의항목**  
   - 닉네임, 프로필 사진  
   - 이메일은 Biz 앱이 아니면 없을 수 있음 → 없어도 됨
6. https://supabase.com/dashboard/project/kbxeqtusxatecthdspqe/auth/providers  
   - **Kakao** Enable ON → 키 붙여넣기  
   - 이메일 미수집이면 **Allow users without an email** 체크

공식 가이드: https://supabase.com/docs/guides/auth/social-login/auth-kakao

---

## 필수 환경 변수

`.env.local` (이미 원격 프로젝트 URL/anon 키로 채워 둔 상태일 수 있음):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://kbxeqtusxatecthdspqe.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 로컬 실행

```bash
pnpm install
pnpm dev
```

http://localhost:3000

빌드 확인:

```bash
pnpm build
```

## 시드 더미 (추천 카드용 데이터)

앱 로그인용이 아니라 DB에 깔린 더미 프로필입니다.

| 이메일 | 닉네임 |
|--------|--------|
| dummy01@match.local | 레비덕후 |
| dummy02@match.local | 고죠팬 |
| … | … (dummy10까지) |
