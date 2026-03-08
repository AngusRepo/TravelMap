import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  containerHeight: number;
  overscan?: number;
  onScroll?: (scrollTop: number) => void;
  className?: string;
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

/**
 * 虛擬滾動列表組件
 * 用於高效渲染大型列表，只渲染可見的項目
 */
export const VirtualizedList = React.forwardRef<
  HTMLDivElement,
  VirtualizedListProps<any>
>(
  (
    {
      items,
      itemHeight,
      renderItem,
      containerHeight,
      overscan = 3,
      onScroll,
      className = '',
      loading = false,
      onLoadMore,
      hasMore = false,
    },
    ref
  ) => {
    const [scrollTop, setScrollTop] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // 計算可見範圍
    const visibleRange = useMemo(() => {
      const visibleStart = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
      const visibleEnd = Math.min(
        items.length,
        Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
      );

      return { visibleStart, visibleEnd };
    }, [scrollTop, itemHeight, containerHeight, overscan, items]);

    // 虛擬偏移量
    const offsetY = visibleRange.visibleStart * itemHeight;

    // 可見項目
    const visibleItems = useMemo(
      () =>
        items.slice(visibleRange.visibleStart, visibleRange.visibleEnd).map((item, index) => ({
          item,
          index: visibleRange.visibleStart + index,
        })),
      [items, visibleRange.visibleStart, visibleRange.visibleEnd]
    );

    // 處理滾動事件
    const handleScroll = useCallback(
      (e: React.UIEvent<HTMLDivElement>) => {
        const target = e.currentTarget;
        const newScrollTop = target.scrollTop;

        setScrollTop(newScrollTop);
        onScroll?.(newScrollTop);

        // 檢查是否需要加載更多
        const scrollPercentage = (newScrollTop + containerHeight) / (items.length * itemHeight);
        if (scrollPercentage > 0.8 && hasMore && !loading && onLoadMore) {
          onLoadMore();
        }

        // 防抖滾動事件
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }
        scrollTimeoutRef.current = setTimeout(() => {
          // 滾動完成後的操作
        }, 150);
      },
      [containerHeight, items.length, itemHeight, hasMore, loading, onLoadMore, onScroll]
    );

    // 清理
    useEffect(() => {
      return () => {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }
      };
    }, []);

    const totalHeight = items.length * itemHeight;

    return (
      <div
        ref={ref || containerRef}
        className={`overflow-y-auto ${className}`}
        style={{ height: containerHeight }}
        onScroll={handleScroll}
      >
        {/* 頂部間隔 */}
        <div style={{ height: offsetY }} />

        {/* 可見項目 */}
        <div>
          {visibleItems.map(({ item, index }) => (
            <div key={index} style={{ height: itemHeight }} className="overflow-hidden">
              {renderItem(item, index)}
            </div>
          ))}
        </div>

        {/* 底部間隔 */}
        <div style={{ height: Math.max(0, totalHeight - offsetY - visibleItems.length * itemHeight) }} />

        {/* 加載指示器 */}
        {loading && (
          <div className="flex justify-center items-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        )}
      </div>
    );
  }
);

VirtualizedList.displayName = 'VirtualizedList';

/**
 * 無限滾動列表包裝器
 */
export const InfiniteScrollList = React.forwardRef<
  HTMLDivElement,
  VirtualizedListProps<any> & {
    onLoadMore: () => Promise<void>;
    hasMore: boolean;
  }
>(({ onLoadMore, hasMore, ...props }, ref) => {
  const [loading, setLoading] = useState(false);

  const handleLoadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      await onLoadMore();
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, onLoadMore]);

  return (
    <VirtualizedList
      ref={ref}
      {...props}
      loading={loading}
      onLoadMore={handleLoadMore}
      hasMore={hasMore}
    />
  );
});

InfiniteScrollList.displayName = 'InfiniteScrollList';
