import * as React from 'react';
import { cx } from './icons';
import { SampleId } from './SampleId';
import { LocationPath } from './LocationPath';

export interface ItemRowProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onClick'> {
  /** Item name as written on the tube, e.g. "pUC19-GFP". */
  name: string;
  /** Storage path, e.g. ["−80 #2", "Box 4", "B4"]. */
  location?: string[];
  /** Short ID shown on the right. */
  sampleId?: string;
  /** Extra line under the name, e.g. "Plasmid · 50 ng/µL · NK". */
  meta?: string;
  /** Usually a <StatusChip>. */
  status?: React.ReactNode;
  selected?: boolean;
  /** Makes the row a button. */
  onClick?: () => void;
}

/** One sample or reagent in a list or search results. Wrap several in <ItemList>. */
export function ItemRow({ name, location, sampleId, meta, status, selected, onClick, className, ...rest }: ItemRowProps) {
  const inner = (
    <>
      <div className="lf-item__main">
        <span className="lf-item__name">{name}</span>
        {location && <LocationPath segments={location} />}
        {meta && <span className="lf-item__meta">{meta}</span>}
      </div>
      {(sampleId || status) && (
        <div className="lf-item__side">
          {sampleId && <SampleId value={sampleId} />}
          {status}
        </div>
      )}
    </>
  );
  const cls = cx('lf-item', selected && 'lf-item--selected', className);
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-pressed={selected} {...(rest as React.HTMLAttributes<HTMLButtonElement>)}>{inner}</button>
  ) : (
    <div className={cls} {...rest}>{inner}</div>
  );
}

export interface ItemListProps extends React.HTMLAttributes<HTMLDivElement> { children?: React.ReactNode; }
/** Stacks ItemRows with consistent spacing. */
export function ItemList({ className, children, ...rest }: ItemListProps) {
  return <div role="list" className={cx('lf-list', className)} {...rest}>{React.Children.map(children, (c) => <div role="listitem">{c}</div>)}</div>;
}
