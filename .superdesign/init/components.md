# Shared controls
Next.js 16, React 19, CSS modules, Tailwind 4, Phosphor icons.

## src/components/ui/button/button.module.css
```css
.button {
  display: inline-flex;
  min-height: 61px;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  font: inherit;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease,
    transform 150ms ease;
}

.fullWidth {
  width: 100%;
}

.primary {
  border: 1px solid var(--color-ink-navy);
  background: var(--color-ink-navy);
  color: #fff;
  font-size: 1.1rem;
  font-weight: 600;
}

.primary:hover:not(:disabled) {
  background: #0b2466;
  transform: translateY(-1px);
}

.outlined {
  border: 1px solid #b8bdca;
  background: transparent;
  color: var(--color-ink-navy);
  font-size: 1.07rem;
  font-weight: 500;
}

.outlined:hover:not(:disabled) {
  border-color: var(--color-ink-navy);
  background: #fbfbfd;
}

.button:disabled {
  cursor: not-allowed;
  opacity: 0.72;
}

.button[aria-busy="true"] {
  cursor: wait;
}

.icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}

@media (max-width: 800px) {
  .button {
    min-height: 51px;
    border-radius: 6px;
  }

  .primary,
  .outlined {
    font-size: 1rem;
  }
}

```

## src/components/ui/button/button.tsx
```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./button.module.css";

export type ButtonVariant = "primary" | "outlined";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isLoading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
};

export function Button({
  children,
  className,
  disabled,
  fullWidth = false,
  icon,
  isLoading = false,
  loadingLabel = "Loading…",
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  const classes = [
    styles.button,
    styles[variant],
    fullWidth ? styles.fullWidth : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...props}
      className={classes}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
    >
      {!isLoading && icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{isLoading ? loadingLabel : children}</span>
    </button>
  );
}

```

## src/components/ui/checkbox/checkbox.module.css
```css
.checkbox {
  display: inline-flex;
  align-items: center;
  gap: 13px;
  color: var(--color-ink-navy);
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
}

.input {
  width: 25px;
  height: 25px;
  flex: none;
  margin: 0;
  accent-color: var(--color-ink-navy);
  cursor: pointer;
}

@media (max-width: 800px) {
  .checkbox {
    gap: 12px;
    font-size: 0.9rem;
  }

  .input {
    width: 20px;
    height: 20px;
  }
}

```

## src/components/ui/checkbox/checkbox.tsx
```tsx
import type { InputHTMLAttributes } from "react";
import styles from "./checkbox.module.css";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "type"
> & {
  id: string;
  label: string;
};

export function Checkbox({ className, id, label, ...props }: CheckboxProps) {
  const inputClasses = [styles.input, className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <label className={styles.checkbox} htmlFor={id}>
      <input {...props} className={inputClasses} id={id} type="checkbox" />
      <span>{label}</span>
    </label>
  );
}

```

## src/components/ui/form-field/form-field.module.css
```css
.fieldGroup {
  display: grid;
  gap: 14px;
}

.fieldGroup label {
  color: var(--color-ink-navy);
  font-size: 0.96rem;
  font-weight: 600;
  line-height: 1.25;
}

.control {
  position: relative;
}

.input {
  width: 100%;
  height: 60px;
  box-sizing: border-box;
  border: 1px solid #c3c7d0;
  border-radius: 5px;
  background: transparent;
  color: var(--color-ink-navy);
  font: inherit;
  font-size: 1rem;
  padding: 0 18px;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.input::placeholder {
  color: #9099ae;
  opacity: 1;
}

.input:hover {
  border-color: #8992a6;
}

.input:focus {
  border-color: var(--color-ink-navy);
  box-shadow: 0 0 0 3px rgb(7 25 79 / 10%);
  outline: none;
}

.input[aria-invalid="true"] {
  border-color: var(--color-ink-crimson);
}

.inputWithTrailing {
  padding-right: 71px;
}

.trailing {
  position: absolute;
  top: 50%;
  right: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transform: translateY(-50%);
}

.error {
  margin: -4px 0 0;
  color: var(--color-ink-crimson);
  font-size: 0.78rem;
  line-height: 1.3;
}

@media (max-width: 800px) {
  .fieldGroup {
    gap: 8px;
  }

  .fieldGroup label {
    font-size: 0.9rem;
  }

  .input {
    height: 53px;
    border-radius: 6px;
    font-size: 0.95rem;
    padding-inline: 14px;
  }

  .inputWithTrailing {
    padding-right: 68px;
  }
}

```

## src/components/ui/form-field/form-field.tsx
```tsx
import type { InputHTMLAttributes, ReactNode } from "react";
import styles from "./form-field.module.css";

export type FormFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id"
> & {
  id: string;
  label: string;
  error?: string;
  trailing?: ReactNode;
};

export function FormField({
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  className,
  error,
  id,
  label,
  trailing,
  ...inputProps
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const descriptionIds = [describedBy, error ? errorId : undefined]
    .filter(Boolean)
    .join(" ");
  const inputClasses = [
    styles.input,
    trailing ? styles.inputWithTrailing : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.fieldGroup}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control}>
        <input
          {...inputProps}
          id={id}
          className={inputClasses}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={descriptionIds || undefined}
        />
        {trailing ? <div className={styles.trailing}>{trailing}</div> : null}
      </div>
      {error ? (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

```
