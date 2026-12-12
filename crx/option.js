(() => {
  'use strict';

  const STORE_SIZE = 'qr-size';
  const STORE_HISTORY = 'history';

  const el = {
    anyText: document.querySelector('#anyText'),
    pasteBtn: document.querySelector('#pasteBtn'),
    copyTextBtn: document.querySelector('#copyTextBtn'),
    genTextBtn: document.querySelector('[data-action="gen-text"]'),
    pin: document.querySelector('#pin'),
    qrcode: document.querySelector('#qrcodeImg'),
    qrEmpty: document.querySelector('#qrEmpty'),
    qrStatus: document.querySelector('#qrStatus'),
    downloadBtn: document.querySelector('#downloadBtn'),
    copyImgBtn: document.querySelector('#copyImgBtn'),
    historyList: document.querySelector('#history'),
    historyCount: document.querySelector('#historyCount'),
    clearAll: document.querySelector('#clearAll'),
    sizeRange: document.querySelector('#sizeRange'),
    rangeResult: document.querySelector('#rangeResult'),
    toast: document.querySelector('#toast'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    panelText: document.querySelector('#panel-text'),
    panelWifi: document.querySelector('#panel-wifi'),
    ssid: document.querySelector('#ssid'),
    password: document.querySelector('#password'),
    togglePassword: document.querySelector('#togglePassword'),
    security: document.querySelector('#security'),
    hiddenNetwork: document.querySelector('#hiddenNetwork'),
    wifiNote: document.querySelector('#wifiNote'),
    genWifiBtn: document.querySelector('[data-action="gen-wifi"]'),
  };

  const qrcode = new QRCode(el.qrcode, { width: 300, height: 300 });
  const history = new History({ node: el.historyList, store: new Store(STORE_HISTORY) });

  let toastTimer;
  let clearArmed = false;
  let clearTimer;

  function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  function showToast(message, type = 'ok') {
    el.toast.textContent = message;
    el.toast.dataset.type = type;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2000);
  }

  function setStatus(text, state) {
    el.qrStatus.textContent = text;
    el.qrStatus.dataset.state = state;
  }

  function getCanvas() {
    return el.qrcode.querySelector('canvas');
  }

  function generate(rawText) {
    const text = (rawText || '').trim();
    if (!text) {
      el.qrEmpty.hidden = false;
      el.qrcode.classList.add('is-empty');
      setStatus('等待输入', 'idle');
      return;
    }

    qrcode.makeCode(text);
    el.qrEmpty.hidden = true;
    el.qrcode.classList.remove('is-empty');
    setStatus('已生成', 'ready');

    el.qrcode.classList.remove('pop');
    void el.qrcode.offsetWidth;
    el.qrcode.classList.add('pop');
  }

  // Wi-Fi 二维码：转义标准 WIFI: 数据中的特殊字符
  function escapeWifiValue(value) {
    return String(value).replace(/([\\;,:"])/g, '\\$1');
  }

  function buildWifiPayload({ ssid, password, security, hidden }) {
    const parts = [`T:${security}`, `S:${escapeWifiValue(ssid)}`];
    if (security !== 'nopass') {
      parts.push(`P:${escapeWifiValue(password)}`);
    }
    if (hidden) {
      parts.push('H:true');
    }
    return `WIFI:${parts.join(';')};;`;
  }

  function generateWifi() {
    const ssid = el.ssid.value.trim();
    const security = el.security.value;

    if (!ssid) {
      showToast('请输入网络名称（SSID）', 'warn');
      el.ssid.focus();
      return;
    }
    if (security !== 'nopass' && !el.password.value) {
      showToast('请输入 Wi-Fi 密码', 'warn');
      el.password.focus();
      return;
    }

    const payload = buildWifiPayload({
      ssid,
      password: el.password.value,
      security,
      hidden: el.hiddenNetwork.checked,
    });
    generate(payload);
    showToast('Wi-Fi 二维码已生成');
  }

  function setMode(mode) {
    el.modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    el.panelText.hidden = mode !== 'text';
    el.panelWifi.hidden = mode !== 'wifi';
    generate('');
  }

  function syncSecurity() {
    const noPass = el.security.value === 'nopass';
    el.password.disabled = noPass;
    el.wifiNote.textContent = noPass
      ? '开放网络无需密码，二维码不包含密码字段。'
      : '密码会以明文写入二维码，仅供扫码连接使用。';
  }

  function getSize() {
    const raw = localStorage.getItem(STORE_SIZE);
    const size = Number(raw);
    return raw !== null && Number.isFinite(size) && size >= 100 && size <= 570 ? size : 300;
  }

  function showSize(size) {
    el.rangeResult.textContent = `${size} × ${size} px`;
  }

  const saveSize = debounce((size) => {
    localStorage.setItem(STORE_SIZE, String(size));
  }, 500);

  function refreshHistory() {
    return history.render().then((count) => {
      el.historyCount.textContent = String(count);
    });
  }

  function disarmClear() {
    clearArmed = false;
    el.clearAll.textContent = '清空';
    clearTimeout(clearTimer);
  }

  async function pasteText() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        showToast('剪贴板为空', 'warn');
        return;
      }
      el.anyText.value = text.trim();
      generate(el.anyText.value);
      showToast('已粘贴并生成');
    } catch {
      showToast('无法读取剪贴板，请按 Ctrl+V 粘贴', 'warn');
    }
  }

  async function copyText() {
    const text = el.anyText.value.trim();
    if (!text) {
      showToast('没有可复制的内容', 'warn');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('文本已复制');
    } catch {
      showToast('复制失败', 'error');
    }
  }

  function downloadImage() {
    const canvas = getCanvas();
    if (!canvas) {
      showToast('请先生成二维码', 'warn');
      return;
    }
    const link = document.createElement('a');
    link.download = `qrcode-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('已下载 PNG 图片');
  }

  async function copyImage() {
    const canvas = getCanvas();
    if (!canvas) {
      showToast('请先生成二维码', 'warn');
      return;
    }
    try {
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('toBlob failed'))), 'image/png');
      });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('二维码图片已复制');
    } catch {
      showToast('复制图片失败，请改用「下载 PNG」', 'error');
    }
  }

  const debouncedGenerate = debounce(generate, 150);

  el.modeBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  el.genWifiBtn.addEventListener('click', generateWifi);
  el.security.addEventListener('change', syncSecurity);
  el.togglePassword.addEventListener('click', () => {
    const visible = el.password.type === 'password';
    el.password.type = visible ? 'text' : 'password';
    el.togglePassword.title = visible ? '隐藏密码' : '显示密码';
  });

  el.anyText.addEventListener('input', (event) => debouncedGenerate(event.target.value));
  el.anyText.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      generate(el.anyText.value);
    }
  });
  el.genTextBtn.addEventListener('click', () => generate(el.anyText.value));
  el.pasteBtn.addEventListener('click', pasteText);
  el.copyTextBtn.addEventListener('click', copyText);
  el.downloadBtn.addEventListener('click', downloadImage);
  el.copyImgBtn.addEventListener('click', copyImage);

  history.bindEvent((text) => {
    setMode('text');
    el.anyText.value = text;
    generate(text);
    showToast('已从历史载入');
  });

  el.pin.addEventListener('click', () => {
    const text = el.anyText.value.trim();
    if (!text) {
      showToast('请输入内容后再保存', 'warn');
      return;
    }
    history.saveRecord(text).then(() => {
      refreshHistory();
      showToast('已保存到历史');
    });
  });

  el.clearAll.addEventListener('click', () => {
    if (!clearArmed) {
      clearArmed = true;
      el.clearAll.textContent = '确认清空？';
      showToast('再次点击确认清空', 'warn');
      clearTimer = setTimeout(disarmClear, 3000);
      return;
    }
    disarmClear();
    history.clearAll().then(() => {
      refreshHistory();
      showToast('历史已清空');
    });
  });

  el.sizeRange.addEventListener('input', (event) => {
    const size = event.target.value;
    showSize(size);
    saveSize(size);
  });

  const currentSize = getSize();
  el.sizeRange.value = currentSize;
  showSize(currentSize);
  syncSecurity();
  refreshHistory();
})();
