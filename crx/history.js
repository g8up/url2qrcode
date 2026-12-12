// 历史记录：基于 DOM API 渲染，避免 innerHTML 拼接带来的 XSS 风险

class History {
  constructor({ node, store }) {
    this.node = node;
    this.store = store;
    this.handleSelect = null;
  }

  async render() {
    const data = (await this.store.get()) || {};
    const records = Object.keys(data)
      .map((text) => ({ text, timestamp: data[text] }))
      .sort((a, b) => b.timestamp - a.timestamp);

    this.node.replaceChildren();

    if (!records.length) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = '暂无记录，点击「保存到历史」添加';
      this.node.appendChild(empty);
      return 0;
    }

    const fragment = document.createDocumentFragment();
    records.forEach((record) => fragment.appendChild(this.createItem(record.text)));
    this.node.appendChild(fragment);
    return records.length;
  }

  createItem(text) {
    const item = document.createElement('li');
    item.className = 'history-item';

    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'history-select';
    select.dataset.action = 'select';
    select.title = text;
    // 图标为固定静态内容，用户输入仅通过 textContent 写入
    select.innerHTML = '<svg class="history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

    const label = document.createElement('span');
    label.className = 'history-text';
    label.textContent = text;
    select.appendChild(label);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'history-delete';
    remove.dataset.action = 'delete';
    remove.title = '删除';
    remove.setAttribute('aria-label', '删除这条记录');
    remove.textContent = '\u00d7';

    item.append(select, remove);
    return item;
  }

  bindEvent(handle) {
    this.handleSelect = handle;
    this.node.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;

      const item = button.closest('.history-item');
      const text = item?.querySelector('.history-text')?.textContent || '';
      if (!text) return;

      if (button.dataset.action === 'select') {
        this.handleSelect?.(text);
      } else if (button.dataset.action === 'delete') {
        this.delete(text).then(() => this.render());
      }
    });
  }

  async saveRecord(text) {
    const data = (await this.store.get()) || {};
    data[text] = Date.now();
    return this.store.set(data);
  }

  clearAll() {
    return this.store.set({});
  }

  async delete(text) {
    const data = (await this.store.get()) || {};
    delete data[text];
    return this.store.set(data);
  }
}
