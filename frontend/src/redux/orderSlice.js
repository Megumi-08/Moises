import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { selectAdminUserInfo } from './authSlice';

const parseJsonSafe = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: response.ok ? 'Invalid server response' : `Server error (${response.status})` };
  }
};

const initialState = {
  order: null,
  myOrders: [],
  orders: [],
  page: 1,
  pages: 1,
  loading: false,
  error: null,
};

export const getAdminOrders = createAsyncThunk(
  'orders/getAdminOrders',
  async (page = 1, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) {
        return rejectWithValue('Your session has expired. Please sign in again.');
      }
      const response = await fetch(`/api/orders?pageNumber=${page}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to fetch orders');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch orders');
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  'orders/updateOrderStatus',
  async ({ id, status }, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) {
        return rejectWithValue('Your session has expired. Please sign in again.');
      }
      const response = await fetch(`/api/orders/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify({ orderStatus: status }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to update status');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update status');
    }
  }
);

export const getMyOrders = createAsyncThunk(
  'orders/getMyOrders',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      if (!userInfo?.token) {
        return rejectWithValue('Please sign in to view your order history.');
      }
      const response = await fetch('/api/orders/myorders', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to fetch your orders');
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch your orders');
    }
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
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAdminOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAdminOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.orders = action.payload.orders || action.payload;
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not load orders';
      })
      .addCase(getMyOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.myOrders = action.payload;
      })
      .addCase(getMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not load your orders';
      });
  },
});

export const { setOrder, setMyOrders, clearOrders } = orderSlice.actions;
export default orderSlice.reducer;