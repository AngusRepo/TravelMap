/**
 * 性能監控與優化模組
 * 追蹤應用性能指標、優化資源加載、監控用戶體驗
 */

interface PerformanceMetrics {
  fcp?: number; // First Contentful Paint
  lcp?: number; // Largest Contentful Paint
  fid?: number; // First Input Delay
  cls?: number; // Cumulative Layout Shift
  ttfb?: number; // Time to First Byte
  dcl?: number; // DOM Content Loaded
  load?: number; // Page Load
  navigationStart?: number;
}

interface ResourceTiming {
  name: string;
  duration: number;
  size: number;
  type: string;
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics = {};
  private resourceTimings: ResourceTiming[] = [];
  private observers: Map<string, PerformanceObserver> = new Map();

  /**
   * 初始化性能監控
   */
  public init(): void {
    if (!('PerformanceObserver' in window)) {
      console.warn('PerformanceObserver 不支持');
      return;
    }

    this.observePaintTiming();
    this.observeLongTasks();
    this.observeResourceTiming();
    this.observeLayoutShift();
    this.collectNavigationTiming();
  }

  /**
   * 監控繪製時序（FCP、LCP）
   */
  private observePaintTiming(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            this.metrics.fcp = entry.startTime;
            console.log(`[Performance] FCP: ${entry.startTime.toFixed(2)}ms`);
          }
          if (entry.entryType === 'largest-contentful-paint') {
            this.metrics.lcp = entry.startTime;
            console.log(`[Performance] LCP: ${entry.startTime.toFixed(2)}ms`);
          }
        }
      });

      observer.observe({ entryTypes: ['paint', 'largest-contentful-paint'] });
      this.observers.set('paint', observer);
    } catch (error) {
      console.error('Paint timing 監控失敗:', error);
    }
  }

  /**
   * 監控長任務
   */
  private observeLongTasks(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.warn(
            `[Performance] Long Task: ${entry.duration.toFixed(2)}ms at ${entry.startTime.toFixed(2)}ms`
          );
        }
      });

      observer.observe({ entryTypes: ['longtask'] });
      this.observers.set('longtask', observer);
    } catch (error) {
      console.error('Long task 監控失敗:', error);
    }
  }

  /**
   * 監控資源加載時序
   */
  private observeResourceTiming(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'resource') {
            const resource = entry as PerformanceResourceTiming;
            this.resourceTimings.push({
              name: resource.name,
              duration: resource.duration,
              size: resource.transferSize || 0,
              type: resource.initiatorType,
            });
          }
        }
      });

      observer.observe({ entryTypes: ['resource'] });
      this.observers.set('resource', observer);
    } catch (error) {
      console.error('Resource timing 監控失敗:', error);
    }
  }

  /**
   * 監控累積佈局偏移（CLS）
   */
  private observeLayoutShift(): void {
    try {
      let clsValue = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
            this.metrics.cls = clsValue;
            console.log(`[Performance] CLS: ${clsValue.toFixed(4)}`);
          }
        }
      });

      observer.observe({ entryTypes: ['layout-shift'] });
      this.observers.set('layout-shift', observer);
    } catch (error) {
      console.error('Layout shift 監控失敗:', error);
    }
  }

  /**
   * 收集導航時序
   */
  private collectNavigationTiming(): void {
    if (!('PerformanceTiming' in window)) return;

    window.addEventListener('load', () => {
      const timing = performance.timing;
      this.metrics.ttfb = timing.responseStart - timing.navigationStart;
      this.metrics.dcl = timing.domContentLoadedEventEnd - timing.navigationStart;
      this.metrics.load = timing.loadEventEnd - timing.navigationStart;
      this.metrics.navigationStart = timing.navigationStart;

      console.log(`[Performance] TTFB: ${this.metrics.ttfb}ms`);
      console.log(`[Performance] DCL: ${this.metrics.dcl}ms`);
      console.log(`[Performance] Load: ${this.metrics.load}ms`);
    });
  }

  /**
   * 獲取所有性能指標
   */
  public getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * 獲取資源加載時序
   */
  public getResourceTimings(): ResourceTiming[] {
    return [...this.resourceTimings];
  }

  /**
   * 生成性能報告
   */
  public generateReport(): string {
    const metrics = this.getMetrics();
    const resources = this.getResourceTimings();

    let report = '=== 性能監控報告 ===\n\n';

    report += '核心指標:\n';
    if (metrics.fcp) report += `  FCP: ${metrics.fcp.toFixed(2)}ms\n`;
    if (metrics.lcp) report += `  LCP: ${metrics.lcp.toFixed(2)}ms\n`;
    if (metrics.ttfb) report += `  TTFB: ${metrics.ttfb}ms\n`;
    if (metrics.dcl) report += `  DCL: ${metrics.dcl}ms\n`;
    if (metrics.load) report += `  Load: ${metrics.load}ms\n`;
    if (metrics.cls) report += `  CLS: ${metrics.cls.toFixed(4)}\n`;

    report += '\n資源加載:\n';
    const totalSize = resources.reduce((sum, r) => sum + r.size, 0);
    const totalDuration = resources.reduce((sum, r) => sum + r.duration, 0);
    report += `  總資源數: ${resources.length}\n`;
    report += `  總大小: ${(totalSize / 1024).toFixed(2)}KB\n`;
    report += `  總加載時間: ${totalDuration.toFixed(2)}ms\n`;

    // 按類型分類
    const byType: Record<string, { count: number; size: number; duration: number }> = {};
    resources.forEach((r) => {
      if (!byType[r.type]) {
        byType[r.type] = { count: 0, size: 0, duration: 0 };
      }
      byType[r.type].count++;
      byType[r.type].size += r.size;
      byType[r.type].duration += r.duration;
    });

    report += '\n按類型分類:\n';
    Object.entries(byType).forEach(([type, data]) => {
      report += `  ${type}: ${data.count} 個, ${(data.size / 1024).toFixed(2)}KB, ${data.duration.toFixed(2)}ms\n`;
    });

    return report;
  }

  /**
   * 測量自訂操作
   */
  public measure(name: string, callback: () => void): number {
    const start = performance.now();
    callback();
    const end = performance.now();
    const duration = end - start;

    console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
    return duration;
  }

  /**
   * 異步測量
   */
  public async measureAsync(name: string, callback: () => Promise<void>): Promise<number> {
    const start = performance.now();
    await callback();
    const end = performance.now();
    const duration = end - start;

    console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
    return duration;
  }

  /**
   * 清理觀察者
   */
  public cleanup(): void {
    this.observers.forEach((observer) => observer.disconnect());
    this.observers.clear();
  }
}

