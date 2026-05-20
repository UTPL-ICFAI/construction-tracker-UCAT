import React, { createContext, useContext, useReducer, useEffect } from 'react';
import api from '../api/axiosInstance';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: localStorage.getItem('ucat_token'),
  loading: true
};

function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      localStorage.setItem('ucat_token', action.payload.token);
      localStorage.setItem('ucat_refresh_token', action.payload.refreshToken);
      return { ...state, user: action.payload.user, token: action.payload.token, loading: false };
    case 'LOGOUT':
      localStorage.clear();
      return { user: null, token: null, loading: false };
    case 'SET_USER':
      return { ...state, user: action.payload, loading: false };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    if (state.token) {
      api
        .get('/auth/me')
        .then((res) => dispatch({ type: 'SET_USER', payload: res.data.data.user }))
        .catch(() => dispatch({ type: 'LOGOUT' }));
    } else {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.token]);

  return <AuthContext.Provider value={{ ...state, dispatch }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
