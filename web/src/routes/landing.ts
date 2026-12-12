export const languages = {
    ko: '한국어', en: 'English', zh: '简体中文', ja: '日本語', es: 'Español'
};
export type Language = keyof typeof languages;

export type Preview = {
    next: string;
    scenes: [string, string, string];
    categories: string[];
    trending: string;
    picks: string;
    navigation: [string, string, string];
};

export type Copy = {
    language: string;
    title: string;
    headline: [string, string, string];
    download: string;
    guide: string;
    preview: Preview;
    playback: string;
    privacy: string;
    statistics: string;
    history: string;
    service: string;
    close: string;
    direct: [string, string];
    steps: [string, string][];
    help: string;
    problems: [string, string];
    safety: string;
    support: string;
};

export const copy: Record<Language, Copy> = {
    ko: {
        language: '언어 선택', title: '보다 Boda | 언제 어디서든 본다',
        headline: ['언제', '어디서든', '본다.'],
        download: '안드로이드 다운로드', guide: '설치 방법',
        preview: {
            next: '보다 앱 미리보기에서 다음 영상 보기',
            scenes: ['푸른 바닷속으로', '도시의 밤', '하늘 산책'],
            categories: ['드라마', '영화', '예능', '애니메이션'],
            trending: '지금 인기 있는 콘텐츠', picks: 'Boda 추천',
            navigation: ['홈', '검색', '보관함']
        },
        playback: '회원가입, 본인 인증, 별도 권한 없이 시청할 수 있어요.',
        privacy: '개인정보 안내',
        statistics: '통계에는 기기 ID나 개인별 시청 기록을 저장하지 않아요.',
        history: '시청 기록과 북마크는 내 기기에만 저장돼요.',
        service: '보다는 외부 영상 링크만 제공해요. 영상 파일은 저장하지 않아요.',
        close: '닫기',
        direct: ['Android 8.0 이상에서 사용할 수 있어요.', 'APK 다운로드 전용입니다.'],
        steps: [
            ['APK 다운로드', '안드로이드 휴대폰에서 이 페이지를 열고 ‘안드로이드 다운로드’를 누르세요.'],
            ['설치 파일 열기', '다운로드 완료 알림을 누르세요. 알림이 없다면 파일 앱의 ‘다운로드’ 폴더에서 Boda로 시작하는 .apk 파일을 여세요.'],
            ['이 출처 허용', '설치 권한을 요청하면 ‘설정’을 여세요. APK를 연 브라우저나 파일 앱에서만 ‘이 출처 허용’을 켠 뒤 설치 화면으로 돌아오세요.'],
            ['설치하고 열기', '앱 이름이 Boda인지 확인하고 ‘설치’를 누르세요. 설치가 끝나면 ‘열기’를 누르세요.']
        ],
        help: '설치 설정을 찾을 수 없나요?',
        problems: ['설정에서 ‘출처를 알 수 없는 앱 설치’를 검색하고 APK를 연 앱을 선택하세요. 메뉴 이름은 기기마다 달라요.', '보안 경고가 뜨거나 관리자가 설치를 차단하면 설치를 멈추세요.'],
        safety: '이 페이지에서 받은 파일만 사용하고 설치 후에는 ‘이 출처 허용’을 다시 꺼 주세요.',
        support: 'Android 설치 도움말'
    },
    en: {
        language: 'Choose language', title: 'Boda | Watch anytime, anywhere',
        headline: ['Watch', 'anytime,', 'anywhere.'],
        download: 'Download for Android', guide: 'How to install',
        preview: {
            next: 'Show the next video in the Boda app preview',
            scenes: ['Into the Blue', 'City Lights', 'Sky High'],
            categories: ['Drama', 'Movies', 'Variety', 'Animation'],
            trending: 'Trending now', picks: 'Boda picks',
            navigation: ['Home', 'Search', 'Library']
        },
        playback: 'Watch without signing up, verifying your identity or granting extra permissions.',
        privacy: 'Privacy',
        statistics: 'We don’t store device IDs or individual viewing histories in our analytics.',
        history: 'Your watch history and bookmarks stay on your device.',
        service: 'Boda only links to videos on other sites. It doesn’t store video files.',
        close: 'Close',
        direct: ['Requires Android 8.0 or later.', 'Available only as an APK.'],
        steps: [
            ['Download the APK', 'Open this page on your Android phone and tap “Download for Android.”'],
            ['Open the installer', 'Tap the download notification. You can also find the .apk file in Downloads. Its name starts with Boda.'],
            ['Allow this source', 'If prompted, tap Settings. Turn on “Allow from this source” only for the app you used to open the APK. Then return to the installer.'],
            ['Install and open', 'Make sure the app name is Boda. Tap Install, then Open.']
        ],
        help: 'Can’t find the setting?',
        problems: ['In Settings, search for “Install unknown apps” and select the app you used to open the APK. Menu names vary by device.', 'Stop if you see a security warning or your administrator has blocked installation.'],
        safety: 'Use only the file you downloaded here. After installing Boda, turn off “Allow from this source.”',
        support: 'Android installation help'
    },
    zh: {
        language: '选择语言', title: 'Boda | 随时随地，想看就看',
        headline: ['随时', '随地，', '想看就看。'],
        download: '下载安卓版', guide: '安装方法',
        preview: {
            next: '在 Boda 应用预览中播放下一段视频',
            scenes: ['潜入深蓝', '城市之夜', '漫步云端'],
            categories: ['电视剧', '电影', '综艺', '动画'],
            trending: '热门排行', picks: 'Boda 精选',
            navigation: ['首页', '搜索', '媒体库']
        },
        playback: '无需注册、验证身份或授予额外权限即可观看。',
        privacy: '隐私说明',
        statistics: '统计数据中不保存设备 ID 或个人观看记录。',
        history: '观看记录和收藏仅保存在本机。',
        service: 'Boda 仅提供其他网站的视频链接，不存储视频文件。',
        close: '关闭',
        direct: ['适用于 Android 8.0 及以上版本。', '仅提供 APK 安装包。'],
        steps: [
            ['下载 APK', '在安卓手机上打开本页，点按“下载安卓版”。'],
            ['打开安装文件', '下载完成后，点按通知。也可以在文件管理器的“下载”文件夹中打开文件名以 Boda 开头的 .apk 文件。'],
            ['允许安装应用', '如果系统提示需要授权，请点按“设置”。仅为打开 APK 的浏览器或文件管理器开启“允许来自此来源的应用”，然后返回安装界面。'],
            ['安装并打开', '确认应用名称为 Boda 后，点按“安装”。安装完成后，点按“打开”。']
        ],
        help: '找不到安装设置？',
        problems: ['在“设置”中搜索“安装未知应用”，选择用来打开 APK 的应用。不同设备的菜单名称可能有所不同。', '如果出现安全警告，或管理员已禁止安装，请停止安装。'],
        safety: '请仅使用从本页下载的文件。安装完成后，请关闭刚才开启的安装权限。',
        support: 'Android 安装帮助'
    },
    ja: {
        language: '言語を選択', title: 'Boda | いつでも、どこでも、観られる。',
        headline: ['いつでも', 'どこでも', '観られる。'],
        download: 'Android版を入手', guide: 'インストール方法',
        preview: {
            next: 'Bodaのプレビューで次の動画を見る',
            scenes: ['青い海の中へ', '眠らない街', '空の散歩'],
            categories: ['ドラマ', '映画', 'バラエティ', 'アニメ'],
            trending: '人気ランキング', picks: 'Bodaのおすすめ',
            navigation: ['ホーム', '検索', 'ライブラリ']
        },
        playback: '視聴に会員登録や本人確認、追加の権限は必要ありません。',
        privacy: 'プライバシーについて',
        statistics: '統計データには端末IDや個人の視聴履歴を保存しません。',
        history: '視聴履歴とブックマークは端末内にのみ保存します。',
        service: 'Bodaは外部サイトの動画へのリンクのみを提供し、動画ファイルは保存しません。',
        close: '閉じる',
        direct: ['Android 8.0 以上に対応しています。', 'APKファイルでのみ配布しています。'],
        steps: [
            ['APKをダウンロード', 'Android端末でこのページを開き、「Android版を入手」をタップします。'],
            ['インストーラーを開く', 'ダウンロード完了の通知をタップします。通知がない場合は「ダウンロード」フォルダで、名前が Boda で始まる .apk ファイルを開きます。'],
            ['インストールを許可', '許可を求められたら「設定」をタップします。APKを開いたアプリでのみ「この提供元のアプリを許可」をオンにし、インストール画面に戻ります。'],
            ['インストールして起動', 'アプリ名が Boda であることを確認し、「インストール」をタップします。完了したら「開く」をタップします。']
        ],
        help: '設定が見つからないときは？',
        problems: ['設定で「不明なアプリのインストール」を検索し、APKを開いたアプリを選びます。項目名は機種によって異なります。', 'セキュリティ警告が表示された場合や、管理者がインストールを制限している場合は中止してください。'],
        safety: 'このページからダウンロードしたファイルのみをお使いください。インストール後は許可をオフに戻してください。',
        support: 'Android のヘルプ'
    },
    es: {
        language: 'Elegir idioma', title: 'Boda | Cuando quieras, donde quieras',
        headline: ['Cuando', 'quieras,', 'donde quieras.'],
        download: 'Descargar para Android', guide: 'Cómo instalar',
        preview: {
            next: 'Ver el siguiente vídeo en la vista previa de Boda',
            scenes: ['Azul profundo', 'Luces de la ciudad', 'Por las nubes'],
            categories: ['Series', 'Películas', 'Variedades', 'Animación'],
            trending: 'Tendencias', picks: 'Selección de Boda',
            navigation: ['Inicio', 'Buscar', 'Biblioteca']
        },
        playback: 'Para ver vídeos no necesitas registrarte, verificar tu identidad ni conceder permisos adicionales.',
        privacy: 'Privacidad',
        statistics: 'Las estadísticas no incluyen identificadores de dispositivos ni historiales de visualización individuales.',
        history: 'Tu historial y tus favoritos solo se guardan en tu dispositivo.',
        service: 'Boda solo ofrece enlaces a vídeos de otros sitios. No almacena los archivos de vídeo.',
        close: 'Cerrar',
        direct: ['Requiere Android 8.0 o posterior.', 'Disponible solo en formato APK.'],
        steps: [
            ['Descarga el APK', 'Abre esta página en tu móvil Android y pulsa «Descargar para Android».'],
            ['Abre el instalador', 'Pulsa la notificación cuando termine la descarga. También puedes abrir el archivo .apk que empieza por Boda en la carpeta Descargas.'],
            ['Autoriza esta fuente', 'Si el teléfono te pide permiso, pulsa Ajustes. Activa «Permitir desde esta fuente» solo para la aplicación con la que abriste el APK. Vuelve al instalador.'],
            ['Instala y abre Boda', 'Comprueba que la aplicación se llama Boda. Pulsa «Instalar» y, cuando termine la instalación, «Abrir».']
        ],
        help: '¿No encuentras el ajuste?',
        problems: ['Busca «Instalar aplicaciones desconocidas» en Ajustes y elige la aplicación con la que abriste el APK. Los nombres de los menús varían según el dispositivo.', 'Detén la instalación si aparece una alerta de seguridad o si el administrador la ha bloqueado.'],
        safety: 'Usa solo el archivo de esta página y desactiva el permiso de instalación al terminar.',
        support: 'Ayuda de Android'
    }
};
