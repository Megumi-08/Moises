import { useCallback, useState } from 'react';
import SizeAndFitModal from '../components/SizeAndFitModal';
import { SizeGuideContext } from './useSizeGuide';

export function SizeGuideProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    initialTab: 'clothing',
    currentSize: 'M',
    productName: '',
    onApplySize: null,
    openKey: 0,
  });

  const openSizeGuide = useCallback((options = {}) => {
    setModalState((prev) => ({
      isOpen: true,
      initialTab: options.initialTab === 'beauty' ? 'beauty' : 'clothing',
      currentSize: options.currentSize || 'M',
      productName: options.productName || '',
      onApplySize: typeof options.onApplySize === 'function' ? options.onApplySize : null,
      openKey: prev.openKey + 1,
    }));
  }, []);

  const closeSizeGuide = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <SizeGuideContext.Provider value={{ openSizeGuide, closeSizeGuide }}>
      {children}
      <SizeAndFitModal
        key={modalState.openKey}
        isOpen={modalState.isOpen}
        onClose={closeSizeGuide}
        initialTab={modalState.initialTab}
        currentSize={modalState.currentSize}
        productName={modalState.productName}
        onApplySize={modalState.onApplySize}
      />
    </SizeGuideContext.Provider>
  );
}
