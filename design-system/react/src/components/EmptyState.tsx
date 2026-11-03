import * as React from 'react';
import { cx } from './icons';
import { ART } from './art';

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  /** One sentence on what to do next. */
  description?: string;
  /** Usually one primary <Button>. */
  action?: React.ReactNode;
  /** `row` puts the illustration beside the text; `stacked` centres it above. */
  layout?: 'row' | 'stacked';
  /** Show the Pop-up Box illustration. Default true. */
  illustration?: boolean;
}

/** Shown when a list, box or search is empty. One sentence, one action, the Pop-up Box labrador. */
export function EmptyState({ title, description, action, layout = 'row', illustration = true, className, ...rest }: EmptyStateProps) {
  return (
    <div className={cx('lf-empty', layout === 'stacked' && 'lf-empty--stacked', className)} {...rest}>
      {illustration && <svg className="lf-empty__art" viewBox="0 0 120 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART.emptyBox }} />}
      <div>
        <p className="lf-empty__title">{title}</p>
        {description && <p className="lf-empty__text">{description}</p>}
        {action}
      </div>
    </div>
  );
}
