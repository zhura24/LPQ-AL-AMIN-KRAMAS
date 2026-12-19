import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export function RubElHizbEmblem({
  className = 'w-5 h-5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="6.5"
        y="6.5"
        width="19"
        height="19"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <rect
        x="6.5"
        y="6.5"
        width="19"
        height="19"
        rx="2"
        transform="rotate(45 16 16)"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="16" cy="16" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function KhatamDivider({
  dark = false,
  className = '',
}: {
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-4 ${className}`}
      aria-hidden="true"
    >
      <div
        className={`h-px flex-1 ${
          dark ? 'bg-white/15' : 'bg-border-hair/80'
        }`}
      />
      <RubElHizbEmblem
        className={`w-4 h-4 shrink-0 ${
          dark ? 'text-gold-light' : 'text-gold'
        }`}
      />
      <div
        className={`h-px flex-1 ${
          dark ? 'bg-white/15' : 'bg-border-hair/80'
        }`}
      />
    </div>
  );
}

export function SoftWaveDivider({
  fillColor = '#0F3D2E',
  bgClassName = 'bg-canvas',
  flip = false,
}: {
  fillColor?: string;
  bgClassName?: string;
  flip?: boolean;
}) {
  return (
    <div
      className={`w-full overflow-hidden leading-none pointer-events-none select-none ${bgClassName} ${
        flip ? 'rotate-180' : ''
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        className="w-full h-9 sm:h-12 md:h-14 block"
      >
        <path
          d="M0 36C240 72 480 72 720 42C960 12 1200 12 1440 48V72H0V36Z"
          fill={fillColor}
        />
      </svg>
    </div>
  );
}

interface SoftRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

export function SoftReveal({
  children,
  delay = 0,
  className = '',
  immediate = false,
}: SoftRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.42,
          delay,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.48,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MihrabImageFrameProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  aspectClassName?: string;
  objectPositionClass?: string;
  archTop?: boolean;
  caption?: string;
  /** Above-the-fold images must load eagerly; everything else stays lazy. */
  priority?: boolean;
}

export function MihrabImageFrame({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle = 'LPQ Al Amin · Kramas',
  aspectClassName = 'aspect-[3/4]',
  objectPositionClass = 'object-center',
  archTop = true,
  caption,
  priority = false,
}: MihrabImageFrameProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const shapeClass = archTop
    ? 'rounded-t-[999px] rounded-b-[2rem]'
    : 'rounded-[2rem]';

  return (
    <figure className="relative">
      <div
        className={`p-2 border border-gold/35 bg-white/85 shadow-[0_18px_40px_-18px_rgba(15,61,46,0.18)] ${shapeClass}`}
      >
        <div
          className={`relative overflow-hidden bg-forest-deep ${aspectClassName} ${shapeClass}`}
        >
          {!hasError ? (
            <img
              src={src}
              alt={alt}
              width={1200}
              height={896}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHasError(true)}
              className={`w-full h-full object-cover ${objectPositionClass} transition-transform duration-500 ease-out hover:scale-[1.03]`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-islamic-lattice-dark bg-forest-deep text-canvas">
              <BookOpen className="w-9 h-9 text-gold-light mb-3" />
              <p className="font-display text-lg font-semibold">{fallbackTitle}</p>
              <p className="text-xs text-gold-light mt-1">{fallbackSubtitle}</p>
            </div>
          )}
        </div>
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-xs text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

interface IslamicPageBannerProps {
  kicker: string;
  title: string;
  subtitle: string;
  rightSlot?: ReactNode;
}

export function IslamicPageBanner({
  kicker,
  title,
  subtitle,
  rightSlot,
}: IslamicPageBannerProps) {
  return (
    <section className="relative overflow-hidden bg-forest-deep bg-islamic-lattice-dark text-canvas">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-12 sm:pb-16">
        <SoftReveal immediate className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-light">
              <RubElHizbEmblem className="w-3.5 h-3.5" />
              <span>{kicker}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight text-balance">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
              {subtitle}
            </p>
          </div>
          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </SoftReveal>
      </div>
      <SoftWaveDivider fillColor="#FAF7F2" bgClassName="bg-transparent" />
    </section>
  );
}
