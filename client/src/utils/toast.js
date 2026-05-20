export function showToast(message, type = 'info') {
  window.dispatchEvent(new CustomEvent('ucat-toast', { detail: { message, type } }));
}
