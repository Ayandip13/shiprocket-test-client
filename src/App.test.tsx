import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from './store';
import { StatusBadge } from './components/StatusBadge';
import { LoginPage } from './pages/LoginPage';

describe('Bookmart Logistics Lab Frontend Components', () => {
  it('renders normalized shipment status badge cleanly', () => {
    render(<StatusBadge status="PICKUP_SCHEDULED" />);
    expect(screen.getByText('PICKUP SCHEDULED')).toBeInTheDocument();
  });

  it('renders LoginPage with one-click demo credential buttons', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText('Sign in to Bookmart')).toBeInTheDocument();
    expect(screen.getByText(/Buyer \(Ananya - Naihati\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Seller 1 \(College St, Kolkata\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Admin \(Logistics Console\)/i)).toBeInTheDocument();
  });
});

