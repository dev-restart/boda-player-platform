export type Work = {
    sourcePath: string;
    title: string;
    description?: string;
    imagePath?: string;
    category?: string;
    year?: string;
};

export type Row = { title: string; items: Work[] };
export type Home = { featured: Work | null; rankings: Work[]; recommendationsTitle: string; recommendations: Work[]; rows: Row[] };
export type Ad = { mode: 'off' | 'always' | 'cover_provider'; imagePath?: string };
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
