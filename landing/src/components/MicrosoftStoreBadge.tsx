import React, { useEffect, useState } from 'react';
import { APP_META, type Lang } from '../data/content';

export type BadgeVariant = 'hero' | 'card' | 'navbar' | 'mobile';

interface MicrosoftStoreBadgeProps {
  lang: Lang;
  darkMode: boolean;
  variant?: BadgeVariant;
  className?: string;
  onClick?: () => void;
}

const VARIANT_HEIGHT_CLASS: Record<BadgeVariant, string> = {
  hero: 'h-12',
  card: 'h-12',
  navbar: 'h-9',
  mobile: 'h-11',
};

const VARIANT_FALLBACK_CLASS: Record<BadgeVariant, string> = {
  hero: 'h-12 px-4 text-xs',
  card: 'h-12 px-4 text-xs',
  navbar: 'h-9 px-3 text-[11px]',
  mobile: 'h-11 px-4 text-xs',
};

function resolveStoreProductId(productId: string, storeUrl: string): string {
  const trimmedId = productId.trim();
  if (trimmedId) return trimmedId;

  const trimmedUrl = storeUrl.trim();
  if (!trimmedUrl) return '';

  const match = trimmedUrl.match(/\/detail\/(?:[^/]+\/)?([A-Za-z0-9]{12})(?:[/?#]|$)/i);
  return match?.[1] ?? '';
}

export const MicrosoftStoreBadge: React.FC<MicrosoftStoreBadgeProps> = ({
  lang,
  darkMode,
  variant = 'hero',
  className = '',
  onClick,
}) => {
  const badgeLang = lang === 'ar' ? 'ar' : 'en-us';
  const badgeTheme = darkMode ? 'light' : 'dark';
  const badgeSrc = `https://get.microsoft.com/images/${badgeLang}%20${badgeTheme}.svg`;

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [badgeSrc]);

  const resolvedProductId = resolveStoreProductId(
    APP_META.microsoftStoreProductId,
    APP_META.microsoftStoreUrl
  );

  if (resolvedProductId) {
    return (
      <ms-store-badge
        productid={resolvedProductId}
        productname="Basmati Pro"
        window-mode="direct"
        theme={badgeTheme}
        size="small"
        language={badgeLang}
        animation="on"
        onClick={onClick}
        className={`ms-store-badge-el ms-store-badge-${variant} ${className}`.trim()}
      />
    );
  }

  const trimmedStoreUrl = APP_META.microsoftStoreUrl.trim();
  const isExternalStore = Boolean(trimmedStoreUrl);
  const href = trimmedStoreUrl || APP_META.downloadUrl;

  const accessibleLabel =
    lang === 'ar'
      ? `احصل على بصمتي Pro من Microsoft (v${APP_META.version})`
      : `Get Basmati Pro from Microsoft (v${APP_META.version})`;

  const heightClass = VARIANT_HEIGHT_CLASS[variant];
  const fallbackClass = VARIANT_FALLBACK_CLASS[variant];

  return (
    <a
      href={href}
      target={isExternalStore ? '_blank' : undefined}
      rel={isExternalStore ? 'noopener noreferrer' : undefined}
      onClick={onClick}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      className={`ms-store-badge-link inline-flex items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 ${className}`.trim()}
    >
      {!imgError ? (
        <img
          src={badgeSrc}
          alt={accessibleLabel}
          width={161}
          height={44}
          loading="eager"
          decoding="async"
          onError={() => setImgError(true)}
          className={`block w-auto rounded-lg select-none ${heightClass}`}
        />
      ) : (
        <span
          className={`inline-flex items-center gap-2.5 rounded-lg border font-bold select-none transition-transform duration-300 ${fallbackClass} ${
            darkMode
              ? 'bg-white text-slate-950 border-slate-300'
              : 'bg-[#2b2b2b] text-white border-white/20'
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 21 21"
            className="w-4 h-4 shrink-0"
          >
            <rect x="1" y="1" width="9" height="9" fill="#f25022" />
            <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
            <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
          </svg>
          <span className="whitespace-nowrap">
            {lang === 'ar' ? 'احصل عليه من Microsoft' : 'Get it from Microsoft'}
          </span>
        </span>
      )}
    </a>
  );
};
