import { env } from '$env/dynamic/private';
import { MongoClient } from 'mongodb';

let client: Promise<MongoClient> | undefined;

export async function database() {
    if (!env.MONGODB) throw new Error('MongoDB 연결 설정이 필요합니다.');
    client ??= new MongoClient(env.MONGODB, { serverSelectionTimeoutMS: 6500, maxPoolSize: 10 }).connect().catch((error) => {
        client = undefined;
        throw error;
    });
    return (await client).db(env.BODA_MONGODB_DB || 'boda');
}
