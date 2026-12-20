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

export const getAdminProducts = createAsyncThunk(
  'products/getAdminProducts',
  async (page = 1, { rejectWithValue }) => {
    try {
      const response = await fetch(`/api/products?pageNumber=${page}`);
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to fetch products');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch products');
    }
  }
);

export const createAdminProduct = createAsyncThunk(
  'products/createAdminProduct',
  async (productData, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) return rejectWithValue('Authentication required.');
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify(productData),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to create product');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to create product');
    }
  }
);

export const updateAdminProduct = createAsyncThunk(
  'products/updateAdminProduct',
  async ({ id, productData }, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) return rejectWithValue('Authentication required.');
      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify(productData),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to update product');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update product');
    }
  }
);

export const deleteAdminProduct = createAsyncThunk(
  'products/deleteAdminProduct',
  async (id, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) return rejectWithValue('Authentication required.');
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to delete product');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete product');
    }
  }
);

export const createReview = createAsyncThunk(
  'products/createReview',
  async ({ productId, reviewData }, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      if (!userInfo?.token) return rejectWithValue('Please sign in to submit a review.');
      const response = await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify(reviewData),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to submit review');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to submit review');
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
      .addCase(getAdminProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAdminProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.products = action.payload.products ? action.payload.products : action.payload;
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not load products';
      })
      .addCase(createReview.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export default productSlice.reducer;