// 全局實例
export const performanceMonitor = new PerformanceMonitor();

/**
 * 資源預加載
 */
export function preloadResource(url: string, type: 'script' | 'style' | 'image' = 'script'): void {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = type;
  link.href = url;
  document.head.appendChild(link);
}

/**
 * 資源預連接
 */
export function prefetchResource(url: string): void {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = url;
  document.head.appendChild(link);
}

/**
 * DNS 預解析
 */
export function dnsPrefetch(domain: string): void {
  const link = document.createElement('link');
  link.rel = 'dns-prefetch';
  link.href = `//${domain}`;
  document.head.appendChild(link);
}

/**
 * 獲取頁面大小
 */
export function getPageSize(): { html: number; css: number; js: number; images: number } {
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

  const sizes = {
    html: 0,
    css: 0,
    js: 0,
    images: 0,
  };

  resources.forEach((resource) => {
    const size = resource.transferSize || 0;
    if (resource.name.endsWith('.html')) sizes.html += size;
    else if (resource.name.endsWith('.css')) sizes.css += size;
    else if (resource.name.endsWith('.js')) sizes.js += size;
    else if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(resource.name)) sizes.images += size;
  });

  return sizes;
}

/**
 * 初始化性能監控
 */
export function initPerformanceMonitoring(): void {
  performanceMonitor.init();

  // 頁面卸載時輸出報告
  window.addEventListener('beforeunload', () => {
    const report = performanceMonitor.generateReport();
    console.log(report);
  });
}
