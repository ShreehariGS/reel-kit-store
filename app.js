(function () {
  const cfg = window.STORE_CONFIG || {};

  // ---- Live Offer Countdown (persisted in sessionStorage so timer stays consistent across pages) ----
  const END_KEY = 'bujjiexplains_offer_end_v1';
  let endTime = Number(sessionStorage.getItem(END_KEY));
  if (!endTime || endTime <= Date.now()) {
    endTime = Date.now() + ((cfg.offerSecondsRemaining || 66328) * 1000);
    sessionStorage.setItem(END_KEY, String(endTime));
  }

  function pad2(n) {
    return String(Math.max(0, n)).padStart(2, '0');
  }

  function updateClocks() {
    const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
    const hrs = Math.floor(remaining / 3600);
    const mins = Math.floor((remaining % 3600) / 60);
    const secs = remaining % 60;

    document.querySelectorAll('[data-clock]').forEach((clock) => {
      const hEl = clock.querySelector('[data-h]');
      const mEl = clock.querySelector('[data-m]');
      const sEl = clock.querySelector('[data-s]');
      if (hEl) hEl.textContent = pad2(hrs);
      if (mEl) mEl.textContent = pad2(mins);
      if (sEl) sEl.textContent = pad2(secs);
    });
  }
  updateClocks();
  setInterval(updateClocks, 1000);

  // ---- Fanned 3-Card Video Deck ----
  const deck = document.querySelector('[data-deck]');
  if (deck) {
    const slides = Array.from(deck.querySelectorAll('.slide'));
    const dots = Array.from(document.querySelectorAll('[data-deck-dot]'));
    const capEl = document.querySelector('b[data-cap]');
    const holdBtn = document.querySelector('[data-hold]');
    const soundBtn = document.querySelector('[data-sound]');

    let active = 0;
    let paused = false;
    let soundOn = false;
    let timer = null;

    function getActiveVideo() {
      return slides[active] ? slides[active].querySelector('[data-deck-video]') : null;
    }

    function applyDeck() {
      const n = slides.length;
      slides.forEach((slide, i) => {
        const offset = (i - active + n) % n;
        const vid = slide.querySelector('[data-deck-video]');
        if (offset === 0) {
          slide.dataset.at = 'mid';
          slide.classList.toggle('is-playing', !paused);
          slide.setAttribute('aria-current', 'true');
          if (vid) {
            vid.muted = !soundOn;
            if (!paused) vid.play().catch(() => {});
            else vid.pause();
          }
        } else {
          slide.dataset.at = offset === n - 1 ? 'left' : 'right';
          slide.classList.remove('is-playing');
          slide.removeAttribute('aria-current');
          if (vid) {
            vid.muted = true;
            vid.pause();
          }
        }
      });

      if (soundBtn) {
        const hasVid = Boolean(getActiveVideo());
        soundBtn.hidden = !hasVid;
        if (!hasVid) {
          soundOn = false;
          soundBtn.textContent = 'Tap for sound';
        }
      }

      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === active);
      });

      if (capEl && slides[active]) {
        capEl.textContent = slides[active].dataset.cap || '';
      }
    }

    function startTimer() {
      stopTimer();
      const delay = getActiveVideo() ? 12000 : 4500;
      if (!paused && !soundOn) {
        timer = setInterval(() => {
          active = (active + 1) % slides.length;
          applyDeck();
        }, delay);
      }
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    slides.forEach((slide, i) => {
      slide.addEventListener('click', (e) => {
        if (e.target.closest('.deck-buttons')) return;
        if (i === active) {
          openReelModal(slide.dataset.reelId);
        } else {
          active = i;
          applyDeck();
          startTimer();
        }
      });
    });

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        active = i;
        applyDeck();
        startTimer();
      });
    });

    if (holdBtn) {
      holdBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        paused = !paused;
        holdBtn.textContent = paused ? 'Play' : 'Pause';
        applyDeck();
        if (paused) stopTimer(); else startTimer();
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        soundOn = !soundOn;
        soundBtn.textContent = soundOn ? 'Mute' : 'Tap for sound';
        if (soundOn) {
          paused = false;
          if (holdBtn) holdBtn.textContent = 'Pause';
          stopTimer();
        } else {
          startTimer();
        }
        applyDeck();
      });
    }

    applyDeck();
    startTimer();
  }

  // ---- Reel Preview Modal ----
  const reelModal = document.getElementById('reel-modal');
  function openReelModal(reelId) {
    if (!reelModal || !cfg.reels) return;
    const item = cfg.reels.find((r) => r.id === reelId);
    if (!item) return;

    document.querySelectorAll('[data-deck-video]').forEach((v) => v.pause());

    const rmVideo = reelModal.querySelector('[data-rm-video]');
    const rmImg = reelModal.querySelector('[data-rm-img]');
    const rmSubWrap = reelModal.querySelector('[data-rm-sub-wrap]');

    if (item.video && rmVideo) {
      rmImg.hidden = true;
      if (rmSubWrap) rmSubWrap.hidden = true;
      rmVideo.hidden = false;
      rmVideo.poster = item.image || '';
      if (rmVideo.getAttribute('src') !== item.video) {
        rmVideo.setAttribute('src', item.video);
      }
      rmVideo.currentTime = 0;
      rmVideo.play().catch(() => {});
    } else {
      if (rmVideo) {
        rmVideo.pause();
        rmVideo.hidden = true;
      }
      rmImg.hidden = false;
      rmImg.src = item.image;
      rmImg.alt = item.title;
      if (rmSubWrap) rmSubWrap.hidden = !item.subtitle;
    }

    reelModal.querySelector('[data-rm-sub]').textContent = item.subtitle || '';
    reelModal.querySelector('[data-rm-title]').textContent = item.title;
    reelModal.querySelector('[data-rm-note]').textContent = `${item.badge} · ${item.note}`;
    reelModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeReelModal() {
    if (!reelModal) return;
    const rmVideo = reelModal.querySelector('[data-rm-video]');
    if (rmVideo) rmVideo.pause();
    reelModal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-reel]').forEach((btn) => {
    btn.addEventListener('click', () => openReelModal(btn.dataset.openReel));
  });

  if (reelModal) {
    reelModal.querySelector('[data-close-modal]').addEventListener('click', closeReelModal);
    reelModal.addEventListener('click', (e) => {
      if (e.target === reelModal) closeReelModal();
    });
  }

  // ---- Mobile Sticky Buybar Visibility ----
  const buybar = document.getElementById('buybar');
  if (buybar && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('[data-hide-buybar]');
    const visible = new Set();
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      buybar.classList.toggle('away', visible.size > 0);
    }, { threshold: 0.15 });
    targets.forEach((el) => obs.observe(el));
  }

  // ---- Dynamic FAQ Accordion Rendering ----
  const faqRoot = document.getElementById('faq-list');
  if (faqRoot && Array.isArray(cfg.faqs)) {
    faqRoot.innerHTML = cfg.faqs.map((item) => `
      <details class="faq-item">
        <summary>
          <span>${item.q}</span>
          <span class="faq-icon" aria-hidden="true">+</span>
        </summary>
        <p class="faq-answer">${item.a}</p>
      </details>
    `).join('');
  }

  // ---- WhatsApp-Style Admin Chat Drawer ----
  function mountChat() {
    if (document.getElementById('chat-drawer')) return;
    const chipsHtml = (cfg.faqs || []).slice(0, 11).map((item, i) => `
      <button type="button" class="chat-chip" data-chip="${i}">${item.q}</button>
    `).join('');

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <button type="button" class="chat-fab" id="chat-fab" aria-label="Chat with admin">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        Chat
      </button>

      <aside class="chat-drawer" id="chat-drawer" aria-label="Chat with admin" hidden>
        <div class="chat-head">
          <div class="chat-head-info">
            <div class="chat-avatar" aria-hidden="true">A</div>
            <div>
              <div class="chat-head-name">Chat with admin</div>
              <div class="chat-head-sub">We reply here</div>
            </div>
          </div>
          <button type="button" class="chat-close" id="chat-close" aria-label="Close chat">×</button>
        </div>

        <div class="chat-log" id="chat-log">
          <div class="msg in">Hi! Pick a question or write your own.</div>
        </div>

        <div class="chat-chips" aria-label="Quick questions">
          ${chipsHtml}
        </div>

        <form class="chat-form" id="chat-form">
          <input type="email" class="chat-email" id="chat-email" placeholder="Your email (for reply)">
          <div class="chat-compose">
            <textarea class="chat-input" id="chat-input" rows="1" placeholder="Type your question…"></textarea>
            <button type="submit" class="chat-send" aria-label="Send message">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </form>
      </aside>
    `;
    document.body.appendChild(wrapper);

    const drawer = document.getElementById('chat-drawer');
    const fab = document.getElementById('chat-fab');
    const closeBtn = document.getElementById('chat-close');
    const log = document.getElementById('chat-log');
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');

    function openChat() {
      drawer.hidden = false;
      fab.hidden = true;
      setTimeout(() => input.focus(), 50);
    }

    function closeChat() {
      drawer.hidden = true;
      fab.hidden = false;
    }

    function appendMsg(text, who) {
      const div = document.createElement('div');
      div.className = `msg ${who}`;
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    fab.addEventListener('click', openChat);
    closeBtn.addEventListener('click', closeChat);
    document.querySelectorAll('[data-open-chat]').forEach((btn) => {
      btn.addEventListener('click', openChat);
    });

    drawer.querySelectorAll('[data-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const faq = cfg.faqs[Number(chip.dataset.chip)];
        if (!faq) return;
        appendMsg(faq.q, 'out');
        setTimeout(() => appendMsg(faq.a, 'in'), 220);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      appendMsg(text, 'out');
      input.value = '';
      setTimeout(() => {
        appendMsg(
          `Thanks for reaching out! In this demo storefront, live messages aren’t sent to a server. Connect your email/API or write to ${cfg.supportEmail}.`,
          'in'
        );
      }, 350);
    });
  }
  mountChat();

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return '';
    return `${Math.round(bytes / 1024)} KB`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function getApiRequest(fnName, localPath) {
    const sb = cfg.supabase || {};
    if (sb.url && sb.publishableKey) {
      return {
        url: `${sb.url.replace(/\/$/, '')}/functions/v1/${fnName}`,
        headers: {
          'Content-Type': 'application/json',
          apikey: sb.publishableKey,
        },
      };
    }
    return {
      url: localPath,
      headers: { 'Content-Type': 'application/json' },
    };
  }

  // ---- Checkout Form -> Server-Issued ZIP Download (product.html) ----
  const buyForm = document.getElementById('buy-form');
  const orderModal = document.getElementById('order-modal');
  if (buyForm && orderModal) {
    const emailInput = buyForm.querySelector('#email');
    const buyError = document.getElementById('buy-error');
    const dlLink = orderModal.querySelector('[data-ord-download]');
    const copyBtn = orderModal.querySelector('[data-ord-copy]');
    let currentDownloadUrl = '';

    function showBuyError(msg) {
      if (buyError) {
        buyError.textContent = msg;
        buyError.hidden = false;
      } else {
        alert(msg);
      }
    }

    function clearBuyError() {
      if (buyError) {
        buyError.textContent = '';
        buyError.hidden = true;
      }
    }

    if (emailInput) {
      emailInput.addEventListener('input', clearBuyError);
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!currentDownloadUrl) return;
        const fullUrl = new URL(currentDownloadUrl, location.href).href;
        try {
          await navigator.clipboard.writeText(fullUrl);
          copyBtn.textContent = 'Link copied!';
        } catch (_) {
          copyBtn.textContent = 'Copy failed';
        }
        setTimeout(() => { copyBtn.textContent = 'Copy download link'; }, 2000);
      });
    }

    buyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearBuyError();

      const email = emailInput ? emailInput.value.trim() : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showBuyError('Please enter a valid email address before clicking Buy now.');
        if (emailInput) emailInput.focus();
        return;
      }

      const btn = buyForm.querySelector('button[type="submit"]');
      const original = btn.textContent;
      btn.textContent = 'Preparing download…';
      btn.disabled = true;

      try {
        const req = getApiRequest('create-order', '/api/orders');
        const res = await fetch(req.url, {
          method: 'POST',
          headers: req.headers,
          body: JSON.stringify({ email }),
        });
        const text = await res.text();
        let data = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch (_) {
          throw new Error(`Unexpected server response (HTTP ${res.status}).`);
        }
        if (!res.ok) throw new Error(data.error || `Could not create order (HTTP ${res.status}).`);

        try {
          localStorage.setItem('demo_last_order', JSON.stringify(data));
        } catch (_) {}

        currentDownloadUrl = data.downloadUrl;
        orderModal.querySelector('[data-ord-email]').textContent = data.email;
        orderModal.querySelector('[data-ord-payid]').textContent = data.paymentId;
        orderModal.querySelector('[data-ord-code]').textContent = data.licence;
        const fileEl = orderModal.querySelector('[data-ord-file]');
        if (fileEl) {
          fileEl.textContent = data.fileSize
            ? `${data.fileName} (${formatBytes(data.fileSize)})`
            : data.fileName;
        }
        if (dlLink) {
          dlLink.href = data.downloadUrl;
          dlLink.setAttribute('download', data.fileName);
          dlLink.textContent = data.fileSize
            ? `Download ${data.fileName} (${formatBytes(data.fileSize)})`
            : `Download ${data.fileName}`;
        }

        orderModal.hidden = false;
        document.body.style.overflow = 'hidden';
      } catch (err) {
        console.error('Buy now checkout error:', err);
        showBuyError(err.message || 'Could not reach the server. Check your internet connection and try again.');
      } finally {
        btn.textContent = original;
        btn.disabled = false;
      }
    });

    const closeOrder = () => {
      orderModal.hidden = true;
      document.body.style.overflow = '';
    };
    orderModal.querySelector('[data-close-order]').addEventListener('click', closeOrder);
    orderModal.addEventListener('click', (e) => {
      if (e.target === orderModal) closeOrder();
    });
  }

  // ---- Download Again Lookup -> Real Server Lookup (download.html) ----
  const findForm = document.getElementById('find-form');
  const findResult = document.getElementById('find-result');
  if (findForm && findResult) {
    findForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = findForm.querySelector('#lookup-email').value.trim();
      const paymentId = findForm.querySelector('#lookup-payid').value.trim();
      if (!email || !paymentId) return;

      const btn = findForm.querySelector('button[type="submit"]');
      const original = btn.textContent;
      btn.textContent = 'Checking order…';
      btn.disabled = true;

      try {
        const req = getApiRequest('lookup-order', '/api/lookup');
        const res = await fetch(req.url, {
          method: 'POST',
          headers: req.headers,
          body: JSON.stringify({ email, paymentId }),
        });
        const text = await res.text();
        let data = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch (_) {
          throw new Error(`Unexpected server response (HTTP ${res.status}).`);
        }
        findResult.hidden = false;

        if (!res.ok) {
          findResult.className = 'error-box';
          findResult.textContent = data.error || 'No matching order found.';
          return;
        }

        findResult.className = 'result-box';
        const sizeLabel = data.fileSize ? ` (${formatBytes(data.fileSize)})` : '';
        findResult.innerHTML = `
          <strong>Order verified!</strong>
          <p style="margin:0.35rem 0 0;font-size:0.93rem;">Your download is ready for <strong>${escapeHtml(data.email)}</strong>.</p>
          <div class="licence-code">Licence: ${escapeHtml(data.licence)}</div>
          <div style="margin-top:0.95rem">
            <a class="button main full" href="${escapeHtml(data.downloadUrl)}" download="${escapeHtml(data.fileName)}">Download ${escapeHtml(data.fileName)}${sizeLabel}</a>
          </div>
        `;
      } catch (_) {
        findResult.hidden = false;
        findResult.className = 'error-box';
        findResult.textContent = 'Could not reach the server. Please try again.';
      } finally {
        btn.textContent = original;
        btn.disabled = false;
      }
    });
  }

  // ---- Contact Form (contact.html) ----
  const contactForm = document.getElementById('contact-form');
  const contactResult = document.getElementById('contact-result');
  if (contactForm && contactResult) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      contactResult.hidden = false;
      contactForm.reset();
    });
  }

  // ---- Policy Tabs (policies.html) ----
  const tabBtns = Array.from(document.querySelectorAll('[data-policy-tab]'));
  if (tabBtns.length) {
    function selectTab(name) {
      tabBtns.forEach((btn) => {
        const active = btn.dataset.policyTab === name;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('[data-policy-pane]').forEach((pane) => {
        pane.hidden = pane.dataset.policyPane !== name;
      });
    }
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.dataset.policyTab;
        history.replaceState(null, '', `#${name}`);
        selectTab(name);
      });
    });
    const hash = location.hash.replace('#', '');
    if (['terms', 'delivery', 'privacy'].includes(hash)) {
      selectTab(hash);
    }
  }

  // ---- ESC closes modals & chat ----
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeReelModal();
      if (orderModal && !orderModal.hidden) {
        orderModal.hidden = true;
        document.body.style.overflow = '';
      }
      const drawer = document.getElementById('chat-drawer');
      const fab = document.getElementById('chat-fab');
      if (drawer && !drawer.hidden) {
        drawer.hidden = true;
        if (fab) fab.hidden = false;
      }
    }
  });
})();
