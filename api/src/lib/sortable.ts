// A drag can only move an item within the same mounted list.
export function sortable(move: (from: number, by: number) => void) {
    let from = -1;
    let root: Element | null = null;
    let mark: HTMLElement | null = null;
    function clear() {
        if (mark) delete mark.dataset.drop;
        mark = null;
    }
    function reset() {
        clear();
        root = null;
        from = -1;
    }
    return (index: number) => ({
        draggable: true,
        'data-sort': index,
        ondragstart(event: DragEvent) {
            if (!event.dataTransfer) return;
            event.stopPropagation();
            root = (event.currentTarget as HTMLElement).parentElement;
            from = index;
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', String(index + 1));
        },
        ondragover(event: DragEvent) {
            const item = event.currentTarget as HTMLElement;
            if (from < 0 || root !== item.parentElement) return;
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
            clear();
            if (from !== index) {
                mark = item;
                item.dataset.drop = from < index ? 'after' : 'before';
            }
        },
        ondragleave(event: DragEvent) {
            if (mark === event.currentTarget && !mark?.contains(event.relatedTarget as Node | null)) clear();
        },
        ondrop(event: DragEvent) {
            if (from < 0 || root !== (event.currentTarget as HTMLElement).parentElement) return;
            event.preventDefault();
            if (from !== index) move(from, index - from);
            reset();
        },
        ondragend: reset
    });
}
