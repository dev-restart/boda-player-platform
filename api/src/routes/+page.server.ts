import { error } from '@sveltejs/kit';

export function load() { error(404, '페이지를 찾을 수 없습니다.'); }
