import adminUserReducer from './adminUserSlice';
import productReducer from './productSlice';
import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './cartSlice';
import wishlistReducer from './wishlistSlice'; 
import authReducer from './authSlice'; 
import orderReducer from './orderSlice'; // <-- 1. Import the new order Vault


export const store = configureStore({
  reducer: {
    cart: cartReducer,
    wishlist: wishlistReducer, 
    auth: authReducer, 
    order: orderReducer, // <-- 2. Add it to the main brain!
    products: productReducer, // <-- 3. Add the product reducer
    adminUsers: adminUserReducer, // <-- 4. Add the admin users reducer
  },
});