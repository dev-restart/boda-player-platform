# Boda

Boda Android 앱의 홈 편성과 재생 전 배너를 관리하고 서명 APK를 배포하는 프로젝트입니다. 이 저장소에는 API와 다운로드 페이지를 함께 둡니다. Android 소스와 배포 키는 별도로 관리합니다.

| 디렉터리 | 역할 |
| --- | --- |
| [`api`](api) | SvelteKit Node 서버. 관리자 화면과 앱용 API, 이미지·APK 다운로드를 제공합니다. |
| [`web`](web) | 5개 언어로 앱과 설치 절차를 안내하는 정적 Svelte 페이지입니다. |

## 로컬 실행

Node.js 22.12 이상과 pnpm이 필요합니다. MongoDB 연결 문자열이 `MONGODB`로 설정된 파일을 프로젝트 외부에 준비합니다. 로컬 초기화 스크립트는 이 파일에서 연결 문자열만 읽어 환경 파일과 관리자 계정을 만듭니다. 이미 `api/.env`가 있으면 초기화를 건너뜁니다.

```sh
pnpm install
(cd api && node scripts/init-local.mjs /경로/mongodb.env)
pnpm --dir api dev
```

별도 터미널에서 소개 페이지를 실행합니다.

```sh
pnpm --dir web dev
```

