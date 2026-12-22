import { lazy } from 'react';

/** Pages that load when somebody opens them. */
export const TermsPage = lazy(() =>
  import('./pages/legal.tsx').then((module) => ({ default: module.TermsPage }))
);
export const PrivacyPage = lazy(() =>
  import('./pages/legal.tsx').then((module) => ({
    default: module.PrivacyPage,
  }))
);
export const FeedbackPage = lazy(() =>
  import('./pages/feedback.tsx').then((module) => ({
    default: module.FeedbackPage,
  }))
);
export const BlocksPage = lazy(() =>
  import('./pages/blocks.tsx').then((module) => ({
    default: module.BlocksPage,
  }))
);
export const ComponentsPage = lazy(() =>
  import('./pages/components.tsx').then((module) => ({
    default: module.ComponentsPage,
  }))
);
export const ExamplePage = lazy(() =>
  import('./pages/examples.tsx').then((module) => ({
    default: module.ExamplePage,
  }))
);
export const ExamplesPage = lazy(() =>
  import('./pages/examples.tsx').then((module) => ({
    default: module.ExamplesPage,
  }))
);
export const PlaygroundPage = lazy(() =>
  import('./pages/playground.tsx').then((module) => ({
    default: module.PlaygroundPage,
  }))
);
export const NotFoundPage = lazy(() =>
  import('./pages/not-found.tsx').then((module) => ({
    default: module.NotFoundPage,
  }))
);
export const PricingPage = lazy(() =>
  import('./pages/pricing.tsx').then((module) => ({
    default: module.PricingPage,
  }))
);
export const ProPage = lazy(() =>
  import('./pages/pro.tsx').then((module) => ({ default: module.ProPage }))
);
export const LoginPage = lazy(() =>
  import('./pages/login.tsx').then((module) => ({
    default: module.LoginPage,
  }))
);
export const RegisterPage = lazy(() =>
  import('./pages/register.tsx').then((module) => ({
    default: module.RegisterPage,
  }))
);
export const ForgotPasswordPage = lazy(() =>
  import('./pages/forgot-password.tsx').then((module) => ({
    default: module.ForgotPasswordPage,
  }))
);
export const ResetPasswordPage = lazy(() =>
  import('./pages/reset-password.tsx').then((module) => ({
    default: module.ResetPasswordPage,
  }))
);
export const ConfirmEmailPage = lazy(() =>
  import('./pages/confirm-email.tsx').then((module) => ({
    default: module.ConfirmEmailPage,
  }))
);
export const AccountPage = lazy(() =>
  import('./pages/account.tsx').then((module) => ({
    default: module.AccountPage,
  }))
);
export const PurchasesPage = lazy(() =>
  import('./pages/purchases.tsx').then((module) => ({
    default: module.PurchasesPage,
  }))
);
export const CliPage = lazy(() =>
  import('./pages/cli.tsx').then((module) => ({
    default: module.CliPage,
  }))
);
export const AdminPage = lazy(() =>
  import('./pages/admin.tsx').then((module) => ({
    default: module.AdminPage,
  }))
);
export const ThemesPage = lazy(() =>
  import('./pages/themes.tsx').then((module) => ({
    default: module.ThemesPage,
  }))
);
