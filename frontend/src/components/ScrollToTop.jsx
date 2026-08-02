import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Whenever the pathname (URL) changes, snap the window to the top left (0, 0)
    window.scrollTo(0, 0);
  }, [pathname]);

  // This component doesn't render any visible UI, it just works in the background
  return null; 
}