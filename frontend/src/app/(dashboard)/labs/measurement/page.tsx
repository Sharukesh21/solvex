'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { VernierCalliper3D } from '@/components/labs/VernierCalliper3D';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, CheckCircle, HelpCircle } from 'lucide-react';

interface ObservationRecord {
  id: string;
  trueWidth: number;
  msr: number;
  vsd: number;
  observed: number;
  zeroError: number;
  corrected: number;
  errorPercent: number;
}

export default function MeasurementLabPage() {
  const [trueWidthMm, setTrueWidthMm] = useState<number>(14.6); // mm
  const [zeroErrorMm, setZeroErrorMm] = useState<number>(0.0); // mm
  const [leastCountMm, setLeastCountMm] = useState<number>(0.1);

  // Practical Exam Mode Toggle
  const [examMode, setExamMode] = useState<boolean>(true);
  const [userMsrInput, setUserMsrInput] = useState<string>('');
  const [userVsdInput, setUserVsdInput] = useState<string>('');
  const [examResult, setExamResult] = useState<{ isCorrect: boolean; feedback: string } | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [observations, setObservations] = useState<ObservationRecord[]>([]);

  // Mathematical Vernier Scale Reading
  const effectiveReadingMm = trueWidthMm + zeroErrorMm;
  const msr = Math.floor(effectiveReadingMm);
  const fractionalPart = effectiveReadingMm - msr;
  const vsd = Math.round(fractionalPart / leastCountMm);
  const observedReadingMm = msr + vsd * leastCountMm;
  const correctedReadingMm = observedReadingMm - zeroErrorMm;
  const errorPercent =
    trueWidthMm > 0
      ? (Math.abs(correctedReadingMm - trueWidthMm) / trueWidthMm) * 100
      : 0;

  // Chart data
  const chartData: DataPoint[] = useMemo(() => {
    if (observations.length === 0) {
      return [
        { t: 1, trueWidth: trueWidthMm, corrected: correctedReadingMm, error: errorPercent },
      ];
    }
    return observations.map((obs, idx) => ({
      t: idx + 1,
      trueWidth: obs.trueWidth,
      corrected: obs.corrected,
      error: obs.errorPercent,
    }));
  }, [observations, trueWidthMm, correctedReadingMm, errorPercent]);

  const handleRecordTrial = () => {
    const record: ObservationRecord = {
      id: Math.random().toString(36).substring(2, 9),
      trueWidth: trueWidthMm,
      msr,
      vsd,
      observed: Number(observedReadingMm.toFixed(2)),
      zeroError: zeroErrorMm,
      corrected: Number(correctedReadingMm.toFixed(2)),
      errorPercent: Number(errorPercent.toFixed(2)),
    };
    setObservations((prev) => [record, ...prev]);
  };

  const handleVerifyExamReading = () => {
    const inputMsrNum = parseFloat(userMsrInput);
    const inputVsdNum = parseInt(userVsdInput);

    if (isNaN(inputMsrNum) || isNaN(inputVsdNum)) {
      setExamResult({ isCorrect: false, feedback: 'Please enter valid numerical readings for both MSR and VSD.' });
      return;
    }

    const isMsrCorrect = Math.abs(inputMsrNum - msr) < 0.1;
    const isVsdCorrect = inputVsdNum === vsd;

    if (isMsrCorrect && isVsdCorrect) {
      setExamResult({
        isCorrect: true,
        feedback: `Excellent! Exact match: MSR = ${msr} mm, VSD = Div #${vsd}. Calculated value = ${(inputMsrNum + inputVsdNum * leastCountMm).toFixed(2)} mm.`,
      });
    } else {
      setExamResult({
        isCorrect: false,
        feedback: `Incorrect reading. Check the main division before vernier 0 and count carefully for the collinear line.`,
      });
    }
  };

  // Export to PDF
  const handleExportPDF = () => {
    import('@/lib/reports/pdfReportGenerator').then(({ generateScientificLabReportPDF }) => {
      generateScientificLabReportPDF({
        title: 'Precision Metrology & Vernier Callipers',
        category: 'Foundational Metrology Laboratory',
        objective:
          'Determine the dimensions of specimen objects with 0.1 mm/0.02 mm resolution using Vernier Callipers. Accurately identify main scale readings, coincident vernier divisions, and correct for instrument zero errors.',
        governingEquations: [
          'Least Count: LC = 1 MSD - 1 VSD = (1 / N) mm',
          'Observed Reading: Reading = MSR + (VSD × LC)',
          'Corrected Value = Observed - Zero Error',
        ],
        apparatusList: [
          'Hardened stainless-steel Vernier Calliper with depth rod',
          'Calibrated steel cylinder specimen test block',
          'Optical inspection magnifier glass',
        ],
        parameters: [
          { label: 'Least Count (LC)', value: leastCountMm, unit: 'mm' },
          { label: 'Zero Error (e)', value: zeroErrorMm.toFixed(2), unit: 'mm' },
          { label: 'True Object Width', value: trueWidthMm.toFixed(2), unit: 'mm' },
        ],
        measurements: [
          { label: 'Main Scale Reading (MSR)', value: msr, unit: 'mm' },
          { label: 'Coincident Division (VSD)', value: `Div #${vsd}` },
          { label: 'Observed Reading', value: observedReadingMm.toFixed(2), unit: 'mm' },
          { label: 'Corrected Value', value: correctedReadingMm.toFixed(2), unit: 'mm' },
        ],
        observations: observations.map((o, idx) => ({
          Trial: idx + 1,
          'True (mm)': o.trueWidth,
          'MSR (mm)': o.msr,
          VSD: o.vsd,
          'Obs (mm)': o.observed,
          'Corr (mm)': o.corrected,
          'Error (%)': o.errorPercent,
        })),
        percentError: errorPercent,
      });
    });
  };

  return (
    <ExperimentWorkspace
      title="Precision Metrology & Vernier Callipers"
      category="Class 6 / Standard Scientific Metrology"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setTrueWidthMm(14.6);
        setZeroErrorMm(0.0);
        setObservations([]);
        setExamResult(null);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      onExportReport={handleExportPDF}
      theoryContent={{
        objective:
          'Master scientific measurement using Vernier Callipers. Determine the least count (LC), identify and correct for positive and negative zero errors, and accurately measure internal/external dimensions with micrometer precision.',
        governingEquations: [
          'Least Count: LC = 1 MSD - 1 VSD = (1 / N) mm',
          'Observed reading: Reading = MSR + (VSD × LC)',
          'Corrected reading: Value = Observed Reading - Zero Error',
          'Percentage measurement error: % Error = (|Measured - True| / True) × 100%',
        ],
        procedureSteps: [
          'Calculate Least Count: 1 Main Division (1 mm) divided by number of vernier divisions.',
          'Inspect zero error with jaws closed: note if vernier zero aligns right (+ve error) or left (-ve error).',
          'Place specimen object between jaws and read the main scale division just before vernier zero (MSR).',
          'Identify which vernier mark lines up exactly with any main scale line (VSD).',
          'Toggle "Practical Exam Mode" to test your own scale reading skill without cheat answers!',
        ],
        apparatusList: [
          'Hardened stainless-steel Vernier Calliper (0.02mm resolution)',
          'Tungsten-carbide calibration slip gauge blocks',
          'Ground optical comparator scale',
        ],
        realWorldApplication:
          'Precision CNC machining tolerances in aerospace turbine blades, piston-cylinder clearances in engines, and optical fiber cladding diameter quality assurance.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 0, 8]
                : cameraPreset === 'top'
                ? [0, 8, 0.1]
                : [2, 2, 7],
            fov: 48,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <VernierCalliper3D
            measuredWidthMm={trueWidthMm}
            mainScaleReading={msr}
            vernierCoincidence={vsd}
            cameraPreset={cameraPreset}
            onMeasureChange={(w) => setTrueWidthMm(w)}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Practical Exam Mode Toggle */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                PRACTICAL EXAM MODE
              </span>
              <button
                onClick={() => {
                  setExamMode(!examMode);
                  setExamResult(null);
                }}
                className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                  examMode
                    ? 'bg-amber-500/20 text-amber-600 border-amber-500/50'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800'
                }`}
              >
                {examMode ? 'EXAM: READOUTS HIDDEN' : 'PRACTICE: READOUTS VISIBLE'}
              </button>
            </div>
            {examMode && (
              <p className="text-[10px] text-amber-600/80 mt-1.5 leading-tight">
                Readouts are hidden! Inspect the 3D calliper markings closely, enter your readings below, and verify.
              </p>
            )}
          </div>

          {/* Least Count Selection */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              VERNIER LEAST COUNT RESOLUTION
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { label: '0.1 mm (N=10)', lc: 0.1 },
                { label: '0.05 mm (N=20)', lc: 0.05 },
                { label: '0.02 mm (N=50)', lc: 0.02 },
              ].map((item) => (
                <button
                  key={item.lc}
                  onClick={() => setLeastCountMm(item.lc)}
                  className={`p-1.5 rounded border transition-colors ${
                    leastCountMm === item.lc
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Specimen True Dimension</span>
                <span className="text-blue-600 font-bold">{trueWidthMm.toFixed(2)} mm</span>
              </div>
              <input
                type="range"
                min="2.0"
                max="45.0"
                step="0.1"
                value={trueWidthMm}
                onChange={(e) => {
                  setTrueWidthMm(parseFloat(e.target.value));
                  setExamResult(null);
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Instrument Zero Error (e)</span>
                <span
                  className={
                    zeroErrorMm === 0
                      ? 'text-emerald-400 font-bold'
                      : 'text-amber-600 font-bold'
                  }
                >
                  {zeroErrorMm > 0 ? `+${zeroErrorMm.toFixed(2)}` : zeroErrorMm.toFixed(2)} mm
                </span>
              </div>
              <input
                type="range"
                min="-0.5"
                max="0.5"
                step="0.05"
                value={zeroErrorMm}
                onChange={(e) => setZeroErrorMm(parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Student Practical Exam Input Form */}
          {examMode ? (
            <div className="bg-[#0c1322] border border-amber-950/80 p-3 rounded-lg space-y-2.5">
              <span className="text-[10px] text-amber-600 font-semibold tracking-wider uppercase block">
                STUDENT OBSERVATION SUBMISSION
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <label className="text-[9px] text-slate-500 block mb-1">Your MSR (mm)</label>
                  <input
                    type="number"
                    placeholder="e.g. 14"
                    value={userMsrInput}
                    onChange={(e) => setUserMsrInput(e.target.value)}
                    className="w-full bg-[rgba(240,244,255,0.9)] border border-slate-700 p-1.5 rounded text-blue-700 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 block mb-1">Your VSD (Div #)</label>
                  <input
                    type="number"
                    placeholder="e.g. 6"
                    value={userVsdInput}
                    onChange={(e) => setUserVsdInput(e.target.value)}
                    className="w-full bg-[rgba(240,244,255,0.9)] border border-slate-700 p-1.5 rounded text-purple-600 font-mono text-xs"
                  />
                </div>
              </div>

              <button
                onClick={handleVerifyExamReading}
                className="w-full py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 rounded font-semibold transition-colors text-xs"
              >
                SUBMIT & GRADE READING
              </button>

              {examResult && (
                <div
                  className={`p-2 rounded text-[11px] border leading-tight ${
                    examResult.isCorrect
                      ? 'bg-emerald-950/40 text-emerald-600 border-emerald-800/60'
                      : 'bg-rose-950/40 text-rose-300 border-rose-800/60'
                  }`}
                >
                  {examResult.feedback}
                </div>
              )}
            </div>
          ) : (
            /* Practice Mode Readout Panel */
            <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                METROLOGY DIGITAL READOUT
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                  <span className="text-slate-500 text-[9px] block">MAIN SCALE (MSR)</span>
                  <span className="text-blue-700 font-bold text-sm">{msr.toFixed(0)} mm</span>
                </div>
                <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                  <span className="text-slate-500 text-[9px] block">COINCIDENT VSD</span>
                  <span className="text-purple-600 font-bold text-sm">Div #{vsd}</span>
                </div>
                <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                  <span className="text-slate-500 text-[9px] block">OBSERVED READING</span>
                  <span className="text-slate-700 font-bold text-sm">
                    {observedReadingMm.toFixed(2)} mm
                  </span>
                </div>
                <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                  <span className="text-slate-500 text-[9px] block">CORRECTED VALUE</span>
                  <span className="text-emerald-600 font-bold text-sm">
                    {correctedReadingMm.toFixed(2)} mm
                  </span>
                </div>
              </div>

              <button
                onClick={handleRecordTrial}
                className="w-full flex items-center justify-center gap-1.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/50 text-cyan-200 rounded font-semibold transition-colors mt-2"
              >
                <Plus className="w-3.5 h-3.5" />
                RECORD OBSERVATION TRIAL
              </button>
            </div>
          )}
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="MEASURED vs TRUE DIMENSIONS"
            data={chartData}
            height={130}
            series={[
              { key: 'trueWidth', label: 'True Width (mm)', color: '#38bdf8' },
              { key: 'corrected', label: 'Corrected Reading (mm)', color: '#00f5d4' },
            ]}
            xLabel="Trial Number"
          />
          <RealtimeTelemetryChart
            title="PERCENTAGE MEASUREMENT ERROR"
            data={chartData}
            height={130}
            series={[{ key: 'error', label: 'Error (%)', color: '#f59e0b' }]}
            xLabel="Trial Number"
          />
        </div>
      }
    />
  );
}
