import { ReactNode, CSSProperties } from 'react';

export type Glow = 'ember' | 'gold' | 'crimson' | 'arcane';

export default function Frame({
  children,
  glow = 'ember',
  hoverable = false,
  className = '',
  style,
}: {
  children: ReactNode;
  glow?: Glow;
  hoverable?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const cls = ['frame', `glow-${glow}`, hoverable ? 'hoverable' : '', className].filter(Boolean).join(' ');
  return (
    <div className={cls} style={style}>
      <div className="fc-tl"></div>
      <div className="fc-tr"></div>
      <div className="fc-bl"></div>
      <div className="fc-br"></div>
      {children}
    </div>
  );
}
