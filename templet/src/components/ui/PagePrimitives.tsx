"use client";

import React from "react";
import Link from "next/link";

export function PageShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`auth-page ${className}`.trim()} dir="rtl">
      <div className="container auth-page-container">{children}</div>
    </section>
  );
}

export function PageHeader({
  eyebrow,
  eyebrowIcon,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow?: string;
  eyebrowIcon?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <header className="auth-page-header">
      <div className="auth-page-header-content">
        {eyebrow && (
          <span className="auth-eyebrow">
            {eyebrowIcon && <i className={`${eyebrowIcon} auth-eyebrow-icon`} aria-hidden="true" />}
            {eyebrow}
          </span>
        )}
        <h1 className="auth-page-title">{title}</h1>
        {description && <p className="auth-page-description">{description}</p>}
        {meta && <div className="auth-page-meta">{meta}</div>}
      </div>
      {actions && <div className="auth-page-actions">{actions}</div>}
    </header>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`auth-card ${className}`.trim()}>{children}</div>;
}

export function SectionHeading({
  title,
  description,
  icon,
  actions,
  as: Tag = "h2",
}: {
  title: string;
  description?: string;
  icon?: string;
  actions?: React.ReactNode;
  as?: "h2" | "h3";
}) {
  return (
    <div className="auth-section-heading">
      <div>
        <Tag className="auth-section-title">
          {icon && <i className={`${icon} auth-section-icon`} aria-hidden="true" />}
          {title}
        </Tag>
        {description && <p className="auth-section-description">{description}</p>}
      </div>
      {actions && <div className="auth-section-actions">{actions}</div>}
    </div>
  );
}

export function LoadingState({ message = "جارٍ تحميل البيانات..." }: { message?: string }) {
  return (
    <div className="auth-state auth-state-loading" role="status" aria-live="polite">
      <span className="auth-spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon = "fa-inbox",
  action,
}: {
  title: string;
  description?: string;
  icon?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="auth-state auth-state-empty">
      <span className="auth-state-icon"><i className={`fa-solid ${icon}`} aria-hidden="true" /></span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="auth-state-action">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "تعذر تحميل الصفحة",
  message,
  actionHref,
  actionLabel,
  onRetry,
}: {
  title?: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="auth-state auth-state-error" role="alert">
      <span className="auth-state-icon"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /></span>
      <h3>{title}</h3>
      <p>{message}</p>
      <div className="auth-state-actions">
        {onRetry && <button type="button" className="ui-btn ui-btn-primary" onClick={onRetry}>إعادة المحاولة</button>}
        {actionHref && actionLabel && <Link href={actionHref} className="ui-btn ui-btn-secondary">{actionLabel}</Link>}
      </div>
    </div>
  );
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <div className="auth-field-error" role="alert"><i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> {children}</div>;
}

