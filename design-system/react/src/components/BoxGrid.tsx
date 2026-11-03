import * as React from 'react';
import { cx } from './icons';

export interface BoxGridProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Rows (lettered A, B, C…). 9 for a 9×9 cryo box, 8 for a 96-well layout. */
  rows: number;
  /** Columns (numbered 1, 2, 3…). */
  cols: number;
  /** Slot labels that hold something, e.g. ["A1", "A2", "B4"]. */
  filled?: string[];
  /** The slot the user searched for. It gets the found highlight. Only one per screen. */
  found?: string;
  /** Slots that can't be used (broken or reserved). */
  disabled?: string[];
  /** Box name shown above the grid, e.g. "Box 4". */
  title?: string;
  /** Small text at the top right, e.g. "56 / 81". */
  caption?: string;
  /** Show A–Z / 1–n headers. Default true. */
  showLabels?: boolean;
  /** Show the filled / empty / found legend. */
  showLegend?: boolean;
  /** Slot size in px. Default 28. */
  slotSize?: number;
  /** Makes slots clickable; receives the slot label. */
  onSlotClick?: (slot: string) => void;
}

const letter = (i: number) => String.fromCharCode(65 + i);

/** A freezer box seen from above: the main screen of LabFetch. Uses the logo's box colours in every theme. */
export function BoxGrid({ rows, cols, filled = [], found, disabled = [], title, caption, showLabels = true, showLegend, slotSize = 28,
  onSlotClick, className, ...rest }: BoxGridProps) {
  const f = new Set(filled), d = new Set(disabled);
  const tmpl = `${showLabels ? '16px ' : ''}repeat(${cols}, ${slotSize}px)`;
  const cells: React.ReactNode[] = [];
  if (showLabels) {
    cells.push(<span key="corner" />);
    for (let c = 0; c < cols; c++) cells.push(<span key={`h${c}`} className="lf-box__head">{c + 1}</span>);
  }
  for (let r = 0; r < rows; r++) {
    if (showLabels) cells.push(<span key={`r${r}`} className="lf-box__head">{letter(r)}</span>);
    for (let c = 0; c < cols; c++) {
      const id = `${letter(r)}${c + 1}`;
      const state = id === found ? 'found' : d.has(id) ? 'disabled' : f.has(id) ? 'filled' : 'empty';
      const cls = cx('lf-box__slot', state !== 'empty' && `lf-box__slot--${state}`);
      const label = `${id}: ${state === 'found' ? 'found' : state}`;
      cells.push(onSlotClick
        ? <button key={id} type="button" className={cls} aria-label={label} disabled={state === 'disabled'} onClick={() => onSlotClick(id)} />
        : <span key={id} className={cls} role="img" aria-label={label} />);
    }
  }
  return (
    <div className={cx('lf-box', className)} {...rest}>
      {(title || caption) && <div className="lf-box__title"><span className="lf-box__name">{title}</span>{caption && <span className="lf-box__caption">{caption}</span>}</div>}
      <div className="lf-box__grid" style={{ gridTemplateColumns: tmpl }}>{cells}</div>
      {showLegend && (
        <div className="lf-box__legend">
          <span><i style={{ background: 'var(--lf-box-slot)' }} />Filled</span>
          <span><i style={{ background: 'var(--lf-box-empty)' }} />Empty</span>
          <span><i style={{ background: 'var(--lf-found)' }} />Found</span>
        </div>
      )}
    </div>
  );
}
