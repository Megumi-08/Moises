import React from 'react';
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  // Check the browser's memory to see if a user is logged in
  const userInfo = localStorage.getItem('userInfo');

  if (!userInfo) {
    // If there is no VIP pass, teleport them straight to the Login page
    return <Navigate to="/login" replace />;
  }

  // If they are logged in, open the door and let them see the page
  return children;
}

export default ProtectedRoute;