import { useRef, useCallback } from 'react';

export interface TelemetryPoint {
  t: number;
  [key: string]: number;
}

/**
 * useLiveTelemetry — universal rolling oscilloscope buffer hook.
 * All 29 lab pages use this single hook for live chart streaming.
 * @param maxPoints - maximum rolling window size (default 80)
 */
export function useLiveTelemetry(maxPoints: number = 80) {
  const bufferRef = useRef<TelemetryPoint[]>([]);
  const clockRef = useRef<number>(0);

  /**
   * Push a new physics state snapshot into the rolling buffer.
   * Returns the updated buffer array (same reference as bufferRef.current).
   */
  const push = useCallback(
    (values: Record<string, number>, dtSeconds: number = 0.1) => {
      clockRef.current += Math.max(0, dtSeconds);
      const point: TelemetryPoint = {
        t: Number(clockRef.current.toFixed(2)),
        ...values,
      };
      const next = [...bufferRef.current, point];
      bufferRef.current = next.length > maxPoints ? next.slice(next.length - maxPoints) : next;
      return bufferRef.current;
    },
    [maxPoints]
  );

  /**
   * Reset the buffer and clock to t = 0.
   */
  const reset = useCallback(() => {
    bufferRef.current = [];
    clockRef.current = 0;
  }, []);

  return { push, reset, bufferRef };
}
