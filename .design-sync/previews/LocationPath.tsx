import { LocationPath } from '@labfetch/ui';

export const FullPath = () => <LocationPath segments={['−80 #2', 'Rack B', 'Box 4', 'B4']} />;
export const WithoutRack = () => <LocationPath segments={['Fridge 1', 'Shelf 2', 'Antibody box', 'C7']} />;
export const Shelf = () => <LocationPath segments={['Chemical cabinet', 'Shelf 3']} />;
