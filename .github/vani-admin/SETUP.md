# VANI 프로젝트 관리자 설치
이 폴더의 코드는 설치용입니다. 공개 웹사이트에서 관리자 폼을 실행하지 않습니다.
공개용 상세페이지는 GitHub Pages에, 초안과 업로드 이미지는 본인 Google Drive에 저장됩니다.
공개 게시 버튼만 선택한 프로젝트의 내용과 이미지를 GitHub에 복사합니다.
기존 초안의 사진을 비공개로 유지하려면 게시하지 마세요. 한번 공개한 이미지는 Git 기록에 남을 수 있습니다.

## 최초 한 번
1. [Google Apps Script](https://script.google.com/)에서 본인 계정으로 새 프로젝트를 엽니다. Code.gs 내용과 HTML 파일 Admin의 내용을 이 폴더에서 복사합니다. 프로젝트 설정에서 매니페스트 표시를 켜고 appsscript.json도 반영합니다.
2. 프로젝트 설정 → 스크립트 속성에 아래 값을 추가합니다. 비밀번호 원문이나 GitHub 토큰을 저장소, Google Drive DB, 브라우저 콘솔, 채팅에 올리지 마세요.
   - VANI_OWNER_EMAIL: 이 관리자를 사용할 본인 Google 주소
   - VANI_PASSWORD_SALT: 무작위 값 (16자 이상)
   - VANI_PASSWORD_HASH: SHA-256('위 salt:관리자 비밀번호')의 소문자 64자리 16진수 해시
   - VANI_GITHUB_TOKEN: 이 저장소 하나만 허용한 GitHub fine-grained token (Contents 및 Pull requests: Read and write, 만료일 설정). 초안 기능에 필요 없으며 공개 게시 전에만 추가하면 됩니다.
   - VANI_GITHUB_BRANCH (선택): Pages가 읽는 브랜치. 비워두면 main.
3. 비밀번호 해시와 salt는 아래 명령으로 로컬에서 만들 수 있습니다. 비밀번호는 다른 서비스에서 재사용하지 말고 암호 관리자로 만든 16자 이상의 값을 사용하세요. 출력되는 두 줄만 스크립트 속성에 옮깁니다.
   
   ```python
   import getpass, hashlib, secrets
   salt = secrets.token_hex(16)
   password = getpass.getpass("새 관리자 비밀번호: ")
   assert len(password) >= 16
   print("VANI_PASSWORD_SALT =", salt)
   print("VANI_PASSWORD_HASH =", hashlib.sha256((salt + ":" + password).encode()).hexdigest())
   ```
4. 배포 → 새 배포 → 웹 앱 유형을 선택하세요. **실행 사용자: 나 / 액세스 권한: 나만**으로 설정하세요. 다른 액세스 권한을 열지 않습니다. 배포 URL은 본인만 북마크하세요. 가급적 소유자 외에는 스크립트 편집 권한을 부여하지 마세요.
5. URL을 열어 Google 계정과 관리자 비밀번호를 확인합니다. 개인 Drive에 비공개 VANI Portfolio private 폴더와 JSON 파일이 자동 생성됩니다. 자동 생성된 폴더나 상위 폴더 또는 파일을 다른 사람과 공유하지 마세요.
6. 테스트: 제목·주소 ID만 넣고 ‘Drive에 초안 저장’을 눌러 다시 불러옵니다. 초안이 공개 Work 목록에 나오지 않는지 확인합니다. 공개해도 되는 대표 이미지와 소개까지 넣은 뒤 ‘공개 게시’로 게시합니다. GitHub Pages 빌드가 끝나면 Work 목록 → 카드에서 상세를 확인합니다.

게시 버튼은 저장소의 공개 JSON과 최적화한 이미지만 한 커밋으로 갱신합니다. 보호 브랜치에는 게시용 PR을 만들고, 저장소 규칙이 허용할 때만 병합합니다. 검토가 필요하면 관리자 화면의 GitHub 링크에서 확인하세요. 서버 비밀번호 및 연결 설정이 없다면 비공개 관리자 URL은 생기지 않습니다.

참고: [Apps Script 웹 앱](https://developers.google.com/apps-script/guides/web), [GitHub Pages 게시 소스](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
