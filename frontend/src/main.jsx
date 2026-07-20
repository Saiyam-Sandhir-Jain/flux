import React from 'react';
import ReactDOM from 'react-dom/client';
// Imported here, before index.css, so the app's own overrides below (in
// particular .react-flow__handle's size/color, calibrated to sit exactly
// centered on a node's border) load after and win the cascade. Both files
// define the same class names; import order decides which wins on a tie,
// and this one needs to lose. Previously imported from ui.js instead,
// which (via the module graph) loaded after index.css and silently won,
// making every handle render at React Flow's default 6px/circular look
// instead of this app's 8px chip, and 2px off the border's true center,
// most visible on nodes whose card uses a fractional 1.5px border.
import 'reactflow/dist/style.css';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
