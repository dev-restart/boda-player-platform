<script lang="ts">
    import { fields, type Metric, type Series } from './stats';
    let { lines, title, options, hourly = false }: {
        lines: Series[]; title: string; options: Metric[]; hourly?: boolean
    } = $props();
    let selected = $state<Metric>();
    const metric = $derived(selected && options.includes(selected) ? selected : options[0]);
    let index = $state(-1);
    const values = $derived(lines.map(line => metric === 'watchMs' ? line.values.watchMs / 60000 : line.values[metric]));
    const peak = $derived(Math.max(0,...values));
    const high = $derived(Math.max(2, Math.ceil(peak / 2) * 2));
    const active = $derived(index >= 0 && index < lines.length ? index : values.lastIndexOf(peak));
    const label = (name:string) => hourly ? name+'시' : name.slice(5).replace('-','/');
    const number = (n:number) => n.toLocaleString('ko-KR',{maximumFractionDigits:1});
    const point = (i:number) => label(lines[i].name)+' · '+number(values[i])+(metric==='watchMs'?'분':'');
</script>
<div class="panel min-w-0">
    <div class="title-bar">
        <h2>{title}</h2>
        <select class="w-auto text-xs" aria-label={title+' 항목'} value={metric} onchange={(e)=>selected=e.currentTarget.value as Metric}>
            {#each options as name (name)}
                <option value={name}>{name==='watchMs'?'시청 시간(분)':fields[name]}</option>
            {/each}
        </select>
    </div>
    <div class="actions mt-2 min-h-6">
        {#if peak && active>=0}<span class="tag">{index<0?'최고 ':''}{point(active)}</span>
        {:else}<span class="muted">이 기간에 집계된 수치가 없습니다.</span>{/if}
    </div>
    <div class="graph">
        <div class="scale"><span>{number(high)}</span><span>{number(high/2)}</span><span>0</span></div>
        <div class="bars">
            {#each lines as row,i (row.name)}
                <button aria-label={point(i)} title={point(i)} class:highlight={peak>0 && active===i}
                    onpointerenter={()=>index=i} onpointerleave={()=>index=-1} onfocus={()=>index=i} onblur={()=>index=-1}
                    onclick={()=>index=i}>
                    <span style:height={values[i] ? Math.max(1.5,values[i]/high*100)+'%' : '0'}></span>
                    {#if i % Math.ceil(lines.length/7) === 0}<small>{label(row.name)}</small>{/if}
                </button>
            {/each}
        </div>
    </div>
</div>
<style>
    .graph { display:flex; height:152px; margin:21px 10px 26px 0; gap:12px; color:#70748b; font-size:11px; font-variant-numeric:tabular-nums }
    .scale { display:flex; flex-direction:column; text-align:right; justify-content:space-between; margin:-8px 0; min-width:15px }
    .bars { flex:1; display:flex; background:linear-gradient(transparent calc(50% - .5px),#ecebf4 50%,transparent calc(50% + .5px)); border-block:1px solid #ecebf4 }
    .bars button { flex:1; display:flex; align-items:flex-end; justify-content:center; min-width:0; position:relative }
    .bars button span { background:#b4a5ef; border-radius:5px 5px 0 0; width:72%; max-width:44px }
    .bars .highlight span { background:var(--primary) }
    small { position:absolute; top:calc(100% + 8px); font-size:10px; white-space:nowrap }
    @media(max-width:550px) { .graph{height:128px}.bars button:nth-child(even) small{display:none} }
</style>
