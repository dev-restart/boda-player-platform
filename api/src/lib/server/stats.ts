import { createHash } from 'node:crypto';
import { database } from './db';
import { kst, dayShift, counts, addCounts, dateRange, problems, type Series, type Program, type Stats, type Counts } from '../stats';
import { languages, type Banner, type Home, type Publication, type Work } from '../config';
import { boards, type Board, type SourceStatus } from '../catalog';
import type { Measurement } from './measurement';

type Table = Measurement['table'] | 'daily';
type Row = { _id: string; day: string; hour: number; key: string; values: Partial<Counts> };
type Change = { _id: string; at: string; status: string };
type Receipt = { _id: string; expiresAt: Date };
const tables: Table[] = ['hourly','content','ads','errors','daily'];
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const tableName = (name: Table) => 'boda_stats_' + name;
let ready: Promise<unknown>|undefined;
async function store() {
    const db = await database();
    ready ??= Promise.all([
        ...tables.map(t => db.collection(tableName(t)).createIndex({day:1})),
        db.collection('boda_stats_receipts').createIndex({expiresAt:1},{expireAfterSeconds:0}),
        db.collection('boda_stats_incidents').createIndex({at:1})
    ]).catch(error => { ready = undefined; throw error; });
    await ready;
    return db;
}

export async function record(event: Measurement & { nonce?: string }) {
    const db = await store();
    const now = kst(), day = now.slice(0,10);
    // Each delivery gets an independent random nonce. Receipts carry no content or client information.
    if (event.nonce) {
        try {
            await db.collection<Receipt>('boda_stats_receipts').insertOne({
                _id: hash(event.nonce), expiresAt: new Date(Date.now()+900000)
            });
        } catch (error) {
            if ((error as {code?:number}).code === 11000) return;
            throw error;
        }
    }
    const increment = (table: Table, key: string, values: Partial<Counts>) => {
        const hour = table === 'hourly' || table === 'content' ? Number(now.slice(11,13)) : -1;
        const inc = Object.fromEntries(Object.entries(values).map(([metric, amount]) => ['values.' + metric, amount]));
        return db.collection<Row>(tableName(table)).updateOne({ _id: [day,hour,key].join(':') },
            { $setOnInsert: {day,hour,key}, $inc:inc }, { upsert:true });
    };
    const writes = [increment(event.table, event.key, event.values)];
    if (event.language && event.version) {
        writes.push(increment('daily','language|' + event.language,event.values),increment('daily','version|' + event.version,event.values));
    }
    if (event.issue && event.version) writes.push(increment('errors',event.issue + '|' + event.version,{errors:1}));
    await Promise.all(writes);
}

// Telemetry is best effort and cannot delay a download or a status probe indefinitely.
export async function bestEffort(write: Promise<unknown>) {
    await Promise.race([write.catch(() => undefined), new Promise(resolve => setTimeout(resolve, 200))]);
}

let observed = '';
export async function observe(state: SourceStatus) {
    if (observed === state.checkedAt) return;
    const db = await store();
    const current = db.collection<Change>('boda_stats_state');
    const last = await current.findOne({ _id:'source' });
    if (last && last.at >= state.checkedAt) return;
    const next = { status:state.status, at:state.checkedAt };
    if (last) {
        const result = await current.updateOne({_id:'source',at:last.at},{$set:next});
        if (!result.matchedCount) return;
    } else {
        await current.insertOne({_id:'source',...next});
    }
    observed = state.checkedAt;
    if (last?.status !== state.status && (last || state.status !== 'online'))
        await db.collection<Change>('boda_stats_incidents').insertOne({ _id:state.checkedAt,...next });
}

export function creativeCode(b: Banner) {
    return hash(JSON.stringify([b.imagePath,b.caption,b.linkUrl,b.translations])).slice(0,16);
}
export function withTrackingCodes(publication: Publication) {
    const encode = (b: Banner) => ({...b,code:creativeCode(b)});
    if (publication.home?.featuredAd) publication.home.featuredAd = encode(publication.home.featuredAd);
    if (publication.playbackAd?.banners) publication.playbackAd.banners = publication.playbackAd.banners.map(encode);
    return publication;
}

function group(map: Map<string, Series>, name: string) {
    if (!map.has(name)) map.set(name,{ name, values:counts() });
    return map.get(name)!;
}
export function workIndex(...homes: (Home | undefined)[]) {
    const index = new Map<string,Work>();
    for (const home of homes) {
        if (!home) continue;
        for (const item of [...home.rows.flatMap(row => row.items), ...home.recommendations,...home.rankings,
            ...(home.featuredItems ?? []), home.featured]) if (item) index.set(item.sourcePath,item);
    }
    return index;
}

