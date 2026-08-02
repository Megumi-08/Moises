import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 1. WORKER: Fetch all products
export const getAdminProducts = createAsyncThunk(
  'products/getAdminProducts',
  async (page = 1, { rejectWithValue }) => {
    try {
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products?pageNumber=${page}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch products');
      return data; 
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// 2. WORKER: Create a new product
export const createAdminProduct = createAsyncThunk(
  'products/createAdminProduct',
  async (productData, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`, 
        },
        body: JSON.stringify(productData), 
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to create product');
      return data; 
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// 3. WORKER: Update (Edit) an existing product
export const updateAdminProduct = createAsyncThunk(
  'products/updateAdminProduct',
  async ({ id, productData }, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify(productData),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update product');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// 4. WORKER: Delete a product
export const deleteAdminProduct = createAsyncThunk(
  'products/deleteAdminProduct',
  async (id, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to delete product');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// 👉 5. NEW WORKER: Submit a Product Review
export const createReview = createAsyncThunk(
  'products/createReview',
  async ({ productId, reviewData }, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify(reviewData),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to submit review');
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const productSlice = createSlice({
  name: 'products',
  initialState: {
    products: [],
    page: 1,      
    pages: 1,     
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAdminProducts.pending, (state) => { state.loading = true; })
      .addCase(getAdminProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload.products ? action.payload.products : action.payload;
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // 👉 Catch any backend errors from our new Review worker so React doesn't crash!
      .addCase(createReview.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export default productSlice.reducer;