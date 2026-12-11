import React from 'react';
import {
  Banknote,
  BarChart3,
  Briefcase,
  Coins,
  Gem,
  Landmark,
  PiggyBank,
  Plane,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';

export const FlagBD: React.FC<{className?: string}> = ({className = 'h-4 w-6'}) => (
  <svg viewBox="0 0 36 24" className={`${className} rounded-xs shadow-xs shrink-0`}>
    <rect width="36" height="24" rx="3" fill="#006a4e" />
    <circle cx="16" cy="12" r="6.5" fill="#f42a41" />
  </svg>
);

export const FlagFR: React.FC<{className?: string}> = ({className = 'h-4 w-6'}) => (
  <svg viewBox="0 0 36 24" className={`${className} rounded-xs shadow-xs shrink-0 overflow-hidden`}>
    <rect width="12" height="24" fill="#0055a4" />
    <rect x="12" width="12" height="24" fill="#ffffff" />
    <rect x="24" width="12" height="24" fill="#ef4135" />
  </svg>
);

export const GiftWalletLogo: React.FC<{className?: string}> = ({className = 'h-11 w-11'}) => (
  <svg viewBox="0 0 64 64" className={className}>
    <defs>
      <linearGradient id="giftBoxGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="55%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
      <linearGradient id="giftRibbonGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#22c55e" />
        <stop offset="100%" stopColor="#15803d" />
      </linearGradient>
    </defs>
    <rect x="10" y="24" width="44" height="30" rx="6" fill="url(#giftBoxGrad)" />
    <rect x="7" y="17" width="50" height="10" rx="4" fill="#fbbf24" />
    <rect x="28" y="17" width="8" height="37" fill="url(#giftRibbonGrad)" />
    <path d="M32 17 C24 6, 14 10, 21 17 Z" fill="#16a34a" />
    <path d="M32 17 C40 6, 50 10, 43 17 Z" fill="#22c55e" />
    <circle cx="48" cy="44" r="9" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
    <text x="48" y="48" textAnchor="middle" fontSize="11" fontWeight="800" fill="#a16207">
      ৳
    </text>
  </svg>
);

export const Wallet3D: React.FC<{className?: string; accent?: string}> = ({
  className = 'h-14 w-14',
  accent = '#16a34a',
}) => (
  <svg viewBox="0 0 64 64" className={className}>
    <rect x="6" y="14" width="46" height="36" rx="10" fill="#ffffff" />
    <rect x="10" y="18" width="38" height="28" rx="7" fill="#f1f5f9" />
    <path d="M12 14 L46 9 C49 9 51 11 51 14 L51 18 L12 18 Z" fill="#e2e8f0" />
    <rect x="34" y="26" width="22" height="13" rx="6.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
    <circle cx="41" cy="32.5" r="3" fill={accent} />
  </svg>
);

export const Trophy3D: React.FC<{className?: string}> = ({className = 'h-10 w-10'}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <defs>
      <linearGradient id="gold3d" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="60%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <path d="M14 10 H34 V21 C34 27 29 31 24 31 C19 31 14 27 14 21 Z" fill="url(#gold3d)" />
    <path d="M14 13 H8 C8 19 10 22 14 22" fill="none" stroke="#eab308" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M34 13 H40 C40 19 38 22 34 22" fill="none" stroke="#eab308" strokeWidth="2.8" strokeLinecap="round" />
    <rect x="21" y="30" width="6" height="7" fill="#d97706" />
    <rect x="15" y="36" width="18" height="5" rx="2" fill="#92400e" />
  </svg>
);

export const Bank3D: React.FC<{className?: string; color?: string}> = ({
  className = 'h-10 w-10',
  color = '#7c3aed',
}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <polygon points="24,6 42,16 6,16" fill={color} />
    <rect x="9" y="16" width="30" height="4" rx="1" fill={color} opacity="0.85" />
    <rect x="12" y="21" width="4.5" height="13" rx="1" fill={color} opacity="0.75" />
    <rect x="21.75" y="21" width="4.5" height="13" rx="1" fill={color} opacity="0.75" />
    <rect x="31.5" y="21" width="4.5" height="13" rx="1" fill={color} opacity="0.75" />
    <rect x="7" y="35" width="34" height="5" rx="2" fill={color} />
  </svg>
);

export const Piggy3D: React.FC<{className?: string}> = ({className = 'h-10 w-10'}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <ellipse cx="25" cy="26" rx="15" ry="11.5" fill="#a855f7" />
    <circle cx="39" cy="26" r="4" fill="#c084fc" />
    <rect x="14" y="35" width="4.5" height="6" rx="2" fill="#7e22ce" />
    <rect x="30" y="35" width="4.5" height="6" rx="2" fill="#7e22ce" />
    <path d="M16 17 L13 11 L20 15 Z" fill="#9333ea" />
    <rect x="21" y="16" width="8" height="2.5" rx="1" fill="#581c87" />
    <circle cx="34" cy="23" r="1.6" fill="#1e1b4b" />
    <circle cx="25" cy="11" r="4" fill="#fbbf24" stroke="#b45309" strokeWidth="1" />
  </svg>
);

export const Chart3D: React.FC<{className?: string}> = ({className = 'h-10 w-10'}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <rect x="9" y="27" width="6.5" height="13" rx="2" fill="#60a5fa" />
    <rect x="20" y="21" width="6.5" height="19" rx="2" fill="#3b82f6" />
    <rect x="31" y="14" width="6.5" height="26" rx="2" fill="#1d4ed8" />
    <path d="M8 21 L19 14 L27 17 L39 7" fill="none" stroke="#1e40af" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <polygon points="39,7 32,7 39,14" fill="#1e40af" />
  </svg>
);

export const Coins3D: React.FC<{className?: string}> = ({className = 'h-10 w-10'}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <ellipse cx="19" cy="35" rx="11" ry="4" fill="#b45309" />
    <ellipse cx="19" cy="32" rx="11" ry="4" fill="#f59e0b" />
    <ellipse cx="19" cy="27" rx="11" ry="4" fill="#fbbf24" />
    <ellipse cx="19" cy="22" rx="11" ry="4" fill="#fde047" />
    <ellipse cx="31" cy="37" rx="9" ry="3.5" fill="#d97706" />
    <ellipse cx="31" cy="33" rx="9" ry="3.5" fill="#fbbf24" />
    <ellipse cx="31" cy="29" rx="9" ry="3.5" fill="#fef08a" />
  </svg>
);

export const Shares3D: React.FC<{className?: string}> = ({className = 'h-10 w-10'}) => (
  <svg viewBox="0 0 48 48" className={className}>
    <line x1="14" y1="24" x2="32" y2="13" stroke="#ea580c" strokeWidth="3.5" strokeLinecap="round" />
    <line x1="14" y1="24" x2="32" y2="35" stroke="#ea580c" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="14" cy="24" r="6" fill="#fb923c" />
    <circle cx="33" cy="13" r="5.5" fill="#f97316" />
    <circle cx="33" cy="35" r="5.5" fill="#ea580c" />
  </svg>
);

export const House3D: React.FC<{className?: string}> = ({className = 'h-16 w-20'}) => (
  <svg viewBox="0 0 96 76" className={className}>
    <ellipse cx="48" cy="68" rx="38" ry="5" fill="#86efac" opacity="0.6" />
    <rect x="20" y="34" width="56" height="32" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
    <polygon points="12,36 48,10 84,36" fill="#ea580c" />
    <polygon points="17,36 48,14 79,36" fill="#f97316" />
    <rect x="41" y="45" width="14" height="21" rx="2" fill="#92400e" />
    <rect x="26" y="42" width="10" height="10" rx="1.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
    <rect x="60" y="42" width="10" height="10" rx="1.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="17" cy="57" r="7" fill="#16a34a" />
    <circle cx="79" cy="57" r="7" fill="#22c55e" />
  </svg>
);

export const Airplane3D: React.FC<{className?: string}> = ({className = 'h-14 w-20'}) => (
  <svg viewBox="0 0 96 64" className={className}>
    <path d="M12 40 L76 22 C84 20 90 23 86 28 L24 47 Z" fill="#e2e8f0" />
    <path d="M18 39 L74 22 C82 19 88 22 85 26 L22 44 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
    <polygon points="42,30 62,10 68,12 54,30" fill="#2563eb" />
    <polygon points="36,38 52,52 58,50 48,36" fill="#1d4ed8" />
    <polygon points="15,38 10,24 19,24 26,36" fill="#ef4444" />
    <circle cx="64" cy="27" r="1.5" fill="#3b82f6" />
    <circle cx="57" cy="29" r="1.5" fill="#3b82f6" />
    <circle cx="50" cy="31" r="1.5" fill="#3b82f6" />
  </svg>
);

export const Tiger3D: React.FC<{className?: string}> = ({className = 'h-20 w-20'}) => (
  <svg viewBox="0 0 96 96" className={className}>
    <ellipse cx="48" cy="86" rx="28" ry="6" fill="#d97706" opacity="0.2" />
    <ellipse cx="48" cy="64" rx="22" ry="20" fill="#f97316" />
    <ellipse cx="48" cy="67" rx="13" ry="14" fill="#fef3c7" />
    <circle cx="24" cy="30" r="9" fill="#ea580c" />
    <circle cx="72" cy="30" r="9" fill="#ea580c" />
    <circle cx="24" cy="30" r="5" fill="#fed7aa" />
    <circle cx="72" cy="30" r="5" fill="#fed7aa" />
    <circle cx="48" cy="38" r="24" fill="#fb923c" />
    <ellipse cx="48" cy="44" rx="15" ry="11" fill="#fffbeb" />
    <path d="M44 16 L48 24 L52 16" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
    <path d="M27 36 L34 38 M69 36 L62 38" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="38" cy="34" r="3.5" fill="#0f172a" />
    <circle cx="58" cy="34" r="3.5" fill="#0f172a" />
    <circle cx="39" cy="33" r="1.2" fill="#ffffff" />
    <circle cx="59" cy="33" r="1.2" fill="#ffffff" />
    <polygon points="45,41 51,41 48,45" fill="#f43f5e" />
    <path d="M43 47 Q48 51 53 47" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="34" cy="78" rx="8" ry="6" fill="#fb923c" />
    <ellipse cx="62" cy="78" rx="8" ry="6" fill="#fb923c" />
  </svg>
);

export const Robot3D: React.FC<{className?: string}> = ({className = 'h-20 w-20'}) => (
  <svg viewBox="0 0 96 96" className={className}>
    <ellipse cx="48" cy="86" rx="26" ry="5" fill="#3b82f6" opacity="0.2" />
    <line x1="48" y1="8" x2="48" y2="17" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
    <circle cx="48" cy="7" r="4" fill="#38bdf8" />
    <rect x="26" y="48" width="44" height="32" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    <circle cx="48" cy="64" r="7" fill="#3b82f6" opacity="0.2" />
    <circle cx="48" cy="64" r="4" fill="#2563eb" />
    <rect x="22" y="17" width="52" height="34" rx="16" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
    <rect x="29" y="24" width="38" height="20" rx="10" fill="#0f172a" />
    <circle cx="40" cy="34" r="4" fill="#38bdf8" />
    <circle cx="56" cy="34" r="4" fill="#38bdf8" />
    <path d="M44 39 Q48 42 52 39" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
    <rect x="14" y="54" width="10" height="20" rx="5" fill="#e2e8f0" />
    <rect x="72" y="54" width="10" height="20" rx="5" fill="#e2e8f0" />
  </svg>
);

export const CUSTOM_ICON_OPTIONS = [
  {key: 'wallet', label: 'Wallet'},
  {key: 'landmark', label: 'Bank'},
  {key: 'piggy', label: 'Savings'},
  {key: 'trending', label: 'Growth'},
  {key: 'coins', label: 'Coins'},
  {key: 'target', label: 'Goal'},
  {key: 'chart', label: 'Analytics'},
  {key: 'plane', label: 'Travel'},
  {key: 'briefcase', label: 'Portfolio'},
  {key: 'gem', label: 'Wealth'},
  {key: 'shield', label: 'Reserve'},
  {key: 'sparkles', label: 'AI'},
];

export const CardCustomIcon: React.FC<{iconKey?: string; className?: string}> = ({
  iconKey,
  className = 'h-5 w-5',
}) => {
  switch (iconKey) {
    case 'landmark':
      return <Landmark className={className} />;
    case 'piggy':
      return <PiggyBank className={className} />;
    case 'trending':
      return <TrendingUp className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'chart':
      return <BarChart3 className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'banknote':
      return <Banknote className={className} />;
    default:
      return <Wallet className={className} />;
  }
};
