import { EmptyState, Button } from '@labfetch/ui';

export const NoBoxes = () => (
  <div style={{ width: 560 }}>
    <EmptyState title="No boxes yet" description="Add a box, then paste a column from Excel to fill it." action={<Button variant="primary">Add your first box</Button>} />
  </div>
);
export const NoResults = () => (
  <div style={{ width: 420 }}>
    <EmptyState layout="stacked" title="Nothing called “pUC91”" description="Check the spelling, or search by ID or note." action={<Button>Clear search</Button>} />
  </div>
);
