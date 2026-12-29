import React, { useState, useRef, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { logger } from '../utils/logger';

// Touch handlers are attached natively (not via React props) because React
// registers touchmove listeners as passive, which makes preventDefault() a
// silent no-op — the page would rubber-band/scroll while pulling.
const PullToRefresh = ({ onRefresh, children, threshold = 80 }) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const containerRef = useRef(null);

  // Mirror the latest values into refs so the native listeners, bound once,
  // always see current state.
  const stateRef = useRef({ pullDistance: 0, isRefreshing: false, touchStart: 0 });
  stateRef.current.pullDistance = pullDistance;
  stateRef.current.isRefreshing = isRefreshing;
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const thresholdRef = useRef(threshold);
  thresholdRef.current = threshold;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e) => {
      if (stateRef.current.isRefreshing) return;
      stateRef.current.touchStart = e.touches[0].clientY;
      setIsPulling(true);
    };

    const handleTouchMove = (e) => {
      const { isRefreshing: refreshing, touchStart } = stateRef.current;
      if (refreshing || touchStart === 0) return;

      const diff = e.touches[0].clientY - touchStart;

      // Only allow pull down when scrolled to top
      if (container.scrollTop === 0 && diff > 0) {
        e.preventDefault();
        const max = thresholdRef.current * 1.5;
        setPullDistance(Math.min(diff * 0.5, max)); // Dampen the pull
      }
    };

    const handleTouchEnd = async () => {
      const { pullDistance: distance, isRefreshing: refreshing } = stateRef.current;
      stateRef.current.touchStart = 0;
      setIsPulling(false);

      if (refreshing) return;

      if (distance >= thresholdRef.current) {
        setIsRefreshing(true);
        setPullDistance(thresholdRef.current);

        try {
          await onRefreshRef.current();
        } catch (error) {
          logger.error('Refresh failed:', error);
        } finally {
          setIsRefreshing(false);
          setPullDistance(0);
        }
      } else {
        setPullDistance(0);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);

  // Calculate rotation for the refresh icon
  const rotation = Math.min((pullDistance / threshold) * 360, 360);
  const opacity = Math.min(pullDistance / threshold, 1);
  const scale = 0.8 + Math.min((pullDistance / threshold) * 0.2, 0.2);

  return (
    <div className="relative h-full overflow-hidden">
      {/* Pull indicator */}
      <div
        className="absolute top-0 left-0 right-0 flex justify-center items-center pointer-events-none transition-[transform,opacity] duration-300 motion-reduce:transition-none z-20"
        style={{
          transform: `translateY(${pullDistance - 50}px)`,
          opacity: pullDistance > 10 ? opacity : 0
        }}
      >
        <div
          className={`bg-surface rounded-full shadow-lg p-3 ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
          style={{
            transform: `rotate(${rotation}deg) scale(${scale})`
          }}
        >
          <RefreshCw
            size={24}
            aria-hidden="true"
            className={`${pullDistance >= threshold ? 'text-leaf-ink' : 'text-muted'} transition-colors`}
          />
        </div>
      </div>

      {/* Main content */}
      <div
        ref={containerRef}
        className="h-full overflow-y-auto"
        style={{
          transform: `translateY(${pullDistance}px)`,
          transition: isPulling ? 'none' : 'transform 0.3s ease-out'
        }}
      >
        {children}
      </div>

      {/* Loading overlay */}
      {isRefreshing && (
        <div className="absolute inset-0 bg-page/60 flex items-start justify-center pt-20 z-30">
          <div className="bg-surface rounded-full shadow-lg p-3 animate-spin motion-reduce:animate-none">
            <RefreshCw size={24} className="text-leaf-ink" aria-hidden="true" />
          </div>
          <span className="sr-only" role="status">Refreshing content</span>
        </div>
      )}
    </div>
  );
};

export default PullToRefresh;
