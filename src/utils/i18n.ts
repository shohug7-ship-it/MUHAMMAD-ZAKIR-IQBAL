import {AppLanguage} from '../types/wallet';

const DICT: Record<AppLanguage, Record<string, string>> = {
  en: {
    appName: 'FR Wallet Cloud',
    dashboard: 'Home Dashboard',
    france: 'France Finance',
    bangladesh: 'Bangladesh Wealth',
    incomes: 'Income Management',
    expenses: 'Expense Management',
    investments: 'Investment Portfolio',
    goals: 'Savings & Goals',
    excel: 'Excel Workspace',
    reports: 'Reports & Analytics',
    ai: 'AI Studio Copilot',
    calendar: 'Calendar & Reminders',
    notifications: 'Notifications',
    data: 'Data Management',
    settings: 'Settings',
    searchPlaceholder: 'Quick search or command (⌘K)...',
    syncLive: 'Synced',
    syncing: 'Syncing',
    offline: 'Offline',
    privacyMode: 'Privacy Blur',
    signIn: 'Sign in with Google',
    signOut: 'Sign Out',
    franceCurrencyNote: 'France Ledger (EUR €)',
    bangladeshCurrencyNote: 'Bangladesh Ledger (BDT ৳)',
    noDataYet: 'No records synced yet',
    addEntry: 'Add Entry',
  },
  bn: {
    appName: 'FR ওয়ালেট ক্লাউড',
    dashboard: 'হোম ড্যাশবোর্ড',
    france: 'ফ্রান্স ফাইন্যান্স',
    bangladesh: 'বাংলাদেশ বিনিয়োগ',
    incomes: 'আয় ব্যবস্থাপনা',
    expenses: 'ব্যয় ব্যবস্থাপনা',
    investments: 'ইনভেস্টমেন্ট পোর্টফোলিও',
    goals: 'সঞ্চয় ও লক্ষ্য',
    excel: 'এক্সেল ওয়ার্কস্পেস',
    reports: 'রিপোর্ট ও বিশ্লেষণ',
    ai: 'AI স্টুডিও কপাইলট',
    calendar: 'ক্যালেন্ডার ও রিমাইন্ডার',
    notifications: 'নোটিফিকেশন',
    data: 'ডেটা ম্যানেজমেন্ট',
    settings: 'সেটিংস',
    searchPlaceholder: 'দ্রুত খুঁজুন বা কমান্ড লিখুন (⌘K)...',
    syncLive: 'সিঙ্ক সম্পন্ন',
    syncing: 'সিঙ্ক হচ্ছে',
    offline: 'অফলাইন',
    privacyMode: 'প্রাইভেসি ব্লার',
    signIn: 'Google দিয়ে সাইন ইন করুন',
    signOut: 'সাইন আউট',
    franceCurrencyNote: 'ফ্রান্স হিসাব (EUR €)',
    bangladeshCurrencyNote: 'বাংলাদেশ হিসাব (BDT ৳)',
    noDataYet: 'এখনো কোনো রেকর্ড সিঙ্ক হয়নি',
    addEntry: 'নতুন যোগ করুন',
  },
  fr: {
    appName: 'FR Wallet Cloud',
    dashboard: 'Tableau de bord',
    france: 'Finances France',
    bangladesh: 'Patrimoine Bangladesh',
    incomes: 'Revenus',
    expenses: 'Dépenses',
    investments: 'Portefeuille',
    goals: 'Épargne & Objectifs',
    excel: 'Espace Excel',
    reports: 'Rapports & Analyses',
    ai: 'Studio IA Copilot',
    calendar: 'Calendrier & Rappels',
    notifications: 'Notifications',
    data: 'Gestion des données',
    settings: 'Paramètres',
    searchPlaceholder: 'Recherche rapide ou commande (⌘K)...',
    syncLive: 'Synchronisé',
    syncing: 'Synchro...',
    offline: 'Hors ligne',
    privacyMode: 'Flou confidentialité',
    signIn: 'Connexion Google',
    signOut: 'Déconnexion',
    franceCurrencyNote: 'Registre France (EUR €)',
    bangladeshCurrencyNote: 'Registre Bangladesh (BDT ৳)',
    noDataYet: 'Aucune donnée synchronisée',
    addEntry: 'Ajouter',
  },
};

export function t(lang: AppLanguage, key: string): string {
  return DICT[lang]?.[key] || DICT.en[key] || key;
}

export function formatEur(amount: number, privacyBlur = false): string {
  if (privacyBlur) return '€ ••••';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatBdt(amount: number, privacyBlur = false): string {
  if (privacyBlur) return '৳ ••••••';
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(amount) ? amount : 0));
  return `৳${formatted}`;
}

export function formatUsd(amount: number, privacyBlur = false): string {
  if (privacyBlur) return '$ ••••';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}
