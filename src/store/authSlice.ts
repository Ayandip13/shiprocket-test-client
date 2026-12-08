import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SellerProfile, User } from '../types';

interface AuthState {
  token: string | null;
  user: User | null;
  seller: SellerProfile | null;
}

const storedUser = localStorage.getItem('bm_user');
const storedSeller = localStorage.getItem('bm_seller');

const initialState: AuthState = {
  token: localStorage.getItem('bm_token'),
  user: storedUser ? JSON.parse(storedUser) : null,
  seller: storedSeller ? JSON.parse(storedSeller) : null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ token: string; user: User; seller?: SellerProfile | null }>
    ) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.seller = action.payload.seller || null;
      localStorage.setItem('bm_token', action.payload.token);
      localStorage.setItem('bm_user', JSON.stringify(action.payload.user));
      if (action.payload.seller) {
        localStorage.setItem('bm_seller', JSON.stringify(action.payload.seller));
      } else {
        localStorage.removeItem('bm_seller');
      }
    },
    updateUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      localStorage.setItem('bm_user', JSON.stringify(action.payload));
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.seller = null;
      localStorage.removeItem('bm_token');
      localStorage.removeItem('bm_user');
      localStorage.removeItem('bm_seller');
    },
  },
});

export const { setCredentials, updateUser, logout } = authSlice.actions;
export default authSlice.reducer;

