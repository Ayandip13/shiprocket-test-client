import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface UiState {
  toasts: ToastItem[];
  cartCount: number;
}

const initialState: UiState = {
  toasts: [],
  cartCount: 0,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    addToast(state, action: PayloadAction<{ type: ToastItem['type']; message: string }>) {
      state.toasts.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: action.payload.type,
        message: action.payload.message,
      });
    },
    removeToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    setCartCount(state, action: PayloadAction<number>) {
      state.cartCount = action.payload;
    },
  },
});

export const { addToast, removeToast, setCartCount } = uiSlice.actions;
export default uiSlice.reducer;

