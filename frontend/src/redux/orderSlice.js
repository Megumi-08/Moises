// 👉 1. Added createAsyncThunk here!
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const initialState = {
  order: null,    // Holds the single order they just placed
  myOrders: [],   // Holds the history of all their past orders
  
  // 👉 2. Added the Admin data buckets to the initial state!
  orders: [],     // Holds all orders for the Admin Dashboard
  page: 1,
  pages: 1,
  loading: false,
  error: null,
};

// ADMIN WORKER: Fetch all orders with Pagination
export const getAdminOrders = createAsyncThunk(
  'orders/getAdminOrders',
  async (page = 1, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/orders?pageNumber=${page}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch orders');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);


// 👉 ADMIN WORKER: Update Order Status (Processing, Shipped, Delivered)
export const updateOrderStatus = createAsyncThunk(
  'orders/updateOrderStatus',
  async ({ id, status }, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/orders/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        // 👉 THE FIX: We label it 'orderStatus' exactly as your database expects it!
        body: JSON.stringify({ orderStatus: status }), 
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update status');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// 👉 CUSTOMER WORKER: Fetch only the logged-in user's orders
export const getMyOrders = createAsyncThunk(
  'orders/getMyOrders',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/orders/myorders', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch your orders');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

const orderSlice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    setOrder: (state, action) => {
      state.order = action.payload;
    },
    setMyOrders: (state, action) => {
      state.myOrders = action.payload;
    },
    clearOrders: (state) => {
      state.order = null;
      state.myOrders = [];
    }
  },
  
  // 👉 3. Added the extraReducers right here below the standard reducers!
  extraReducers: (builder) => {
    builder
      // --- ADMIN GET ORDERS LIFECYCLE ---
      .addCase(getAdminOrders.pending, (state) => { 
        state.loading = true; 
      })
      .addCase(getAdminOrders.fulfilled, (state, action) => {
        state.loading = false;
        // Handles both paginated objects { orders: [], page, pages } and flat arrays
        state.orders = action.payload.orders || action.payload; 
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // --- CUSTOMER GET MY ORDERS LIFECYCLE ---
      .addCase(getMyOrders.pending, (state) => { 
        state.loading = true; 
      })
      .addCase(getMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.myOrders = action.payload; // Saves to the customer array!
      })
      .addCase(getMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setOrder, setMyOrders, clearOrders } = orderSlice.actions;
export default orderSlice.reducer;