- 편성·광고·배포 관리 화면은 [127.0.0.1:4174/admin](http://127.0.0.1:4174/admin)입니다. 로컬 초기 계정은 `boda-admin`이고 임시 비밀번호는 `api/.local/admin-credentials.txt`에 저장됩니다.
- 소개 페이지는 [127.0.0.1:4173](http://127.0.0.1:4173)입니다. 개발 서버의 다운로드 버튼은 게시된 APK를 제공하며, 게시된 APK가 없을 때는 개발 PC의 `android/app/build/outputs/apk/debug/Boda-debug.apk`가 있을 경우에만 이 파일을 제공합니다.
- MongoDB는 기본적으로 `boda` 데이터베이스를 사용합니다. 접속 정보는 `api/.env`에서 관리합니다. 운영에서는 `boda` 데이터베이스만 접근하는 계정을 사용하고 관리자 로그인 정보는 별도로 설정합니다.

```sh
pnpm -r check
pnpm -r build
```

## 편성 및 광고 게시

관리 화면에서 홈 상단 대표 영상, 인기 순위 10개, 추천 영상 20개와 추가 섹션을 편집합니다. 대표 영상에서 재생을 누르면 첫 회차가 열립니다. 개인 북마크와 이어보기는 기기에서 가져옵니다.

광고는 관리자만 설정합니다. **사용**을 선택하면 매 영상 시작 시 등록한 배너를 표시합니다. 배너를 지정하지 않거나 이미지를 불러오지 못하면 내장된 영문 Boda 배너를 사용합니다. **사용 안 함**을 선택하면 Boda 배너를 생략합니다. 기존 원본 광고 연동 설정은 호환을 위해 유지됩니다. **초안 저장**은 앱에 반영되지 않으며 **앱에 게시**를 눌러야 합니다.

**광고 추가**로 최대 12개까지 등록할 수 있습니다. 각 광고는 공통 이미지나 문구가 한 가지 이상 필요합니다. 이미지는 PNG, JPEG 또는 WebP로 4MB까지 지원합니다. 언어별 이미지와 문구를 추가하면 해당 사용자에게 우선 표시하며, 비어 있는 항목에는 공통 값을 사용합니다. 이동 주소는 HTTPS만 허용하고 비워 두면 클릭 동작이 없습니다.

**무작위**는 영상 시작 시 활성 광고 중 하나를 같은 확률로 고릅니다. 연속해서 같은 광고가 나올 수 있습니다. **맨 위**는 첫 활성 광고를 고정합니다. 활성 광고가 없을 때는 기본 배너로 돌아갑니다. 광고가 꺼져 있거나 비활성인 항목의 내용은 게시 설정에서 제외합니다.

Web과 Android 앱은 한국어, 영어, 중국어 간체, 일본어, 스페인어를 지원합니다. Web에서는 상단의 언어 선택을 사용합니다. Android에서는 홈 또는 보관함 오른쪽 위 **설정 → 앱 언어**에서 바꿀 수 있습니다. 편성에 직접 입력한 문구와 원본 작품명은 유지합니다. Web의 설치 안내는 [Android 설치 권한 문서](https://developer.android.com/distribute/marketing-tools/alternative-distribution)와 [Android 고객센터](https://support.google.com/android/answer/9457058?hl=ko)를 참고했습니다.

| 공개 경로 | 용도 |
| --- | --- |
| `GET /v1/app-config` | 게시된 구성. 앱은 15분 캐시 및 ETag를 사용합니다. |
| `GET /assets/{id}` | 공개 편성 이미지. 게시 전에는 로그인한 관리자만 미리 볼 수 있습니다. |
| `GET /apk/{id}.apk` | 게시된 서명 APK 파일 |
| `GET /download` | 현재 배포 APK 다운로드. 운영에서 게시된 APK가 없으면 404를 반환합니다. |

설정 API는 `schemaVersion: 1`을 반환합니다. `home.rankings`에는 순서가 있는 작품 배열이 들어갑니다. `playbackAd.mode`는 기본적으로 `always`이며 `off`이면 Boda 배너를 끕니다. 기본 배너는 `imagePath`, 활성 광고 목록은 `banners`, 노출 방식은 `selection`으로 전달합니다. Android 로컬 프로젝트의 `docs/central-api.md`에 상세 계약이 있습니다.

## 운영 배포와 Android 연결

[보다 다운로드 페이지](https://boda-player.vercel.app/)와 [공개 설정 API](https://boda-player.vercel.app/v1/app-config)는 Vercel 프로젝트 하나에서 서비스합니다. Vercel의 Root Directory는 `api`로 지정하고 상위 워크스페이스 파일을 포함합니다. 이렇게 하면 Vercel이 `api/src` 하위 모듈을 별도 함수로 해석하지 않습니다. `api/vercel.json`이 `node scripts/build-vercel.mjs`를 실행해 정적 Web과 `adapter-vercel`의 서버 출력을 합칩니다. 로컬 API는 기존대로 `adapter-node`를 사용합니다.

운영 환경에는 `MONGODB`, `BODA_MONGODB_DB`, `BODA_ADMIN_LOGIN`, `BODA_ADMIN_PASSWORD_HASH`, `ORIGIN`만 등록합니다. 로컬에는 동일한 값을 저장소 루트의 비공개 `.env`에 보관합니다. 개발용 `api/.env`와 분리하고, `.env`와 인증 파일은 Git에 추가하지 않습니다. 배포 서명 개인 키와 비밀번호는 Android 빌드 PC에서만 사용합니다.

공개 설정 주소를 지정하지 않고 빌드한 APK는 내장 Boda 배너를 사용합니다. 이 경우 서버에서 변경한 홈 편성, 광고 설정, 업데이트 정보를 받을 수 없습니다. 최초 연결 시에는 APK를 같은 키로 다시 서명하고 버전 코드를 높여 직접 설치해야 합니다.

1. `api/.env.example`을 기준으로 운영 환경을 구성합니다. `ORIGIN`에는 사용자가 접속하는 공개 HTTPS 출처를 넣습니다. Node 서버는 `pnpm --dir api build` 후 `pnpm --dir api start`로 실행합니다.
2. 같은 공개 도메인에서 소개 페이지와 다운로드 API를 제공하면 `/download`와 `/apk/…`를 API로 연결합니다. 소개 페이지를 별도 도메인에 올릴 경우 `VITE_BODA_DOWNLOAD_URL`에 API의 공개 HTTPS `/download` 주소를 넣고 `pnpm --dir web build`를 실행합니다.
3. Android 빌드에는 공개 `/v1/app-config` URL을 `BODA_CONFIG_URL`로 지정합니다. 이 주소는 APK와 앱의 네트워크 요청에서 확인할 수 있습니다. 내부 서버 주소, MongoDB 접속 정보, 관리자 로그인 정보는 서버에만 둡니다.
4. Boda 배포 키로 서명한 `app.boda.player` APK를 아래 명령으로 등록하고 관리 화면에서 선택해 게시합니다. 이후 버전은 같은 키로 서명하고 `versionCode`를 올립니다. 앱은 파일과 서명을 검증한 후 Android 설치 확인 화면을 엽니다.

```sh
pnpm --dir api release:import /경로/Boda-release.apk '변경 사항'
```
