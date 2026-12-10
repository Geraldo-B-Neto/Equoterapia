import { useEffect, useState } from 'react';

/** Paginação "Ver mais" no cliente. */
export function usePaged<T>(items: T[] | undefined, pageSize = 6, resetKey?: unknown) {
    const [count, setCount] = useState(pageSize);
    useEffect(() => setCount(pageSize), [resetKey, pageSize]);
    const list = items ?? [];
    return { visible: list.slice(0, count), hasMore: list.length > count, more: () => setCount((c) => c + pageSize) };
}
