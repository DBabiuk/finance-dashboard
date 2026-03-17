import authReducer, {
  logout,
  setTokens,
  clearError,
  login,
  register,
} from '../authSlice';

const mockUser = {
  id: 1,
  email: 'test@example.com',
  username: 'testuser',
  first_name: '',
  last_name: '',
};

const mockTokens = {
  access: 'access-token-abc',
  refresh: 'refresh-token-xyz',
};

const initialState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  error: null,
};

beforeEach(() => {
  localStorage.clear();
});

describe('authSlice — initial state', () => {
  it('returns correct initial state when localStorage is empty', () => {
    const state = authReducer(undefined, { type: '@@INIT' });
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });
});

describe('logout', () => {
  it('clears user and tokens from state', () => {
    const populated = {
      ...initialState,
      user: mockUser,
      accessToken: mockTokens.access,
      refreshToken: mockTokens.refresh,
    };
    const state = authReducer(populated, logout());
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
  });

  it('removes tokens from localStorage', () => {
    localStorage.setItem('accessToken', mockTokens.access);
    localStorage.setItem('refreshToken', mockTokens.refresh);
    localStorage.setItem('user', JSON.stringify(mockUser));

    authReducer(initialState, logout());

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});

describe('setTokens', () => {
  it('updates access and refresh tokens in state', () => {
    const state = authReducer(initialState, setTokens(mockTokens));
    expect(state.accessToken).toBe(mockTokens.access);
    expect(state.refreshToken).toBe(mockTokens.refresh);
  });

  it('persists tokens to localStorage', () => {
    authReducer(initialState, setTokens(mockTokens));
    expect(localStorage.getItem('accessToken')).toBe(mockTokens.access);
    expect(localStorage.getItem('refreshToken')).toBe(mockTokens.refresh);
  });
});

describe('clearError', () => {
  it('resets error to null', () => {
    const withError = { ...initialState, error: 'Something went wrong' };
    const state = authReducer(withError, clearError());
    expect(state.error).toBeNull();
  });
});

describe('login async thunk', () => {
  it('sets isLoading=true on pending', () => {
    const state = authReducer(initialState, { type: login.pending.type });
    expect(state.isLoading).toBe(true);
    expect(state.error).toBeNull();
  });

  it('sets user and tokens on fulfilled', () => {
    const payload = { ...mockTokens, user: mockUser };
    const state = authReducer(initialState, { type: login.fulfilled.type, payload });
    expect(state.isLoading).toBe(false);
    expect(state.user).toEqual(mockUser);
    expect(state.accessToken).toBe(mockTokens.access);
    expect(state.refreshToken).toBe(mockTokens.refresh);
  });

  it('sets error on rejected', () => {
    const state = authReducer(initialState, {
      type: login.rejected.type,
      payload: 'Invalid credentials',
    });
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe('Invalid credentials');
  });
});

describe('register async thunk', () => {
  it('sets isLoading=true on pending', () => {
    const state = authReducer(initialState, { type: register.pending.type });
    expect(state.isLoading).toBe(true);
  });

  it('sets user and tokens on fulfilled', () => {
    const payload = { ...mockTokens, user: mockUser };
    const state = authReducer(initialState, { type: register.fulfilled.type, payload });
    expect(state.user).toEqual(mockUser);
    expect(state.accessToken).toBe(mockTokens.access);
    expect(state.isLoading).toBe(false);
  });

  it('sets error message on rejected', () => {
    const state = authReducer(initialState, {
      type: register.rejected.type,
      payload: '{"email":["This field must be unique."]}',
    });
    expect(state.error).toBeTruthy();
    expect(state.isLoading).toBe(false);
  });
});
