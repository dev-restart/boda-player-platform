export type Work = {
    sourcePath: string;
    title: string;
    description?: string;
    imagePath?: string;
    category?: string;
    year?: string;
};

export type Row = { title: string; items: Work[] };
export type Home = {
    featured: Work | null;
    featuredItems?: Work[];
    featuredMode?: 'fixed' | 'ordered' | 'shuffle';
    featuredAd?: Banner;
    rankingPeriod?: 'manual'|'day'|'week';
    rankings: Work[]; recommendationsTitle: string; recommendations: Work[]; rows: Row[] };
export const languages = { ko: '한국어', en: 'English', zh: '简体中文', ja: '日本語', es: 'Español' };
export type Language = keyof typeof languages;
export type Artwork = { imagePath: string; caption: string };
export type Banner = Artwork & {
    active: boolean; linkUrl: string; translations: Partial<Record<Language, Artwork>>;
};
export type Ad = {
    mode: 'off' | 'always' | 'cover_provider'; imagePath?: string;
    selection?: 'random' | 'first'; banners?: Banner[];
};
export type Update = {
    versionCode: number; versionName: string; apkPath: string; sha256: string; sizeBytes: number; notes?: string;
};
export type Draft = { home: Home; ad: Ad; releaseId: string };
export type Publication = { schemaVersion: 1; home?: Home; playbackAd?: Ad; update?: Update };
export type AssetOption = { path: string; name: string };
export type ReleaseOption = Update & { id: string };

export const emptyDraft = (): Draft => ({
    home: { featured: null, rankings: [], recommendationsTitle: 'Boda 추천', recommendations: [], rows: [] },
    ad: { mode: 'always' },
    releaseId: ''
});
