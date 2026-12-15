// Shared lightweight controller for TradingView's hosted chart widgets.
// No market-data keys or unsupported TradingView internals are used.
(() => {
  const TIMEFRAMES = { '15': '15', '60': '60', '240': '240', D: 'D', W: 'W', M: 'M' };
  const sections = Array.from(document.querySelectorAll('[data-chart-dashboard]'));
  if (!sections.length) return;

  for (const section of sections) {
    const cards = Array.from(section.querySelectorAll('[data-chart-card]'));
    const buttons = Array.from(section.querySelectorAll('[data-chart-interval]'));
    const filter = section.querySelector('[data-chart-filter]');
    let interval = section.getAttribute('data-default-interval') || 'D';
    const visible = new Set();
    const mounted = new Set();

    const onScreen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visible.add(entry.target);
          if (!mounted.has(entry.target) && !entry.target.hidden) render(entry.target);
        } else {
          visible.delete(entry.target);
        }
      }
    }, { rootMargin: '0px 0px', threshold: 0.05 });

    function render(card) {
      if (card.hidden || mounted.has(card)) return;
      const target = card.querySelector('[data-chart-host]');
      const symbol = card.dataset.symbol;
      if (!target || !symbol) return;
      mounted.add(card);
      target.replaceChildren();
      const wrapper = document.createElement('div');
      wrapper.className = 'tradingview-widget-container';
      wrapper.style.cssText = 'height:100%;width:100%';
      const widget = document.createElement('div');
      widget.className = 'tradingview-widget-container__widget';
      widget.style.cssText = 'height:100%;width:100%';
      wrapper.appendChild(widget);
      target.appendChild(wrapper);
      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
      script.async = true;
      script.textContent = JSON.stringify({
        autosize: true,
        symbol: symbol,
        interval: interval,
        timezone: 'Etc/UTC',
        theme: 'light',
        style: card.dataset.chartStyle === 'line' ? '2' : '1',
        locale: 'en',
        backgroundColor: '#ffffff',
        gridColor: 'rgba(16,32,51,0.05)',
        hide_top_toolbar: true,
        hide_side_toolbar: true,
        hide_legend: false,
        hide_volume: true,
        allow_symbol_change: false,
        withdateranges: false,
        calendar: false,
        details: false,
        hotlist: false,
        save_image: false,
        support_host: 'https://www.tradingview.com'
      });
      wrapper.appendChild(script);
    }

    // A fresh embed restores the widget's default chart view. The exact
    // vertical Auto mode remains inside TradingView's own iframe; users can
    // double-click its right-hand price scale if candles are clipped.
    function resetChart(card) {
      mounted.delete(card);
      render(card);
    }

    for (const button of section.querySelectorAll('[data-chart-reset]')) {
      button.addEventListener('click', () => {
        const card = button.closest('[data-chart-card]');
        if (card) resetChart(card);
      });
    }

    function changeInterval(value) {
      if (!TIMEFRAMES[value] || interval === value) return;
      interval = value;
      section.querySelectorAll('[data-chart-interval]').forEach((button) => {
        const selected = button.dataset.chartInterval === value;
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        button.classList.toggle('active', selected);
      });
      // The free iframe widget cannot be controlled directly. Recreate only
      // already-visible charts, and leave others lazy until scrolled into view.
      for (const card of cards) {
        mounted.delete(card);
        const host = card.querySelector('[data-chart-host]');
        if (host) {
          host.replaceChildren();
          const loading = document.createElement('p');
          loading.className = 'market-chart-loading';
          loading.textContent = 'Chart loading…';
          host.appendChild(loading);
        }
      }
      for (const card of visible) render(card);
    }

    for (const button of buttons) {
      button.addEventListener('click', () => changeInterval(button.dataset.chartInterval));
    }
    if (filter) {
      filter.addEventListener('input', () => {
        const query = filter.value.trim().toLowerCase();
        for (const card of cards) {
          card.hidden = !((card.dataset.chartSearch || '').toLowerCase().includes(query));
          if (!card.hidden && visible.has(card)) render(card);
        }
        for (const group of section.querySelectorAll('[data-chart-category]')) {
          group.hidden = !Array.from(group.querySelectorAll('[data-chart-card]')).some((card) => !card.hidden);
        }
      });
    }
    for (const card of cards) onScreen.observe(card);
  }
})();
