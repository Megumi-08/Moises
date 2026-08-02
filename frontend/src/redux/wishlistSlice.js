import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 1. ASYNC THUNK: Fetch the cloud wishlist from MongoDB
export const getCloudWishlist = createAsyncThunk(
  'wishlist/getCloudWishlist',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/wishlist', {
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
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/wishlist/${product._id}`, {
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
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/wishlist/${product._id}`, {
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
  },
  reducers: {
    clearLocalWishlist: (state) => {
      state.wishlistItems = [];
    }
  },
  extraReducers: (builder) => {
    builder
      // Handle fetching data on page load
      .addCase(getCloudWishlist.pending, (state) => { state.loading = true; })
      .addCase(getCloudWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.wishlistItems = action.payload;
      })
      .addCase(getCloudWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // When we add or remove an item, MongoDB sends back the perfectly updated array!
      .addCase(addToCloudWishlist.fulfilled, (state, action) => {
        state.wishlistItems = action.payload;
      })
      .addCase(removeFromCloudWishlist.fulfilled, (state, action) => {
        state.wishlistItems = action.payload;
      });
  },
});

export const { clearLocalWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;