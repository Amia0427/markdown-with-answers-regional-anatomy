(() => {
  const cards = Array.from(document.querySelectorAll('.question-card'));
  const details = cards.map((card) => card.querySelector('.answer-details'));
  const paperFilter = document.querySelector('#paper-filter');
  const typeFilter = document.querySelector('#type-filter');
  const searchInput = document.querySelector('#search-input');
  const resultCount = document.querySelector('#result-count');
  const emptyState = document.querySelector('#empty-state');
  const assistantLauncher = document.querySelector('#assistant-launcher');
  const assistantPanel = document.querySelector('#assistant-panel');
  const assistantClose = document.querySelector('#assistant-close');
  const assistantSettings = document.querySelector('#assistant-settings');
  const assistantSettingsForm = document.querySelector('#assistant-settings-form');
  const assistantMessages = document.querySelector('#assistant-messages');
  const assistantStatus = document.querySelector('#assistant-status');
  const assistantContext = document.querySelector('#assistant-context');
  const assistantForm = document.querySelector('#assistant-form');
  const assistantInput = document.querySelector('#assistant-input');
  const settingsKey = 'regionalAnatomyAssistantSettingsV1';
  let currentCard = null;
  let settings = loadSettings();

  const normalize = (value) => value.toLocaleLowerCase('zh-CN').trim();

  function loadSettings() {
    try {
      return JSON.parse(localStorage.getItem(settingsKey) || '{}');
    } catch {
      return {};
    }
  }

  function saveSettings() {
    settings = {
      apiUrl: document.querySelector('#assistant-api-url').value.trim(),
      apiKey: document.querySelector('#assistant-api-key').value.trim(),
      model: document.querySelector('#assistant-model').value.trim(),
      apiFormat: document.querySelector('#assistant-api-format').value,
      systemPrompt: document.querySelector('#assistant-system-prompt').value.trim(),
    };
    localStorage.setItem(settingsKey, JSON.stringify(settings));
    updateAssistantStatus();
  }

  function fillSettingsForm() {
    document.querySelector('#assistant-api-url').value = settings.apiUrl || '';
    document.querySelector('#assistant-api-key').value = settings.apiKey || '';
    document.querySelector('#assistant-model').value = settings.model || '';
    document.querySelector('#assistant-api-format').value = settings.apiFormat || 'chat';
    document.querySelector('#assistant-system-prompt').value = settings.systemPrompt || '';
  }

  function updateAssistantStatus(message) {
    if (message) {
      assistantStatus.textContent = message;
      return;
    }
    assistantStatus.textContent = settings.apiUrl && settings.model
      ? '已配置：' + settings.model
      : '尚未配置模型';
  }

  function openAssistant(card) {
    if (card) {
      currentCard = card;
      const title = card.querySelector('h2')?.textContent.trim() || '';
      assistantContext.textContent = '当前题目：' + title;
    }
    assistantPanel.hidden = false;
    assistantLauncher.hidden = true;
    assistantInput.focus();
  }

  function getQuestionContext(includeAnswer) {
    if (!currentCard) return '';
    const title = currentCard.querySelector('h2')?.textContent.trim() || '';
    const prompt = currentCard.querySelector('.question-prompt')?.innerText.trim() || '';
    const answer = currentCard.querySelector('.answer-body')?.textContent.trim() || '';
    return '题目：\n' + title + '\n\n题干与选项：\n' + prompt + (includeAnswer && answer ? '\n\n参考答案与解析：\n' + answer : '');
  }

  function addMessage(role, content) {
    const message = document.createElement('div');
    message.className = 'assistant-message ' + role;
    message.textContent = role === 'assistant'
      ? content + '\n\n仅供复习参考，不能替代题库标准答案或教材。'
      : content;
    assistantMessages.querySelector('.assistant-empty')?.remove();
    assistantMessages.append(message);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }

  function extractResponse(data) {
    if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
    const choice = data.choices?.[0]?.message?.content;
    if (typeof choice === 'string' && choice.trim()) return choice.trim();
    if (Array.isArray(choice)) {
      const text = choice.map((part) => part.text || part.content || '').join('').trim();
      if (text) return text;
    }
    const output = Array.isArray(data.output) ? data.output : [];
    const text = output.flatMap((item) => Array.isArray(item.content) ? item.content : [])
      .map((part) => part.text || '').join('').trim();
    return text || '模型返回了空内容。';
  }

  async function askAssistant(request, includeAnswer = false) {
    if (!currentCard) {
      openAssistant();
      updateAssistantStatus('请先点击一道题目下的“问助手”');
      return;
    }
    if (!settings.apiUrl || !settings.model) {
      openAssistant();
      assistantSettings.showModal();
      updateAssistantStatus('请先填写 API URL 和模型名');
      return;
    }
    let endpoint;
    try {
      endpoint = new URL(settings.apiUrl);
      if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('协议');
      if (location.protocol === 'https:' && endpoint.protocol !== 'https:') throw new Error('混合内容');
    } catch (error) {
      openAssistant();
      updateAssistantStatus(error.message === '混合内容' ? 'HTTPS 页面不能调用 HTTP 接口' : 'API URL 不是有效的 HTTP(S) 地址');
      return;
    }

    openAssistant();
    const prompt = request.trim();
    addMessage('user', prompt);
    assistantInput.value = '';
    updateAssistantStatus('正在请求模型…');
    assistantForm.querySelector('button[type="submit"]').disabled = true;

    const systemPrompt = settings.systemPrompt || '你是局部解剖学刷题助教。回答要简明，先给结论，再说明解剖学依据；遇到原题缺图时明确说无法判断，不要猜测。';
    const context = getQuestionContext(includeAnswer);
    const userPrompt = context + '\n\n学习者的问题：\n' + prompt;
    const headers = { 'Content-Type': 'application/json' };
    if (settings.apiKey) headers.Authorization = 'Bearer ' + settings.apiKey;
    const body = settings.apiFormat === 'responses'
      ? { model: settings.model, instructions: systemPrompt, input: userPrompt }
      : { model: settings.model, stream: false, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] };

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch(endpoint.href, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      });
      const responseText = await response.text();
      let data = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error('接口返回的不是 JSON 数据');
      }
      if (!response.ok) {
        const statusMessage = { 401: 'API Key 无效或已过期', 403: 'API 服务拒绝访问，请检查权限或 CORS', 404: '接口地址不存在', 429: '请求频率或额度已达到限制' }[response.status];
        throw new Error(statusMessage || data.error?.message || data.message || '接口返回 HTTP ' + response.status);
      }
      addMessage('assistant', extractResponse(data));
      updateAssistantStatus('请求完成');
    } catch (error) {
      const message = error.name === 'AbortError'
        ? '请求超时，请检查 API 服务或稍后重试。'
        : error.message === 'Failed to fetch'
          ? '请求未到达 API，可能是 CORS、网络或混合内容限制。'
          : error.message;
      addMessage('error', '请求失败：' + message + ' 请检查 URL、密钥、模型名和接口的跨域设置。');
      updateAssistantStatus('请求失败');
    } finally {
      window.clearTimeout(timeout);
      assistantForm.querySelector('button[type="submit"]').disabled = false;
    }
  }

  function applyFilters() {
    const paper = paperFilter.value;
    const type = typeFilter.value;
    const query = normalize(searchInput.value);
    let visible = 0;

    cards.forEach((card) => {
      const matchesPaper = paper === 'all' || card.dataset.paper === paper;
      const matchesType = type === 'all' || card.dataset.type === type;
      const matchesQuery = !query || normalize(card.textContent).includes(query);
      const isVisible = matchesPaper && matchesType && matchesQuery;
      card.hidden = !isVisible;
      if (isVisible) visible += 1;
    });

    document.querySelectorAll('.paper-section').forEach((section) => {
      section.hidden = !Array.from(section.querySelectorAll('.question-card')).some((card) => !card.hidden);
    });
    resultCount.textContent = visible + ' / ' + cards.length + ' 题';
    emptyState.hidden = visible !== 0;
  }

  document.querySelector('#expand-all').addEventListener('click', () => {
    cards.forEach((card, index) => {
      if (!card.hidden) details[index].open = true;
    });
  });

  document.querySelector('#collapse-all').addEventListener('click', () => {
    cards.forEach((card, index) => {
      if (!card.hidden) details[index].open = false;
    });
  });

  [paperFilter, typeFilter].forEach((control) => control.addEventListener('change', applyFilters));
  searchInput.addEventListener('input', applyFilters);
  document.querySelectorAll('.ask-assistant').forEach((button) => {
    button.addEventListener('click', () => openAssistant(button.closest('.question-card')));
  });
  assistantLauncher.addEventListener('click', () => openAssistant());
  assistantClose.addEventListener('click', () => {
    assistantPanel.hidden = true;
    assistantLauncher.hidden = false;
  });
  document.querySelector('#assistant-settings-open').addEventListener('click', () => {
    fillSettingsForm();
    assistantSettings.showModal();
  });
  assistantSettingsForm.addEventListener('submit', (event) => {
    if (event.submitter?.value !== 'save') return;
    event.preventDefault();
    saveSettings();
    assistantSettings.close('save');
  });
  document.querySelector('#assistant-clear-settings').addEventListener('click', () => {
    localStorage.removeItem(settingsKey);
    settings = {};
    fillSettingsForm();
    updateAssistantStatus('本地配置已清除');
  });
  document.querySelectorAll('[data-assistant-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const prompts = {
        hint: '先不要直接告诉我答案，请给出两条定位考点的提示。',
        explain: '请逐项解释选项为什么正确或错误，并指出本题最容易混淆的点。',
        memory: '请把这道题整理成 3 条以内便于复习的记忆要点。',
      };
      askAssistant(prompts[button.dataset.assistantAction], button.dataset.assistantAction === 'explain');
    });
  });
  assistantForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (assistantInput.value.trim()) askAssistant(assistantInput.value, true);
  });
  fillSettingsForm();
  updateAssistantStatus();
  applyFilters();
})();