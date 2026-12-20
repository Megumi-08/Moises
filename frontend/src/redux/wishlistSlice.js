import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 1. ASYNC THUNK: Fetch the cloud wishlist from MongoDB
export const getCloudWishlist = createAsyncThunk(
  'wishlist/getCloudWishlist',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch('/api/wishlist', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      
      return data.products || []; // The populated array of products!
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// 2. ASYNC THUNK: Add to cloud wishlist
export const addToCloudWishlist = createAsyncThunk(
  'wishlist/addToCloudWishlist',
  async (product, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`/api/wishlist/${product._id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      
      return data.products; // Returns the newly updated list
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// 3. ASYNC THUNK: Remove from cloud wishlist
export const removeFromCloudWishlist = createAsyncThunk(
  'wishlist/removeFromCloudWishlist',
  async (product, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`/api/wishlist/${product._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      
      return data.products;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    wishlistItems: [],
    loading: false,
    error: null,
    pendingSnapshots: {},
  },
  reducers: {
    clearLocalWishlist: (state) => {
      state.wishlistItems = [];
      state.pendingSnapshots = {};
    },
  },
  extraReducers: (builder) => {
    builder
      // Handle fetching data on page load
      .addCase(getCloudWishlist.pending, (state) => {
        state.loading = true;
      })
      .addCase(getCloudWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.wishlistItems = action.payload;
      })
      .addCase(getCloudWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Optimistic toggle so heart UI + burst animate instantaneously on click
      .addCase(addToCloudWishlist.pending, (state, action) => {
        const product = action.meta.arg;
        state.pendingSnapshots[action.meta.requestId] = [...state.wishlistItems];
        if (product?._id && !state.wishlistItems.some((i) => String(i._id) === String(product._id))) {
          state.wishlistItems.unshift(product);
        }
      })
      .addCase(addToCloudWishlist.fulfilled, (state, action) => {
        delete state.pendingSnapshots[action.meta.requestId];
        state.wishlistItems = action.payload;
      })
      .addCase(addToCloudWishlist.rejected, (state, action) => {
        const snap = state.pendingSnapshots[action.meta.requestId];
        if (snap) {
          state.wishlistItems = snap;
        }
        delete state.pendingSnapshots[action.meta.requestId];
        state.error = action.payload;
      })
      .addCase(removeFromCloudWishlist.pending, (state, action) => {
        const product = action.meta.arg;
        state.pendingSnapshots[action.meta.requestId] = [...state.wishlistItems];
        if (product?._id) {
          state.wishlistItems = state.wishlistItems.filter(
            (i) => String(i._id) !== String(product._id)
          );
        }
      })
      .addCase(removeFromCloudWishlist.fulfilled, (state, action) => {
        delete state.pendingSnapshots[action.meta.requestId];
        state.wishlistItems = action.payload;
      })
      .addCase(removeFromCloudWishlist.rejected, (state, action) => {
        const snap = state.pendingSnapshots[action.meta.requestId];
        if (snap) {
          state.wishlistItems = snap;
        }
        delete state.pendingSnapshots[action.meta.requestId];
        state.error = action.payload;
      });
  },
});

export const { clearLocalWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;