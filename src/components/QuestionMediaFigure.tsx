import React, { useEffect, useState } from 'react';
import { AlertTriangle, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { QuestionMedia } from '../types';
import { ResolvedQuestionMedia, resolveSafeQuestionMedia } from '../utils/questionMedia';

interface QuestionMediaFigureProps {
  question: {
    id?: string;
    media?: QuestionMedia | null;
  };
  compact?: boolean;
}

export interface QuestionMediaZoomErrorState {
  activeSrc: string;
  loadFailed: boolean;
  showOriginalInZoom: boolean;
  zoomOriginalFailed: boolean;
  zoomActiveFailed: boolean;
}

/**
 * Pure error transition handler separating primary card failures from zoom-lightbox `originalSrc` failures
 * so a broken `originalSrc` in zoom NEVER wipes out a working primary figure or collapses the component.
 */
export function applyQuestionMediaImageError(
  state: QuestionMediaZoomErrorState,
  resolved: Pick<ResolvedQuestionMedia, 'src' | 'originalSrc' | 'renderMode'>,
  source: 'card' | 'zoom',
): QuestionMediaZoomErrorState {
  if (source === 'card') {
    if (state.activeSrc !== resolved.originalSrc && resolved.originalSrc) {
      return { ...state, activeSrc: resolved.originalSrc };
    }
    return { ...state, loadFailed: true };
  }

  const hasDistinctOriginal =
    resolved.renderMode === 'verified_svg' &&
    Boolean(resolved.originalSrc) &&
    resolved.originalSrc !== resolved.src;

  if (state.showOriginalInZoom && hasDistinctOriginal) {
    return {
      ...state,
      zoomOriginalFailed: true,
    };
  }

  if (
    state.activeSrc !== resolved.originalSrc &&
    resolved.originalSrc &&
    !state.zoomOriginalFailed
  ) {
    return {
      ...state,
      activeSrc: resolved.originalSrc,
      zoomActiveFailed: false,
    };
  }

  return {
    ...state,
    zoomActiveFailed: true,
  };
}

export const QuestionMediaFigure: React.FC<QuestionMediaFigureProps> = ({
  question,
  compact = false,
}) => {
  const resolved = resolveSafeQuestionMedia(question);
  const [activeSrc, setActiveSrc] = useState<string>(resolved?.src || '');
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [showOriginalInZoom, setShowOriginalInZoom] = useState<boolean>(false);
  const [zoomOriginalFailed, setZoomOriginalFailed] = useState<boolean>(false);
  const [zoomActiveFailed, setZoomActiveFailed] = useState<boolean>(false);

  useEffect(() => {
    setActiveSrc(resolved?.src || '');
    setLoadFailed(false);
    setZoomOpen(false);
    setZoomScale(1);
    setShowOriginalInZoom(false);
    setZoomOriginalFailed(false);
    setZoomActiveFailed(false);
  }, [question.id, resolved?.src]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  if (!resolved || !activeSrc || loadFailed) {
    return null;
  }

  const handleCardImageError = () => {
    const next = applyQuestionMediaImageError(
      { activeSrc, loadFailed, showOriginalInZoom, zoomOriginalFailed, zoomActiveFailed },
      resolved,
      'card',
    );
    setActiveSrc(next.activeSrc);
    setLoadFailed(next.loadFailed);
  };

  const handleCardImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth === 0 || img.naturalHeight === 0) {
      handleCardImageError();
    }
  };

  const handleZoomImageError = () => {
    const next = applyQuestionMediaImageError(
      { activeSrc, loadFailed, showOriginalInZoom, zoomOriginalFailed, zoomActiveFailed },
      resolved,
      'zoom',
    );
    setActiveSrc(next.activeSrc);
    setZoomOriginalFailed(next.zoomOriginalFailed);
    setZoomActiveFailed(next.zoomActiveFailed);
  };

  const handleZoomImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth === 0 || img.naturalHeight === 0) {
      handleZoomImageError();
    }
  };

  const hasDistinctOriginal =
    resolved.renderMode === 'verified_svg' &&
    Boolean(resolved.originalSrc) &&
    resolved.originalSrc !== resolved.src;

  const wantsOriginalInZoom = showOriginalInZoom && hasDistinctOriginal;
  const effectiveZoomSrc =
    wantsOriginalInZoom && !zoomOriginalFailed ? resolved.originalSrc : activeSrc;

  return (
    <>
      <figure
        className={`w-full max-w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 ${
          compact ? 'p-2.5 sm:p-3' : 'p-3 sm:p-4'
        } space-y-2`}
      >
        <div className="relative w-full max-w-full rounded-xl bg-white border border-slate-200/80 dark:border-slate-700 p-2 sm:p-3 flex items-center justify-center overflow-hidden">
          <img
            src={activeSrc}
            alt={resolved.alt}
            loading="lazy"
            decoding="async"
            onLoad={handleCardImageLoad}
            onError={handleCardImageError}
            onClick={() => resolved.zoomable && setZoomOpen(true)}
            style={
              resolved.aspectRatio
                ? { aspectRatio: `${resolved.aspectRatio}` }
                : undefined
            }
            className={`max-w-full w-auto h-auto object-contain select-none ${
              compact ? 'max-h-[220px] sm:max-h-[260px]' : 'max-h-[300px] sm:max-h-[380px]'
            } ${resolved.zoomable ? 'cursor-zoom-in' : ''}`}
          />
          {resolved.zoomable && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="تكبير الشكل التوضيحي"
              className="no-print absolute bottom-2 left-2 px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-sm transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>تكبير</span>
            </button>
          )}
        </div>

        {resolved.caption && (
          <figcaption className="text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 text-center leading-relaxed px-1">
            {resolved.caption}
          </figcaption>
        )}
      </figure>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={resolved.alt}
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomOpen(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                {resolved.alt}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {hasDistinctOriginal && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowOriginalInZoom((prev) => !prev);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                      showOriginalInZoom
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {showOriginalInZoom ? 'عرض الشكل الموثق' : 'المصدر الأصلي'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.max(0.75, Number((s - 0.25).toFixed(2))))}
                  aria-label="تصغير"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-xs font-black text-slate-700 dark:text-slate-200 min-w-[44px] text-center tabular-nums">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.min(2.5, Number((s + 0.25).toFixed(2))))}
                  aria-label="تكبير"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  aria-label="إعادة ضبط التكبير"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomOpen(false)}
                  aria-label="إغلاق"
                  className="p-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {wantsOriginalInZoom && zoomOriginalFailed && (
              <div
                role="alert"
                className="mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-extrabold flex items-center justify-between gap-2 flex-wrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تعذر تحميل الصورة الأصلية من المصدر؛ تم الإبقاء على عرض الشكل الموثق السابق.</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowOriginalInZoom(false)}
                  className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 text-[11px] font-black cursor-pointer"
                >
                  العودة للشكل الموثق
                </button>
              </div>
            )}

            <div className="flex-1 overflow-auto bg-white p-4 sm:p-6 flex items-center justify-center">
              {(!wantsOriginalInZoom || !zoomOriginalFailed) && zoomActiveFailed ? (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-extrabold flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تعذر عرض هذه الصورة داخل نافذة التكبير.</span>
                </div>
              ) : (
                <img
                  src={effectiveZoomSrc}
                  alt={resolved.alt}
                  onLoad={handleZoomImageLoad}
                  onError={handleZoomImageError}
                  style={{
                    transform: `scale(${zoomScale})`,
                    transformOrigin: 'center center',
                  }}
                  className="max-w-full max-h-[72vh] w-auto h-auto object-contain transition-transform duration-150"
                />
              )}
            </div>

            {resolved.caption && (
              <div className="px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 text-center">
                {resolved.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
