import { initCharts } from './dashboard-charts.js';
import { initFunds } from './dashboard-funds.js';

document.addEventListener('DOMContentLoaded', function () {
  const root = document;
  initCharts(root);
  initFunds(root);
});
