import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAdminUserInfo } from '../redux/authSlice';

const AdminRoute = () => {
  const adminUser = useSelector((state) => selectAdminUserInfo(state.auth));

  return adminUser && adminUser.role === 'admin' && adminUser.token ? (
    <Outlet />
  ) : (
    <Navigate to="/" replace />
  );
};

export default AdminRoute;