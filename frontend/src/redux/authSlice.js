import { createSlice } from '@reduxjs/toolkit';

// 1. Check if a user's VIP pass is already saved in the browser's memory
const userInfoFromStorage = localStorage.getItem('userInfo')
  ? JSON.parse(localStorage.getItem('userInfo'))
  : null;

const initialState = {
  userInfo: userInfoFromStorage,
  adminSession: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // 2. When they successfully log in, save their data to Redux AND LocalStorage
    setCredentials: (state, action) => {
      state.userInfo = action.payload;
      localStorage.setItem('userInfo', JSON.stringify(action.payload));
    },
    // Temporary footer-gateway admin session held strictly in JS/Redux memory
    setAdminGatewaySession: (state, action) => {
      state.adminSession = action.payload || null;
    },
    clearAdminGatewaySession: (state) => {
      state.adminSession = null;
    },
    // 3. When they log out, destroy the data everywhere to keep them secure
    logout: (state) => {
      state.userInfo = null;
      state.adminSession = null;
      localStorage.removeItem('userInfo');
    },
  },
});

export const selectAdminUserInfo = (authState) =>
  (authState?.userInfo?.role === 'admin' ? authState.userInfo : null) ||
  authState?.adminSession ||
  null;

export const {
  setCredentials,
  setAdminGatewaySession,
  clearAdminGatewaySession,
  logout,
} = authSlice.actions;
export default authSlice.reducer;