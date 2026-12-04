"use client";

import React from "react";

export function Field({ label, children, hint, error }: { label: string; children: React.ReactNode; hint?: string; error?: string }) {
  return (
    <label className="d-block mb-3">
      <span className="form-label small fw-bold mb-1">{label}</span>
      {children}
      {hint && <span className="d-block text-muted mt-1" style={{ fontSize: 12 }}>{hint}</span>}
      {error && <span className="d-block text-danger mt-1" style={{ fontSize: 12 }}>{error}</span>}
    </label>
  );
}

export function SectionCard({ title, icon, children, actions }: { title: string; icon?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="card border-0 shadow-sm rounded-4 mb-4" style={{ border: "1px solid var(--border-color)" }}>
      <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center p-3 p-md-4">
        <h3 className="h6 fw-bold mb-0" style={{ color: "var(--brand-primary)" }}>
          {icon && <i className={`${icon} ms-2 text-muted`} />} {title}
        </h3>
        {actions}
      </div>
      <div className="card-body p-3 p-md-4">{children}</div>
    </div>
  );
}

export function EmptyState({ text, icon = "fa-inbox" }: { text: string; icon?: string }) {
  return (
    <div className="text-center text-muted py-5">
      <i className={`fa-solid ${icon} fs-2 mb-2 opacity-50`} />
      <p className="small mb-0">{text}</p>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="d-flex align-items-center gap-2 small fw-semibold mb-3" style={{ cursor: "pointer" }}>
      <input type="checkbox" className="form-check-input mt-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