export async function report(range: NonNullable<ReturnType<typeof dateRange>>, catalog: Map<string,Work>, publication: Publication): Promise<Stats> {
    const db = await store();
    const {start,end,previous,length} = range;
    const asOf = new Date().toISOString();
    const days = new Map<string,Series>(), hours = new Map<string,Series>(), versions = new Map<string,Series>();
    const locales = new Map<string,Series>(), videos = new Map<string,Program>();
    const ads = new Map<string,Stats['ads'][number]>(), errors = new Map<string,Stats['errors'][number]>();
    const labels = new Map<string,string>();
    for (const banner of [publication.home?.featuredAd,...(publication.playbackAd?.banners ?? [])]) {
        if (banner) labels.set(creativeCode(banner),banner.caption || '이미지 광고');
    }
    for (let i=0;i<length;i++) group(days,dayShift(start,i));
    for (let i=0;i<24;i++) group(hours,String(i).padStart(2,'0'));
    const current = counts(), prior = counts();
    const recentCut = Math.floor(Date.now()/3600000)*3600000 - 23*3600000;
    const today = kst().slice(0,10);
    const weekStart = dayShift(today,-6);
    const live = end === today;
    const since = live && weekStart < previous ? weekStart : previous;
    const between = { $gte:previous, $lte:end };
    await Promise.all(tables.map(async table => {
        const cursor = db.collection<Row>(tableName(table)).find({ day: table === 'content' ? {...between,$gte:since} : between });
        for await (const {day,hour,key,values} of cursor) {
            const [label,sub] = key.split('|');
            const past = day < start;
            if (table !== 'daily' && day >= previous) {
                addCounts(past ? prior : current,values);
                if (!past) {
                    addCounts(group(days,day).values,values);
                    if (hour >= 0) addCounts(group(hours,String(hour).padStart(2,'0')).values,values);
                }
            }
            if (table === 'content') {
                let program = videos.get(label);
                if (!program) {
                    const board = label.split('/')[1] as Board;
                    const work = catalog.get(label) ?? {sourcePath:label, title:label,category:Object.hasOwn(boards,board) ? boards[board] : '기타'};
                    program = { name:label, work, values:counts(), episodes:[], days:[], previous:counts(),recent:0,week:0 };
                    videos.set(label,program);
                }
                if (live && day >= weekStart) {
                    program.week += values.valid ?? 0;
                    if (Date.parse(day+'T00:00:00+09:00')+hour*3600000 >= recentCut) program.recent += values.valid ?? 0;
                }
                if (past) {
                    if (day >= previous) addCounts(program.previous,values);
                    continue;
                }
                addCounts(program.values,values);
                for (const [rows,name] of [[program.days,day],[program.episodes,sub]] as const) {
                    if (name === 'detail') continue;
                    let line = rows.find(row => row.name === name);
                    if (!line) { line = {name,values:counts()}; rows.push(line); }
                    addCounts(line.values,values);
                }
            } else if (!past && table === 'daily') {
                const isVersion = label === 'version';
                addCounts(group(isVersion ? versions : locales,isVersion ? sub : languages[sub as keyof typeof languages]).values,values);
            } else if (!past && table === 'ads') {
                if (!ads.has(key)) ads.set(key,{name:sub==='default'?'기본 배너':labels.get(sub) || '이전 광고',slot:label,code:sub,values:counts()});
                addCounts(ads.get(key)!.values,values);
            } else if (!past && table === 'errors') {
                if (!errors.has(key)) errors.set(key,{name:problems[label as keyof typeof problems],version:sub,values:counts()});
                addCounts(errors.get(key)!.values,values);
            }
        }
    }));
    const incidents = await db.collection<Change>('boda_stats_incidents').find({at:{
        $gte:new Date(start+'T00:00:00+09:00').toISOString(), $lt:new Date(dayShift(end,1)+'T00:00:00+09:00').toISOString()
    }}).sort({at:-1}).limit(500).toArray();
    return { start,end,asOf,current,previous:prior,days:[...days.values()], hours:[...hours.values()],
        content:[...videos.values()].filter(v=>Object.values(v.values).some(Boolean)||v.week)
            .sort((a,b)=>b.values.valid-a.values.valid || b.values.starts-a.values.starts),
        ads:[...ads.values()],errors:[...errors.values()],versions:[...versions.values()],languages:[...locales.values()],
        incidents:incidents.map(({at,status})=>({at,status})) };
}

// Only works already approved for this publication may enter automatic ranking.
export async function rankedHome(home: Home): Promise<Home> {
    if (!home.rankingPeriod || home.rankingPeriod === 'manual') return home;
    const now = kst();
    const day = now.slice(0,10);
    const prev = dayShift(day,-1);
    const window = home.rankingPeriod === 'week' ? {day:{$gte:dayShift(day,-6),$lte:day}} :
        { $or:[{day},{day:prev,hour:{$gt:Number(now.slice(11,13))}}] };
    const available = workIndex(home);
    const db = await store();
    const sorted = await db.collection<Row>('boda_stats_content').aggregate<{_id:string;views:number}>([
        {$match:{...window,'values.valid':{$gt:0}}},
        {$group:{_id:{$arrayElemAt:[{$split:['$key','|']},0]},views:{$sum:'$values.valid'}}},
        {$match:{_id:{$in:[...available.keys()]}}},{$sort:{views:-1,_id:1}},{$limit:10}
    ]).toArray();
    const top = sorted.map(r => available.get(r._id)!);
    return {...home,rankings:[...top,...home.rankings.filter(item => !top.some(w=>w.sourcePath === item.sourcePath))].slice(0,10)};
}
