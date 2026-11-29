/* The Burial Shaft — voluntary reset of saved game progression.
 * Does not touch unrelated localStorage keys or physics/settings files.
 */
(() => {
  'use strict';
  const button = document.getElementById('reset-all-progress-button');
  if (!button) return;
  const keys = Object.freeze([
    'burial-shaft:tutorial-completions:v1',
    'burial-shaft:tutorial-delivery-results:v1',
    'burial-shaft:advanced-hoist:v1',
    'burial-shaft:integrated-hoist:v1',
  ]);

  button.addEventListener('click', () => {
    const confirmed = window.confirm(
      'Reset ALL chambers, including the Canopic Jar Hoist, to Available?\n\n' +
      'This permanently erases saved completions, delivery counts, ' +
      'best times and preservation scores in this browser. ' +
      'This cannot be undone.'
    );
    if (!confirmed) return;

    try {
      const storage = window.localStorage;
      keys.forEach(key => storage.removeItem(key));
    } catch (error) {
      window.alert('Progress could not be cleared. No reload was performed. Please check browser storage permissions.');
      console.error('Progress reset failed:', error);
      return;
    }
    // Reinitialize in-memory Set tracking and Level Select card state.
    window.location.reload();
  });
})();
