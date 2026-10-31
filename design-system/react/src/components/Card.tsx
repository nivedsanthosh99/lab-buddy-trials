import * as React from 'react';
import { cx } from './icons';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Buttons shown at the top right of the card. */
  actions?: React.ReactNode;
  /** Remove inner padding, e.g. for full-bleed lists. */
  flush?: boolean;
  children?: React.ReactNode;
}

/** A surface for grouping content: a freezer, a box, a form section. */
export function Card({ title, subtitle, actions, flush, className, children, ...rest }: CardProps) {
  return (
    <section className={cx('lf-card', flush && 'lf-card--flush', className)} {...rest}>
      {(title || actions) && (
        <div className="lf-card__head">
          <div>
            {title && <h3 className="lf-card__title">{title}</h3>}
            {subtitle && <p className="lf-card__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="lf-card__actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
