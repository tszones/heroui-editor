import { lazy } from 'react';
import { loadPart } from './lib/stale-build.ts';

/** Pages that load when somebody opens them. */
export const LandingPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/landing.tsx'))).LandingPage,
}));
export const TermsPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/legal.tsx'))).TermsPage,
}));
export const PrivacyPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/legal.tsx'))).PrivacyPage,
}));
export const FeedbackPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/feedback.tsx'))).FeedbackPage,
}));
export const DocsPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/docs.tsx'))).DocsPage,
}));
export const BlocksPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/blocks.tsx'))).BlocksPage,
}));
export const ComponentsPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/components.tsx')))
    .ComponentsPage,
}));
export const TemplatesPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/templates.tsx')))
    .TemplatesPage,
}));
export const ExamplePage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/examples.tsx'))).ExamplePage,
}));
export const ExamplesPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/examples.tsx'))).ExamplesPage,
}));
export const PlaygroundPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/playground.tsx')))
    .PlaygroundPage,
}));
export const NotFoundPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/not-found.tsx'))).NotFoundPage,
}));
export const PricingPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/pricing.tsx'))).PricingPage,
}));
export const ProPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/pro.tsx'))).ProPage,
}));
export const LoginPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/login.tsx'))).LoginPage,
}));
export const RegisterPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/register.tsx'))).RegisterPage,
}));
export const ForgotPasswordPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/forgot-password.tsx')))
    .ForgotPasswordPage,
}));
export const ResetPasswordPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/reset-password.tsx')))
    .ResetPasswordPage,
}));
export const ConfirmEmailPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/confirm-email.tsx')))
    .ConfirmEmailPage,
}));
export const AccountPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/account.tsx'))).AccountPage,
}));
export const PurchasesPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/purchases.tsx')))
    .PurchasesPage,
}));
export const BuyPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/buy.tsx'))).BuyPage,
}));
export const CliPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/cli.tsx'))).CliPage,
}));
export const AdminPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/admin.tsx'))).AdminPage,
}));
export const WordToMarkdownPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/word-to-markdown.tsx')))
    .WordToMarkdownPage,
}));
export const ThemesPage = lazy(async () => ({
  default: (await loadPart(() => import('./pages/themes.tsx'))).ThemesPage,
}));
