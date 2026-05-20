import { showToast } from './toast';

export default async function apiCall(fn, setLoading, setError) {
  try {
    setLoading(true);
    const res = await fn();
    return res.data;
  } catch (err) {
    const message = err.response?.data?.error || 'Something went wrong';
    setError(message);
    showToast(message, 'error');
    return null;
  } finally {
    setLoading(false);
  }
}
