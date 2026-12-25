import { useEffect, useState } from 'react';

interface IntroSplashProps {
  onDone: () => void;
}

export default function IntroSplash({ onDone }: IntroSplashProps) {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 900 : 2450;
    const exitMs = reduced ? 300 : 750;

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      onDone();
    }, holdMs + exitMs);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  const handleSkip = () => {
    setPhase('exit');
    window.setTimeout(onDone, 420);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Opening Nexure Studio Groups"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 sm:px-10 text-center select-none transition-all duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'exit'
          ? 'opacity-0 pointer-events-none scale-[1.03]'
          : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 75% 58% at 50% 42%, #FFFFFF 0%, #F1F6FF 55%, #E3EEFF 100%)',
      }}
    >
      <div className="max-w-[720px] flex flex-col items-center">
        {/* Subtle top hairline expanding smoothly */}
        <div
          aria-hidden="true"
          className="h-[1.5px] w-16 bg-gradient-to-r from-transparent via-[#2563EB] to-transparent mb-8 intro-line"
        />

        {/* Impressive Quote strictly in San Francisco font */}
        <blockquote
          className="font-sans text-[clamp(1.6rem,4.6vw,2.9rem)] font-semibold leading-[1.2] tracking-[-0.032em] text-[#0A162E] intro-quote"
          style={{ textWrap: 'balance' }}
        >
          &ldquo;The future feels simple when intelligence is built around{' '}
          <span className="blue-text-gradient">people.</span>&rdquo;
        </blockquote>

        {/* Author attribution */}
        <p className="mt-6 font-sans text-[14px] sm:text-[15.5px] font-medium tracking-[0.04em] text-[#355078] intro-author">
          By Nexure Studio Groups
        </p>

        {/* Minimal progress sweep */}
        <div
          aria-hidden="true"
          className="mt-10 w-36 sm:w-44 h-[2px] rounded-full bg-[#1E40AF]/12 overflow-hidden"
        >
          <div className="h-full w-full bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#38BDF8] origin-left intro-progress" />
        </div>
      </div>

      {/* Discreet Skip action with mobile-safe 44px touch target */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-6 sm:bottom-8 px-5 min-h-[44px] text-[13px] font-medium text-[#475A78] hover:text-[#1D4ED8] transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
