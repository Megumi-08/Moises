import { createSlice } from '@reduxjs/toolkit';

// 1. Check local storage when the app first loads
const cartItemsFromStorage = localStorage.getItem('cartItems')
  ? JSON.parse(localStorage.getItem('cartItems'))
  : [];

const initialState = {
  cartItems: cartItemsFromStorage, 
  cartTotalQuantity: 0,
  cartTotalAmount: 0,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action) {
      const itemIndex = state.cartItems.findIndex((item) => item._id === action.payload._id);
      
      // Look at the payload to see how many the user actually selected!
      const incomingQuantity = action.payload.cartQuantity || 1;

      if (itemIndex >= 0) {
        // Add the specific amount they chose, not just +1
        state.cartItems[itemIndex].cartQuantity += incomingQuantity;
      } else {
        // Push it to the cart with the exact quantity they chose
        const tempProduct = { ...action.payload, cartQuantity: incomingQuantity };
        state.cartItems.push(tempProduct);
      }
      
      // NEW: Save the updated cart to the browser's memory!
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },
    
    removeFromCart(state, action) {
      state.cartItems = state.cartItems.filter(
        (item) => item._id !== action.payload._id
      );
      // NEW: Save the updated cart to memory
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },
    
    decreaseCart(state, action) {
      const itemIndex = state.cartItems.findIndex((item) => item._id === action.payload._id);
      if (state.cartItems[itemIndex].cartQuantity > 1) {
        state.cartItems[itemIndex].cartQuantity -= 1;
      } else if (state.cartItems[itemIndex].cartQuantity === 1) {
        state.cartItems = state.cartItems.filter(
          (item) => item._id !== action.payload._id
        );
      }
      // NEW: Save the updated cart to memory
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },
    
    increaseCart(state, action) {
      const itemIndex = state.cartItems.findIndex((item) => item._id === action.payload._id);
      state.cartItems[itemIndex].cartQuantity += 1;
      // NEW: Save the updated cart to memory
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },

    // NEW: A handy function we'll use later to empty the cart after a successful checkout!
    clearCart(state) {
      state.cartItems = [];
      localStorage.removeItem('cartItems');
    }
  },
});

export const { addToCart, removeFromCart, decreaseCart, increaseCart, clearCart } = cartSlice.actions;

export default cartSlice.reducer;