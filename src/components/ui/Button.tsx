interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center rounded-sm border px-4 py-2 text-sm font-medium transition-[transform,opacity,border-color,background-color] duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:opacity-50 motion-reduce:transition-none';
  const styles =
    variant === 'primary'
      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] active:scale-[0.98]'
      : variant === 'secondary'
        ? 'border-[var(--secondary)] bg-transparent text-[var(--text)] hover:bg-[var(--surface)]'
        : 'border-transparent bg-transparent text-[var(--accent)] hover:bg-[var(--surface)]';
  return <button type="button" className={`${base} ${styles} ${className}`} {...props} />;
}