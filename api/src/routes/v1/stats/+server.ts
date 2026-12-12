import { createHash, randomBytes } from 'node:crypto';
import { measurement } from '$lib/server/measurement';
import { record } from '$lib/server/stats';
import type { RequestHandler } from './$types';

const salt = randomBytes(16);
const buckets = new Map<string,number>();
let minute = -1;
function permitted(address: string) {
    const now = Math.floor(Date.now()/60000);
    if (minute !== now) { buckets.clear(); minute=now; }
    const key = createHash('sha256').update(salt).update(address).digest('hex');
    const count = buckets.get(key) ?? 0;
    if (count >= 240 || (count===0 && buckets.size>=10000)) return false;
    buckets.set(key,count+1);
    return true;
}
const respond = (status:number) => new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export const POST: RequestHandler = async ({request,getClientAddress}) => {
    if (request.headers.get('sec-fetch-site') === 'cross-site') return respond(403);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return respond(415);
    if (!permitted(getClientAddress())) return respond(429);
    const reader = request.body?.getReader();
    if (!reader || Number(request.headers.get('content-length'))>1024) return respond(413);
    const data = new Uint8Array(1024);
    let n = 0;
    try {
        while (true) {
            const {value,done} = await reader.read();
            if (done) break;
            if (n+value.length>1024) { await reader.cancel(); return respond(413); }
            data.set(value,n);
            n+=value.length;
        }
        const event = measurement(JSON.parse(new TextDecoder().decode(data.subarray(0,n))));
        if (!event) return respond(400);
        try { await record(event); } catch { return respond(503); }
        return respond(204);
    } catch { return respond(400); }
};
