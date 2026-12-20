import { createContext, useContext } from 'react';

export const SizeGuideContext = createContext({
  openSizeGuide: () => {},
  closeSizeGuide: () => {},
});

export function useSizeGuide() {
  return useContext(SizeGuideContext);
}
