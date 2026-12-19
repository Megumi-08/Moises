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

export const getAdminUsers = createAsyncThunk(
  'adminUsers/getAdminUsers',
  async (page = 1, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) {
        return rejectWithValue('Your session has expired. Please sign in again.');
      }
      const response = await fetch(`/api/users?pageNumber=${page}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to fetch users');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch users');
    }
  }
);

export const deleteAdminUser = createAsyncThunk(
  'adminUsers/deleteAdminUser',
  async (id, { getState, rejectWithValue }) => {
    try {
      const userInfo = selectAdminUserInfo(getState().auth);
      if (!userInfo?.token) {
        return rejectWithValue('Your session has expired. Please sign in again.');
      }
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) throw new Error(data.message || 'Failed to delete user');
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete user');
    }
  }
);

const adminUserSlice = createSlice({
  name: 'adminUsers',
  initialState: {
    users: [],
    page: 1,
    pages: 1,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAdminUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAdminUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.users = action.payload.users ? action.payload.users : action.payload;
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not load users';
      });
  },
});

export default adminUserSlice.reducer;