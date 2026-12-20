"use client";

import { useId, useState } from "react";
import "./jg-ui.css";

/** Checkbox: a real <input type="checkbox"> (keyboard, screen readers, forms), the check is drawn when ticked. */
export function JgCheckbox({ children, defaultChecked }: { children: React.ReactNode; defaultChecked?: boolean }) {
  return (
    <label className="jgx-check">
      <input type="checkbox" className="jgx-hidden-input" defaultChecked={defaultChecked} />
      <span className="jgx-check-box" aria-hidden>
        <svg viewBox="0 0 14 14">
          <path d="M2.5 7.4 5.6 10.4 11.5 3.6" />
        </svg>
      </span>
      <span>{children}</span>
    </label>
  );
}

/** Switch: a button with role="switch" and aria-checked, labelled by the text next to it. */
export function JgSwitch({ label, hint, defaultOn = false }: { label: string; hint?: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  const id = useId();
  return (
    <div className="jgx-switch-row">
      <div>
        <p id={`${id}-l`} className="font-heading text-[14px] font-semibold text-[var(--jg-navy)]">
          {label}
        </p>
        {hint && (
          <p id={`${id}-h`} className="mt-0.5 text-[13.5px] text-[var(--jg-anthracite)]">
            {hint}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-l`}
        aria-describedby={hint ? `${id}-h` : undefined}
        className="jgx-switch"
        onClick={() => setOn((v) => !v)}
      >
        <span className="jgx-switch-knob" />
      </button>
    </div>
  );
}

/** Offer selector: three real radio buttons in a group; the navy highlight slides to the chosen one. */
export function JgOfferSelector({ legend, options }: { legend: string; options: [string, string, string] }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-3 font-heading text-[12px] font-semibold tracking-[0.16em] text-[var(--jg-navy)] uppercase">{legend}</legend>
      <div className="jgx-seg">
        <span className="jgx-seg-ind" aria-hidden />
        {options.map((o, i) => (
          <label key={o}>
            <input type="radio" name={name} value={String(i + 1)} defaultChecked={i === 0} className="jgx-hidden-input" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Text field: the label sits in the field and moves up into the border when typing. */
export function JgField({ label, type = "text", hint, autoComplete }: { label: string; type?: string; hint?: string; autoComplete?: string }) {
  const id = useId();
  return (
    <div>
      <div className="jgx-field">
        <input id={id} type={type} placeholder=" " autoComplete={autoComplete} aria-describedby={hint ? `${id}-h` : undefined} />
        <label htmlFor={id}>{label}</label>
      </div>
      {hint && (
        <p id={`${id}-h`} className="jgx-field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Loaders: role="status" with a text for screen readers; the animation itself is decorative. */
export function JgLoader({ kind, label }: { kind: "dots" | "line" | "ring"; label: string }) {
  return (
    <div role="status" className="inline-flex items-center">
      {kind === "dots" && (
        <span className="jgx-dots" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      )}
      {kind === "line" && <span className="jgx-line" aria-hidden />}
      {kind === "ring" && <span className="jgx-ring" aria-hidden />}
      <span className="jgx-hidden-input">{label}</span>
    </div>
  );
}

/** Button with a tooltip: shown on hover and on keyboard focus, linked with aria-describedby. */
export function JgTooltipButton({ text, children }: { text: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <span className="jgx-tip">
      <button type="button" aria-describedby={id} className="inline-flex items-center gap-2 rounded-sm border border-[var(--jg-light-gray)] bg-white px-4 py-2 text-[14px] text-[var(--jg-navy)]">
        {children}
      </button>
      <span id={id} role="tooltip">
        {text}
      </span>
    </span>
  );
}

/** Login card preview (navy + gold). Nothing is sent: the button only shows the style. */
export function JgLoginPreview() {
  const id = useId();
  return (
    <form className="jgx-login" onSubmit={(e) => e.preventDefault()} aria-label="Aperçu de la carte de connexion">
      <p className="font-heading text-[11px] font-semibold tracking-[0.24em] text-[var(--jg-gold)] uppercase">Espace coach</p>
      <p className="mt-3 font-heading text-[26px] leading-tight font-light text-[var(--jg-ivory)]">Bon retour, Jérémy</p>
      <div className="jgx-under">
        <label htmlFor={`${id}-e`}>Adresse e-mail</label>
        <input id={`${id}-e`} type="email" autoComplete="off" />
      </div>
      <div className="jgx-under">
        <label htmlFor={`${id}-p`}>Mot de passe</label>
        <input id={`${id}-p`} type="password" autoComplete="off" />
      </div>
      <button type="submit" className="jgx-btn jgx-btn-press mt-8 w-full">
        Se connecter
      </button>
    </form>
  );
}
