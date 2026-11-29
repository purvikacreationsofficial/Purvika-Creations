interface LogoProps {
  height?: number;
  variant?: 'full' | 'mark';
  className?: string;
  title?: string;
  tone?: 'light' | 'dark';
}

export function Logo({
  height = 32,
  variant = 'full',
  className = '',
  title = 'Purvika Creations',
}: LogoProps) {
  if (variant === 'mark') {
    return (
      <img
        src="/brand/Purvika_Creations_Navy_Monogram_Logo.png"
        alt={title}
        width={height}
        height={height}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/brand/Purvika_Creations_Navy_Monogram_Logo.png"
        alt=""
        width={height}
        height={height}
        className="rounded-full object-cover"
        aria-hidden="true"
      />
      <span className="whitespace-nowrap font-serif text-[1.1em] font-semibold tracking-[0.08em] text-text">
        Purvika <span className="font-normal">Creations</span>
      </span>
    </div>
  );
}

export default Logo;
