import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// ADMIN WORKER: Fetch all users (Now with pagination support!)
export const getAdminUsers = createAsyncThunk(
  'adminUsers/getAdminUsers',
  async (page = 1, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/users?pageNumber=${page}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch users');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

// ADMIN WORKER: Delete a user
export const deleteAdminUser = createAsyncThunk(
  'adminUsers/deleteAdminUser',
  async (id, { getState, rejectWithValue }) => {
    try {
      const { auth: { userInfo } } = getState();
      const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to delete user');
      return data;
    } catch (error) { return rejectWithValue(error.message); }
  }
);

const adminUserSlice = createSlice({
  name: 'adminUsers',
  initialState: {
    users: [],
    page: 1,      // 👉 Added page tracking
    pages: 1,     // 👉 Added total pages tracking
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAdminUsers.pending, (state) => { state.loading = true; })
      .addCase(getAdminUsers.fulfilled, (state, action) => {
        state.loading = false;
        // 👉 THE FIX: Safely unpacks the array out of the object!
        state.users = action.payload.users ? action.payload.users : action.payload; 
        state.page = action.payload.page || 1;
        state.pages = action.payload.pages || 1;
      })
      .addCase(getAdminUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default adminUserSlice.reducer;