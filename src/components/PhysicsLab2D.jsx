import React, { useState, useEffect } from 'react';
import { Sliders, Activity, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function PhysicsLab2D({ episode }) {
  const { t } = useLanguage();
  const cfg = episode?.simConfig;
  const [val, setVal] = useState(cfg?.defaultVal ?? 75);

  useEffect(() => {
    if (cfg) {
      setVal(cfg.defaultVal);
    }
  }, [episode?.id, cfg?.defaultVal]);

  if (!cfg) return null;

  const getTelemetry = () => {
    switch (cfg.type) {
      case 'microwave': {
        const rotationsPerSec = (val * 2).toFixed(2);
        const tempGain = Math.round((val / 2.45) * 48);
        return {
          metric1Label: t('lab.profiles.microwave.m1Label'),
          metric1Value: t('lab.profiles.microwave.m1Value', { val: rotationsPerSec }),
          metric2Label: t('lab.profiles.microwave.m2Label'),
          metric2Value: t('lab.profiles.microwave.m2Value', { val: tempGain }),
          status:
            val >= 2.2
              ? t('lab.profiles.microwave.statusHigh')
              : t('lab.profiles.microwave.statusLow')
        };
      }
      case 'touchscreen': {
        const capDrop = Math.max(0, Math.round(((10 - val) / 10) * 38));
        const detected = val <= 2.5;
        return {
          metric1Label: t('lab.profiles.touchscreen.m1Label'),
          metric1Value: t('lab.profiles.touchscreen.m1Value', { val: capDrop }),
          metric2Label: t('lab.profiles.touchscreen.m2Label'),
          metric2Value: detected
            ? t('lab.profiles.touchscreen.m2Active')
            : t('lab.profiles.touchscreen.m2Idle'),
          status: detected
            ? t('lab.profiles.touchscreen.statusHigh')
            : t('lab.profiles.touchscreen.statusLow')
        };
      }
      case 'periscope': {
        const zoomFactor = (val / 24).toFixed(1);
        return {
          metric1Label: t('lab.profiles.periscope.m1Label'),
          metric1Value: t('lab.profiles.periscope.m1Value', { val: zoomFactor }),
          metric2Label: t('lab.profiles.periscope.m2Label'),
          metric2Value: t('lab.profiles.periscope.m2Value'),
          status:
            val >= 70
              ? t('lab.profiles.periscope.statusHigh')
              : t('lab.profiles.periscope.statusLow')
        };
      }
      case 'ricecooker': {
        const isCurieTripped = val >= 103;
        return {
          metric1Label: t('lab.profiles.ricecooker.m1Label'),
          metric1Value: isCurieTripped
            ? t('lab.profiles.ricecooker.m1Off')
            : t('lab.profiles.ricecooker.m1On'),
          metric2Label: t('lab.profiles.ricecooker.m2Label'),
          metric2Value: isCurieTripped
            ? t('lab.profiles.ricecooker.m2Warm')
            : t('lab.profiles.ricecooker.m2Cook'),
          status: isCurieTripped
            ? t('lab.profiles.ricecooker.statusHigh')
            : t('lab.profiles.ricecooker.statusLow')
        };
      }
      case 'thermometer': {
        const accuracy = Math.max(62, Math.round(100 - Math.max(0, val - 3) * 1.7));
        const reading = (36.8 - Math.max(0, val - 3) * 0.14).toFixed(1);
        return {
          metric1Label: t('lab.profiles.thermometer.m1Label'),
          metric1Value: t('lab.profiles.thermometer.m1Value', { val: reading }),
          metric2Label: t('lab.profiles.thermometer.m2Label'),
          metric2Value: t('lab.profiles.thermometer.m2Value', { val: accuracy }),
          status:
            val <= 4
              ? t('lab.profiles.thermometer.statusHigh')
              : t('lab.profiles.thermometer.statusLow')
        };
      }
      case 'smartwatch': {
        const absorption = Math.min(98, Math.round(45 + ((val - 55) / 120) * 50));
        return {
          metric1Label: t('lab.profiles.smartwatch.m1Label'),
          metric1Value: t('lab.profiles.smartwatch.m1Value', { val: absorption }),
          metric2Label: t('lab.profiles.smartwatch.m2Label'),
          metric2Value: t('lab.profiles.smartwatch.m2Value', { val: (val / 60).toFixed(2) }),
          status:
            val > 130
              ? t('lab.profiles.smartwatch.statusHigh')
              : t('lab.profiles.smartwatch.statusLow')
        };
      }
      default: {
        const efficiency = Math.min(99, Math.round(35 + val * 0.62));
        const gainDb = (10 * Math.log10(Math.max(val, 1))).toFixed(1);
        return {
          metric1Label: t('lab.profiles.universal.m1Label'),
          metric1Value: t('lab.profiles.universal.m1Value', { val: efficiency }),
          metric2Label: t('lab.profiles.universal.m2Label'),
          metric2Value: t('lab.profiles.universal.m2Value', { val: gainDb }),
          status:
            val >= 60
              ? t('lab.profiles.universal.statusHigh')
              : t('lab.profiles.universal.statusLow')
        };
      }
    }
  };

  const telemetry = getTelemetry();
  const progressPct = ((val - cfg.min) / (cfg.max - cfg.min)) * 100;

  return (
    <section
      id="lab-fisika"
      aria-labelledby="lab-fisika-title"
      className="rounded-2xl border border-emerald-500/25 dark:border-cyan-400/25 bg-gradient-to-br from-emerald-50/90 via-white to-cyan-50/90 dark:from-[#0a232e] dark:via-[#081c25] dark:to-[#0d2a36] p-4 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-emerald-500/15 dark:bg-cyan-400/15 text-emerald-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3
              id="lab-fisika-title"
              className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white"
            >
              {t('lab.title')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('lab.subtitle')}</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-400/20 text-emerald-700 dark:text-cyan-300 shrink-0">
          {val} {cfg.unit}
        </span>
      </div>

      {/* Slider Control */}
      <div className="mb-5">
        <div className="flex flex-wrap justify-between gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
          <label htmlFor="physics-sim-slider">{cfg.label}</label>
          <span className="font-mono text-[11px] sm:text-xs">
            {cfg.min} – {cfg.max} {cfg.unit}
          </span>
        </div>
        <input
          id="physics-sim-slider"
          type="range"
          min={cfg.min}
          max={cfg.max}
          step={cfg.step}
          value={val}
          onChange={(e) => setVal(parseFloat(e.target.value))}
          className="w-full accent-emerald-600 dark:accent-cyan-400 cursor-pointer h-2.5 rounded-lg bg-slate-200 dark:bg-slate-700"
        />
        <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${Math.min(100, Math.max(4, progressPct))}%`,
              backgroundColor: episode.accentColor
            }}
          />
        </div>
      </div>

      {/* Telemetry Readouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
            <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{telemetry.metric1Label}</span>
          </div>
          <div className="font-mono font-extrabold text-sm sm:text-base text-slate-900 dark:text-white break-words">
            {telemetry.metric1Value}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
            <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{telemetry.metric2Label}</span>
          </div>
          <div className="font-mono font-extrabold text-sm sm:text-base text-emerald-700 dark:text-cyan-300 break-words">
            {telemetry.metric2Value}
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="p-3 rounded-xl bg-emerald-500/10 dark:bg-cyan-400/10 border border-emerald-500/20 dark:border-cyan-400/20 text-xs font-medium text-slate-700 dark:text-cyan-100 leading-relaxed"
      >
        {telemetry.status}
      </p>
    </section>
  );
}
