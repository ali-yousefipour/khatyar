import React from 'react';
import ActivityIndicator from './components/PulseLoadingIndicator';
import { afterUiReady } from './androidCompat';

// Keep route identities stable; evaluate optional modules only after the first
// loading frame and the navigation interaction, not during application startup.
export function lazyScreen(load) {
  let Component;
  return function DeferredScreen(props) {
    const [ready, setReady] = React.useState(() => Component);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
      if (Component) { setReady(() => Component); return; }
      return afterUiReady(() => {
        try { Component = load(); setReady(() => Component); }
        catch (failure) { setError(failure); }
      }, 0);
    }, []);
    if (error) throw error;
    return ready ? React.createElement(ready, props) : React.createElement(ActivityIndicator, {
      fullScreen: true, message: 'در حال آماده‌سازی این بخش…',
    });
  };
}
