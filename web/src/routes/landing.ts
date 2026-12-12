export const languages = {
    ko: '한국어', en: 'English', zh: '简体中文', ja: '日本語', es: 'Español'
};
export type Language = keyof typeof languages;

type Copy = {
    language: string;
    title: string;
    headline: [string, string];
    intro: string;
    download: string;
    platform: string;
    guide: string;
    direct: string;
    preview: string;
    tagline: string;
    steps: [string, string][];
    help: string;
    problems: string;
    safety: string;
    support: string;
};

export const copy: Record<Language, Copy> = {
    ko: {
        language: '언어 선택', title: 'Boda | Android APK 다운로드',
        headline: ['보고 싶을 때,', '바로 보다.'],
        intro: '인기 순위에서 오늘 볼 작품을 고르고 원하는 회차를 재생하세요. 북마크와 시청기록은 내 기기에 남아 다음에 쉽게 찾을 수 있어요.',
        download: 'Android APK 다운로드', platform: 'Android 8.0 이상', guide: '설치 방법',
        direct: 'Boda는 Google Play에 등록되어 있지 않아요. 이 페이지에서 APK 설치 파일을 직접 받아 설치하세요.',
        preview: '주황색 TV가 우주에 떠 있는 Boda 시작 화면', tagline: '모두, 보다.',
        steps: [
            ['휴대전화에서 다운로드', 'Android 기기의 브라우저로 이 페이지를 열고 위의 다운로드 버튼을 누르세요. APK는 Android 앱 설치 파일입니다.'],
            ['받은 APK 열기', '다운로드 완료 알림을 누르거나 파일 앱의 다운로드 폴더에서 Boda로 시작하고 .apk로 끝나는 파일을 여세요.'],
            ['설치 권한 확인', '권한을 요청하면 설정을 열고 방금 파일을 연 브라우저나 파일 앱에만 ‘이 출처 허용’을 켜세요. 뒤로 가기를 눌러 설치 화면으로 돌아오세요.'],
            ['설치하고 열기', '앱 이름이 Boda인지 확인하고 ‘설치’를 누른 뒤 ‘열기’를 선택하세요. 홈 오른쪽 위 설정에서 앱 언어를 바꿀 수 있어요.']
        ],
        help: '설치가 안 되나요?',
        problems: '메뉴 이름은 기기마다 달라요. 설정에서 ‘출처를 알 수 없는 앱 설치’를 검색해 파일을 연 앱의 권한을 확인하세요. 보안 경고가 표시되거나 관리자가 설치를 차단한 경우 설치를 멈추세요.',
        safety: '이 페이지에서 받은 파일만 사용하세요. 설치가 끝나면 해당 앱의 설치 권한을 다시 꺼도 됩니다.',
        support: 'Android 설치 도움말'
    },
    en: {
        language: 'Choose language', title: 'Boda | Download the Android APK',
        headline: ['Pick a show.', 'Press play.'],
        intro: 'Browse the rankings and jump to the episode you want. Your bookmarks and watch history stay on this device, ready for next time.',
        download: 'Download Android APK', platform: 'Android 8.0 or later', guide: 'How to install',
        direct: 'Boda isn’t on Google Play. Download the APK directly from this page to install the app.',
        preview: 'Boda launch screen with an orange TV floating in space', tagline: 'Watch together.',
        steps: [
            ['Download on your phone', 'Open this page in a browser on your Android device and tap the download button above. An APK is an Android app installer.'],
            ['Open the APK', 'Tap the download notification or open Downloads in your file manager. Choose the file that starts with Boda and ends in .apk.'],
            ['Check the permission', 'If prompted, open Settings and turn on “Allow from this source” only for the browser or file manager that opened the APK. Go back to the installer.'],
            ['Install and open', 'Check that the app is called Boda. Tap Install, then Open. To change the app language, tap Settings at the top right of Home.']
        ],
        help: 'Having trouble installing?',
        problems: 'Menus vary by device. Search Settings for “Install unknown apps” and check the app that opened the file. Stop if you see a security alert or your administrator blocks installation.',
        safety: 'Only use the file from this page. You can turn off the installation permission again when you’re done.',
        support: 'Android installation help'
    },
    zh: {
        language: '选择语言', title: 'Boda | 下载 Android APK',
        headline: ['想看的好剧，', '一点就播。'],
        intro: '从热门排行中挑选影片，直接播放想看的剧集。收藏和观看历史保存在本机，方便下次继续观看。',
        download: '下载 Android APK', platform: 'Android 8.0 及以上版本', guide: '安装方法',
        direct: 'Boda 未在 Google Play 上架。请从本页直接下载 APK 安装文件。',
        preview: 'Boda 启动画面，橙色电视漂浮在太空中', tagline: '一起看吧。',
        steps: [
            ['用手机下载', '在 Android 设备的浏览器中打开本页，点按上方的下载按钮。APK 是 Android 应用安装文件。'],
            ['打开 APK', '点按下载完成通知，或在文件管理器的“下载”文件夹中，打开以 Boda 开头、以 .apk 结尾的文件。'],
            ['确认安装权限', '如果出现权限提示，请进入设置，仅为打开 APK 的浏览器或文件管理器开启“允许来自此来源的应用”，然后返回安装界面。'],
            ['安装并打开', '确认应用名称为 Boda，点按“安装”，完成后点按“打开”。在首页右上角的设置中可以切换应用语言。']
        ],
        help: '无法安装？',
        problems: '不同设备的菜单名称可能不同。请在设置中搜索“安装未知应用”，查看打开文件的应用权限。如出现安全警告或管理员禁止安装，请停止操作。',
        safety: '请仅使用从本页下载的文件。安装完成后，可以关闭刚才授予的安装权限。',
        support: 'Android 安装帮助'
    },
    ja: {
        language: '言語を選択', title: 'Boda | Android APK ダウンロード',
        headline: ['観たいときに、', 'すぐ再生。'],
        intro: '人気ランキングから作品を選び、好きなエピソードを再生。ブックマークと視聴履歴は端末に残るので、次もすぐに見つかります。',
        download: 'Android APK をダウンロード', platform: 'Android 8.0 以上', guide: 'インストール方法',
        direct: 'Boda は Google Play では配信していません。このページから APK を直接ダウンロードしてインストールしてください。',
        preview: 'オレンジ色のテレビが宇宙に浮かぶ Boda の起動画面', tagline: 'みんなで観よう。',
        steps: [
            ['スマートフォンで入手', 'Android 端末のブラウザでこのページを開き、上のボタンをタップします。APK は Android アプリのインストール用ファイルです。'],
            ['APK を開く', 'ダウンロード完了の通知をタップするか、ファイル管理アプリの「ダウンロード」で、Boda で始まり .apk で終わるファイルを開きます。'],
            ['インストール権限を確認', '許可を求められたら設定を開き、APK を開いたブラウザまたはファイル管理アプリだけ「この提供元のアプリを許可」をオンにして、インストール画面に戻ります。'],
            ['インストールして起動', 'アプリ名が Boda であることを確認し、「インストール」、「開く」の順にタップします。言語はホーム右上の設定から変更できます。']
        ],
        help: 'インストールできないときは？',
        problems: 'メニュー名は機種によって異なります。設定で「不明なアプリのインストール」を検索し、ファイルを開いたアプリの権限を確認します。セキュリティ警告や管理者による制限がある場合は中止してください。',
        safety: 'このページから入手したファイルのみを使ってください。インストール後は、許可をオフに戻せます。',
        support: 'Android のヘルプ'
    },
    es: {
        language: 'Elegir idioma', title: 'Boda | Descargar el APK para Android',
        headline: ['Elige tu serie.', 'Dale al play.'],
        intro: 'Explora los títulos más populares y reproduce el episodio que quieras. Tus favoritos y el historial se guardan en este dispositivo para que puedas retomarlos.',
        download: 'Descargar APK para Android', platform: 'Android 8.0 o posterior', guide: 'Cómo instalar',
        direct: 'Boda no está en Google Play. Descarga el archivo APK directamente desde esta página para instalar la app.',
        preview: 'Pantalla de inicio de Boda con un televisor naranja en el espacio', tagline: 'Veámoslo juntos.',
        steps: [
            ['Descarga en el móvil', 'Abre esta página en el navegador de tu dispositivo Android y pulsa el botón de descarga. Un APK es un archivo de instalación de Android.'],
            ['Abre el APK', 'Toca la notificación de descarga o abre la carpeta Descargas del gestor de archivos. Elige el archivo que empieza por Boda y termina en .apk.'],
            ['Revisa el permiso', 'Si se te solicita, abre Ajustes y activa “Permitir desde esta fuente” solo para el navegador o gestor que abrió el APK. Vuelve a la pantalla de instalación.'],
            ['Instala y abre Boda', 'Comprueba que la app se llama Boda. Pulsa Instalar y luego Abrir. Puedes cambiar el idioma en Ajustes, arriba a la derecha de Inicio.']
        ],
        help: '¿Problemas al instalar?',
        problems: 'Los nombres de los menús varían. Busca “Instalar aplicaciones desconocidas” en Ajustes y revisa el permiso de la app que abrió el archivo. Detente si hay una alerta de seguridad o un bloqueo del administrador.',
        safety: 'Usa solo el archivo de esta página. Puedes desactivar el permiso de instalación al terminar.',
        support: 'Ayuda de Android'
    }
};
