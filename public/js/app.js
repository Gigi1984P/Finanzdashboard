import { html, mount } from 'lemonadejs';

// Dashboard View
const Dashboard = () => {
  const portfolios = { value: [] };
  const totalValue = { value: 0 };

  fetch('/api/dashboard')
    .then(r => r.json())
    .then(data => {
      portfolios.value = data.portfolios || [];
      totalValue.value = portfolios.value.reduce((sum, p) =>
        sum + (parseFloat(p.amount) * parseFloat(p.current_price || p.avg_price)), 0
      );
    });

  return html`
    <div class="dashboard-view">
      <div class="kpi-cards">
        <div class="kpi">
          <span class="kpi-label">Gesamtwert</span>
          <span class="kpi-value">€ ${() => totalValue.value.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</span>
        </div>
        <div class="kpi">
          <span class="kpi-label">Depots</span>
          <span class="kpi-value">${() => portfolios.value.length}</span>
        </div>
      </div>

      <div class="upload-zone" id="dropzone">
        <p>📄 Datei hierher ziehen (CSV, XLSX, ODS)</p>
        <p class="hint">TabularJS parsed lokal im Browser</p>
      </div>

      <div class="portfolio-table">
        <h2>Portfolios</h2>
        <table>
          <thead>
            <tr><th>Name</th><th>Symbol</th><th>Menge</th><th>Ø Kauf</th><th>Aktuell</th><th>Wert</th></tr>
          </thead>
          <tbody>
            ${() => portfolios.value.map(p => html`
              <tr>
                <td>${p.name}</td>
                <td>${p.symbol}</td>
                <td>${parseFloat(p.amount).toFixed(8)}</td>
                <td>${parseFloat(p.avg_price).toFixed(2)} ${p.currency}</td>
                <td>${parseFloat(p.current_price).toFixed(2)} ${p.currency}</td>
                <td>${(parseFloat(p.amount) * parseFloat(p.current_price)).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
              </tr>
            `)}
          </tbody>
        </table>
      </div>
    </div>
  `;
};

// Transactions View
const Transactions = () => {
  const txns = { value: [] };

  fetch('/api/dashboard')
    .then(r => r.json())
    .then(data => { txns.value = data.transactions || []; });

  return html`
    <div class="transactions-view">
      <h2>Transaktionen</h2>
      <table>
        <thead>
          <tr><th>Datum</th><th>Typ</th><th>Symbol</th><th>Menge</th><th>Kurs</th><th>Gesamt</th></tr>
        </thead>
        <tbody>
          ${() => txns.value.map(t => html`
            <tr>
              <td>${t.date}</td>
              <td>${t.type}</td>
              <td>${t.symbol}</td>
              <td>${parseFloat(t.amount).toFixed(8)}</td>
              <td>${parseFloat(t.price).toFixed(2)}</td>
              <td>${parseFloat(t.total).toFixed(2)}</td>
            </tr>
          `)}
        </tbody>
      </table>
    </div>
  `;
};

// App Shell
const App = () => {
  const view = { value: 'dashboard' };

  // Nav click handler
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-view]');
    if (link) {
      e.preventDefault();
      document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
      link.classList.add('active');
      view.value = link.getAttribute('data-view') || 'dashboard';
    }
  });

  return html`
    <div>
      ${() => {
        switch (view.value) {
          case 'transactions': return Transactions();
          case 'calendar': return html`<div class="calendar-view"><div id="calendarjs-root"></div></div>`;
          default: return Dashboard();
        }
      }}
    </div>
  `;
};

mount(App, document.getElementById('app'));

// Drag-and-drop upload with TabularJS
document.addEventListener('DOMContentLoaded', () => {
  const dropzone = document.getElementById('dropzone');
  if (!dropzone) return;

  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const { parse } = await import('tabularjs');
      const data = parse(ev.target.result, { type: file.name.split('.').pop() || 'csv' });
      await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, data })
      });
      alert(`${data.length} Zeilen importiert`);
    };
    reader.readAsArrayBuffer(file);
  });
});
