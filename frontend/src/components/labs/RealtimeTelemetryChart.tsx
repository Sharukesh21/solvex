'use client';

import { useEffect, useRef, useState } from 'react';

export interface DataPoint {
  t: number;
  [seriesKey: string]: number;
}

interface TelemetryChartProps {
  data: DataPoint[];
  series: {
    key: string;
    label: string;
    color: string;
    unit?: string;
  }[];
  title: string;
  xLabel?: string;
  height?: number;
  // If liveBufferMode is enabled or liveCurrentPoint is passed, chart behaves as an active rolling oscilloscope window
  liveBufferMode?: boolean;
  liveCurrentPoint?: Record<string, number>;
  maxBufferPoints?: number;
}

export function RealtimeTelemetryChart({
  data,
  series,
  title,
  xLabel = 'Time (s)',
  height = 140,
  liveBufferMode = false,
  liveCurrentPoint,
  maxBufferPoints = 60,
}: TelemetryChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streamBuffer, setStreamBuffer] = useState<DataPoint[]>([]);
  const streamTimeRef = useRef<number>(0);

  // Accumulate live rolling stream buffer when liveCurrentPoint is provided
  useEffect(() => {
    if (!liveBufferMode && !liveCurrentPoint) return;

    const interval = setInterval(() => {
      streamTimeRef.current += 0.2;
      const t = Number(streamTimeRef.current.toFixed(1));
      const pt: DataPoint = { t };

      if (liveCurrentPoint) {
        series.forEach((s) => {
          pt[s.key] = liveCurrentPoint[s.key] ?? 0;
        });
      } else if (data.length > 0) {
        const last = data[data.length - 1];
        series.forEach((s) => {
          pt[s.key] = last[s.key] ?? 0;
        });
      }

      setStreamBuffer((prev) => {
        const next = [...prev, pt];
        if (next.length > maxBufferPoints) {
          return next.slice(next.length - maxBufferPoints);
        }
        return next;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [liveBufferMode, liveCurrentPoint, data, series, maxBufferPoints]);

  const activeData = (liveBufferMode || liveCurrentPoint) && streamBuffer.length > 0 ? streamBuffer : data;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays with hardware throttling limit
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Background fill — soft cream ground for clay tray integration
    ctx.fillStyle = '#f1f2fa';
    ctx.fillRect(0, 0, w, h);

    if (activeData.length === 0) {
      ctx.fillStyle = '#48404b';
      ctx.font = '11px "Claymorphism Instrument", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Awaiting live telemetry stream...', w / 2, h / 2);
      return;
    }

    // Chart margins
    const pad = { top: 22, right: 12, bottom: 22, left: 38 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(56, 49, 57, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const y = pad.top + (chartH / 3) * i;
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
    }
    ctx.stroke();

    // Data bounding
    const minT = activeData[0].t;
    const maxT = activeData[activeData.length - 1].t;
    let minVal = Infinity;
    let maxVal = -Infinity;

    for (const pt of activeData) {
      for (const s of series) {
        const val = pt[s.key];
        if (typeof val === 'number' && !isNaN(val)) {
          if (val < minVal) minVal = val;
          if (val > maxVal) maxVal = val;
        }
      }
    }

    if (minVal === Infinity || maxVal === -Infinity) {
      minVal = -1;
      maxVal = 1;
    }
    const valRange = maxVal - minVal || 1;
    const tRange = maxT - minT || 1;

    // Y Axis labels
    ctx.fillStyle = '#48404b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(maxVal.toFixed(1), pad.left - 6, pad.top);
    ctx.fillText(((maxVal + minVal) / 2).toFixed(1), pad.left - 6, pad.top + chartH / 2);
    ctx.fillText(minVal.toFixed(1), pad.left - 6, pad.top + chartH);

    // X Axis labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${minT.toFixed(1)}s`, pad.left, pad.top + chartH + 5);
    ctx.fillText(`${maxT.toFixed(1)}s`, w - pad.right, pad.top + chartH + 5);

    // Plot each series with distinct color
    for (const s of series) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      let started = false;
      let lastX = 0;
      let lastY = 0;

      for (const pt of activeData) {
        const val = pt[s.key];
        if (typeof val !== 'number' || isNaN(val)) continue;

        const x = pad.left + ((pt.t - minT) / tRange) * chartW;
        const y = pad.top + chartH - ((val - minVal) / valRange) * chartH;

        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
        lastX = x;
        lastY = y;
      }
      ctx.stroke();

      // Glowing active head beacon for rolling oscilloscope streams
      if (liveBufferMode || liveCurrentPoint) {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Title & Legend at top
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, 22);
    ctx.clip();

    ctx.font = 'bold 10px "Claymorphism Instrument", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#383139';

    // Truncate title if needed
    let displayTitle = title;
    if (ctx.measureText(displayTitle).width > w * 0.5) {
      while (displayTitle.length > 8 && ctx.measureText(displayTitle + '...').width > w * 0.45) {
        displayTitle = displayTitle.slice(0, -1);
      }
      displayTitle += '...';
    }
    ctx.fillText(displayTitle, pad.left, 13);

    let legendX = pad.left + ctx.measureText(displayTitle).width + 12;
    ctx.font = '9px monospace';

    for (const s of series) {
      if (legendX > w - pad.right - 20) break;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(legendX, 10, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#48404b';
      const labelText = s.unit ? `${s.label} (${s.unit})` : s.label;
      ctx.fillText(labelText, legendX + 6, 13);
      legendX += ctx.measureText(labelText).width + 14;
    }
    ctx.restore();
  }, [activeData, series, title, liveBufferMode, liveCurrentPoint]);

  return (
    <div
      className="w-full rounded-2xl overflow-hidden p-2 transition-all relative"
      style={{
        background: '#f1f2fa',
        border: '1px solid rgba(56, 49, 57, 0.08)',
        boxShadow: 'inset 2px 2px 5px rgba(56, 49, 57, 0.06), inset -2px -2px 5px rgba(255, 255, 255, 0.8)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: `${height}px`, display: 'block' }}
      />
    </div>
  );
}
