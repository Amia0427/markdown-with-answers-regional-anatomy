import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(currentDir, '..');
const sourceDir = fs.existsSync(path.join(rootDir, '01-绪论与上下肢浅层结构及股前内侧区自测题.md'))
  ? rootDir
  : path.join(rootDir, '题库');
const siteDir = path.join(rootDir, 'site');

const papers = [
  { id: 'paper-01', short: '01', file: '01-绪论与上下肢浅层结构及股前内侧区自测题.md', title: '绪论、上肢浅层结构与股前内侧区' },
  { id: 'paper-02', short: '02', file: '02-腋区、臂前区、肘前区自测题-1.md', title: '腋区、臂前区与肘前区' },
  { id: 'paper-03', short: '03', file: '03-前臂前区、手掌面、手指掌面自测题.md', title: '前臂前区、手掌面与手指掌面' },
  { id: 'paper-04', short: '04', file: '04-2026-11-08-人解B上下肢测试.md', title: '人解 B 上下肢测试' },
  { id: 'paper-05', short: '05', file: '05-颈部自测题.md', title: '颈部自测题' },
  { id: 'paper-06', short: '06', file: '06-胸部自测题.md', title: '胸部自测题' },
  { id: 'paper-07', short: '07', file: '07-2026-11-22-颈胸部在线测试.md', title: '颈胸部在线测试' },
  { id: 'paper-08', short: '08', file: '08-腹部概述、腹前外侧壁、腹股沟区.md', title: '腹部概述、腹前外侧壁与腹股沟区' },
  { id: 'paper-09', short: '09', file: '09-腹膜与腹膜腔、腹部脏器1.md', title: '腹膜与腹膜腔、腹部脏器 1' },
  { id: 'paper-10', short: '10', file: '10-腹部脏器2自测题.md', title: '腹部脏器 2' },
  { id: 'paper-11', short: '11', file: '11-2026-12-13-人解B腹部在线测试.md', title: '人解 B 腹部在线测试' },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function inlineMarkdown(value) {
  let text = escapeHtml(value);
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => (
    `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${label}</a>`
  ));
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return text;
}

function listTree(lines) {
  const root = { items: [] };
  const stack = [{ indent: -1, node: root }];

  for (const line of lines) {
    const match = line.match(/^(\s*)[-*+]\s+(.+)$/);
    if (!match) {
      continue;
    }

    const indent = match[1].replaceAll('\t', '  ').length;
    while (stack.length > 1 && indent <= stack.at(-1).indent) {
      stack.pop();
    }

    const item = { text: match[2], children: { items: [] } };
    stack.at(-1).node.items.push(item);
    stack.push({ indent, node: item.children });
  }

  return root;
}

function renderListNode(node, className = '') {
  const classAttribute = className ? ` class="${className}"` : '';
  const items = node.items.map((item) => (
    `<li>${inlineMarkdown(item.text)}${item.children.items.length ? renderListNode(item.children) : ''}</li>`
  )).join('');
  return `<ul${classAttribute}>${items}</ul>`;
}

function renderMarkdownBlocks(markdown) {
  const lines = markdown.replaceAll('\r', '').split('\n');
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim() || /^---+$/.test(line.trim())) {
      index += 1;
      continue;
    }

    const imageMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imageMatch) {
      const alt = imageMatch[1] || '解剖插图';
      const src = imageMatch[2];
      output.push(`<figure class="question-image"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy"><figcaption>${escapeHtml(alt)}</figcaption></figure>`);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const notes = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        notes.push(lines[index].replace(/^>\s?/, ''));
        index += 1;
      }
      output.push(`<p class="source-note">${inlineMarkdown(notes.join(' '))}</p>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const listLines = [];
      while (index < lines.length && (/^\s*[-*+]\s+/.test(lines[index]) || !lines[index].trim())) {
        if (lines[index].trim()) {
          listLines.push(lines[index]);
        }
        index += 1;
      }
      const firstItem = listLines[0]?.replace(/^\s*[-*+]\s+/, '') || '';
      const className = /^[A-E][.、)]\s/.test(firstItem) ? 'option-list' : '';
      output.push(renderListNode(listTree(listLines), className));
      continue;
    }

    if (/^#{1,6}\s+/.test(line)) {
      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      output.push(`<h3>${inlineMarkdown(heading[2])}</h3>`);
      index += 1;
      continue;
    }

    const paragraph = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^---+$/.test(lines[index].trim()) &&
      !/^!\[/.test(lines[index].trim()) &&
      !/^>\s?/.test(lines[index]) &&
      !/^\s*[-*+]\s+/.test(lines[index]) &&
      !/^#{1,6}\s+/.test(lines[index])
    ) {
      paragraph.push(lines[index]);
      index += 1;
    }
    output.push(`<p>${paragraph.map(inlineMarkdown).join('<br>')}</p>`);
  }

  return output.join('');
}

function parsePaper(paper) {
  const filePath = path.join(sourceDir, paper.file);
  const lines = fs.readFileSync(filePath, 'utf8').replaceAll('\r', '').split('\n');
  const questions = [];
  let currentType = '未分类';
  let currentQuestion = null;

  const finishQuestion = (endIndex) => {
    if (!currentQuestion) {
      return;
    }

    const body = lines.slice(currentQuestion.start + 1, endIndex).join('\n').trim();
    const detailsStart = body.indexOf('<details>');
    const detailsEnd = body.indexOf('</details>', detailsStart);
    const promptMarkdown = detailsStart >= 0 ? body.slice(0, detailsStart).trim() : body;
    let answerMarkdown = '';
    if (detailsStart >= 0 && detailsEnd >= 0) {
      answerMarkdown = body
        .slice(detailsStart + '<details>'.length, detailsEnd)
        .replace(/<summary>[\s\S]*?<\/summary>/, '')
        .trim();
    }

    const number = currentQuestion.number;
    questions.push({
      id: `${paper.id}-q${String(number).padStart(2, '0')}`,
      number,
      type: currentQuestion.type,
      title: currentQuestion.title,
      promptHtml: renderMarkdownBlocks(promptMarkdown),
      answerHtml: renderMarkdownBlocks(answerMarkdown),
      pendingImage: /待补图|缺失附图/.test(body),
    });
    currentQuestion = null;
  };

  lines.forEach((line, index) => {
    if (/^##\s+/.test(line)) {
      if (/单选题/.test(line)) currentType = '单选题';
      if (/多选题/.test(line)) currentType = '多选题';
      if (/填空题/.test(line)) currentType = '填空题';
    }

    const questionMatch = line.match(/^###\s+(\d+)\.\s*(.+)$/);
    if (questionMatch) {
      finishQuestion(index);
      currentQuestion = {
        start: index,
        number: Number(questionMatch[1]),
        title: questionMatch[2].trim(),
        type: currentType,
      };
    }
  });
  finishQuestion(lines.length);
  return questions;
}

function buildCard(question, paper) {
  const pendingBadge = question.pendingImage ? '<span class="status-badge pending">待补图</span>' : '';
  return `
    <article class="question-card" id="${question.id}" data-paper="${paper.id}" data-type="${question.type}">
      <div class="question-meta">
        <span class="paper-badge">${paper.short}</span>
        <span>第 ${question.number} 题</span>
        <span>${question.type}</span>
        ${pendingBadge}
      </div>
      <h2>${inlineMarkdown(question.title)}</h2>
      <div class="question-prompt">${question.promptHtml}</div>
      <button class="ask-assistant" type="button" data-question-id="${question.id}" title="用当前题目询问刷题小助手"><span aria-hidden="true">✦</span> 问助手</button>
      <details class="answer-details">
        <summary><span class="summary-icon" aria-hidden="true">＋</span><span>查看答案与解析</span></summary>
        <div class="answer-body">${question.answerHtml}</div>
      </details>
    </article>`;
}

function buildPage(parsedPapers, totalQuestions, imageReferences, uniqueImages) {
  const paperOptions = parsedPapers.map(({ paper, questions }) => (
    `<option value="${paper.id}">${paper.short} · ${escapeHtml(paper.title)}（${questions.length} 题）</option>`
  )).join('');
  const cards = parsedPapers.map(({ paper, questions }) => (
    `<section class="paper-section" data-paper-section="${paper.id}">
      <div class="paper-heading">
        <div><span class="section-number">${paper.short}</span><h2>${escapeHtml(paper.title)}</h2></div>
        <span>${questions.length} 题</span>
      </div>
      ${questions.map((question) => buildCard(question, paper)).join('')}
    </section>`
  )).join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="局部解剖学过往练习题库，含答案与解析。">
  <link rel="icon" href="data:,">
  <title>局部解剖学 · 答案解析题库</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <div>
        <p class="eyebrow">局部解剖学 · 人体解剖学 B</p>
        <h1>答案解析题库</h1>
        <p class="header-meta">11 套试卷 · ${totalQuestions} 道题 · ${imageReferences} 处插图 · ${uniqueImages} 张图片</p>
      </div>
      <a class="source-link" href="https://github.com/Amia0427/markdown-with-answers-regional-anatomy" target="_blank" rel="noreferrer">GitHub 源文件 ↗</a>
    </div>
  </header>

  <main class="page-shell">
    <section class="control-panel" aria-label="题库筛选">
      <div class="control-grid">
        <label>试卷<select id="paper-filter"><option value="all">全部试卷（${totalQuestions} 题）</option>${paperOptions}</select></label>
        <label>题型<select id="type-filter"><option value="all">全部题型</option><option value="单选题">单选题</option><option value="多选题">多选题</option><option value="填空题">填空题</option></select></label>
        <label class="search-field">关键词<input id="search-input" type="search" placeholder="搜索题干、选项或解析" autocomplete="off"></label>
      </div>
      <div class="control-footer">
        <strong id="result-count">${totalQuestions} / ${totalQuestions} 题</strong>
        <div class="action-group">
          <button type="button" id="expand-all" title="展开当前筛选结果"><span aria-hidden="true">＋</span> 展开全部</button>
          <button type="button" id="collapse-all" title="收起当前筛选结果"><span aria-hidden="true">−</span> 收起全部</button>
        </div>
      </div>
    </section>

    <div class="pending-note"><span class="status-badge pending">待补图</span><span>03 卷 Q3、Q9 及 04 卷 Q25 保留原题缺图状态，答案未作猜测。</span></div>
    <p id="empty-state" class="empty-state" hidden>没有符合条件的题目。</p>
    <div id="question-list">${cards}</div>
  </main>

  <aside class="assistant-dock" id="assistant-dock" aria-label="刷题小助手">
    <button class="assistant-launcher" id="assistant-launcher" type="button" title="打开刷题小助手">
      <span class="assistant-launcher-icon" aria-hidden="true">✦</span><span>刷题小助手</span>
    </button>
    <section class="assistant-panel" id="assistant-panel" hidden>
      <header class="assistant-header">
        <div><p class="assistant-eyebrow">本地直连模型</p><h2>刷题小助手</h2></div>
        <div class="assistant-header-actions">
          <button class="icon-button" id="assistant-settings-open" type="button" title="配置模型连接">⚙</button>
          <button class="icon-button" id="assistant-close" type="button" title="收起刷题小助手">×</button>
        </div>
      </header>
      <div class="assistant-status" id="assistant-status" role="status">尚未配置模型</div>
      <div class="assistant-context" id="assistant-context">请先点击任意题目下的“问助手”，选择当前题目。</div>
      <div class="assistant-messages" id="assistant-messages" role="log" aria-live="polite">
        <p class="assistant-empty">配置模型后，可以让助手给提示、拆解选项或整理记忆要点。</p>
      </div>
      <div class="assistant-quick-actions" aria-label="快捷提问">
        <button type="button" data-assistant-action="hint">给我提示</button>
        <button type="button" data-assistant-action="explain">解释选项</button>
        <button type="button" data-assistant-action="memory">整理记忆点</button>
      </div>
      <form class="assistant-form" id="assistant-form">
        <label class="sr-only" for="assistant-input">向刷题小助手提问</label>
        <textarea id="assistant-input" rows="2" placeholder="输入你的问题，例如：为什么 B 不对？" maxlength="2000"></textarea>
        <button type="submit" class="assistant-send" title="发送问题"><span aria-hidden="true">↑</span> 发送</button>
      </form>
      <p class="assistant-privacy">配置只保存在本浏览器；请求会直接发送到你填写的模型 URL，不经过本站。</p>
    </section>
  </aside>

  <dialog class="assistant-settings" id="assistant-settings">
    <form method="dialog" id="assistant-settings-form">
      <div class="assistant-settings-heading"><div><p class="assistant-eyebrow">仅保存在本机浏览器</p><h2>模型连接配置</h2></div><button class="icon-button" value="cancel" type="submit" title="关闭配置">×</button></div>
      <p class="assistant-settings-note">本站不接收这些配置。保存后，浏览器会直接向你填写的 URL 发起请求；接口需要允许当前网页跨域访问。</p>
      <label>完整 API 请求 URL<input id="assistant-api-url" type="url" placeholder="https://api.example.com/v1/chat/completions" autocomplete="url"></label>
      <label>API Key<input id="assistant-api-key" type="password" placeholder="sk-..." autocomplete="off"></label>
      <label>模型名<input id="assistant-model" type="text" placeholder="例如：gpt-4o-mini" autocomplete="off"></label>
      <label>接口格式<select id="assistant-api-format"><option value="chat">OpenAI Chat Completions 兼容</option><option value="responses">OpenAI Responses 兼容</option></select></label>
      <label>助手身份提示（可选）<textarea id="assistant-system-prompt" rows="3" maxlength="1000" placeholder="例如：你是局部解剖学助教，回答要简明并指出依据。"></textarea></label>
      <div class="assistant-settings-actions"><button type="button" id="assistant-clear-settings">清除本地配置</button><button class="primary-button" value="save" type="submit">保存配置</button></div>
    </form>
  </dialog>

  <footer class="site-footer">答案与解析基于 2026-12-23 审查版 Markdown 题库生成。</footer>
  <noscript><p class="no-script">本页面的筛选功能需要启用 JavaScript；题目内容仍可直接阅读。</p></noscript>
  <script src="app.js" defer></script>
</body>
</html>`;
}

const parsedPapers = papers.map((paper) => ({ paper, questions: parsePaper(paper) }));
const totalQuestions = parsedPapers.reduce((sum, item) => sum + item.questions.length, 0);
const sourceImagesDir = path.join(sourceDir, 'images');
const outputImagesDir = path.join(siteDir, 'images');
fs.mkdirSync(siteDir, { recursive: true });
fs.mkdirSync(outputImagesDir, { recursive: true });
fs.cpSync(sourceImagesDir, outputImagesDir, { recursive: true, force: true });

const imageReferences = papers.reduce((count, paper) => {
  const source = fs.readFileSync(path.join(sourceDir, paper.file), 'utf8');
  return count + [...source.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].length;
}, 0);
const uniqueImages = fs.readdirSync(sourceImagesDir).filter((file) => file.toLowerCase().endsWith('.png')).length;

const appJs = `(() => {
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
    return '题目：\\n' + title + '\\n\\n题干与选项：\\n' + prompt + (includeAnswer && answer ? '\\n\\n参考答案与解析：\\n' + answer : '');
  }

  function addMessage(role, content) {
    const message = document.createElement('div');
    message.className = 'assistant-message ' + role;
    message.textContent = role === 'assistant'
      ? content + '\\n\\n仅供复习参考，不能替代题库标准答案或教材。'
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
    const userPrompt = context + '\\n\\n学习者的问题：\\n' + prompt;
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
})();`;

const stylesCss = `:root {
  color-scheme: light;
  --ink: #1f2a2e;
  --muted: #607176;
  --line: #d8e1df;
  --surface: #ffffff;
  --paper: #f4f7f5;
  --accent: #16766b;
  --accent-dark: #0e514a;
  --accent-soft: #e3f1ed;
  --warning: #b65a2a;
  --warning-soft: #fff1e7;
  --shadow: 0 4px 18px rgba(26, 48, 46, 0.06);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; color: var(--ink); background: var(--paper); font-family: "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; line-height: 1.65; }
button, input, select { font: inherit; }
button, select, input { border-radius: 6px; }
.site-header { background: var(--ink); color: #f5fbf8; border-bottom: 4px solid var(--accent); }
.header-inner, .page-shell { width: min(1180px, calc(100% - 32px)); margin: 0 auto; }
.header-inner { min-height: 184px; padding: 38px 0 32px; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
.eyebrow { margin: 0 0 8px; color: #a9d4c8; font-size: 13px; letter-spacing: 0.06em; }
h1 { margin: 0; font-size: clamp(28px, 4vw, 42px); line-height: 1.15; letter-spacing: 0; }
.header-meta { margin: 12px 0 0; color: #cadbd7; font-size: 14px; }
.source-link { align-self: center; color: #f5fbf8; border-bottom: 1px solid #8fc2b5; text-decoration: none; white-space: nowrap; }
.source-link:hover { color: #a9e1d2; }
.page-shell { padding: 26px 0 56px; }
.control-panel { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 18px; box-shadow: var(--shadow); position: sticky; top: 12px; z-index: 2; }
.control-grid { display: grid; grid-template-columns: minmax(220px, 1.1fr) minmax(150px, .7fr) minmax(260px, 1.4fr); gap: 14px; }
label { display: grid; gap: 5px; color: var(--muted); font-size: 13px; font-weight: 700; }
select, input { width: 100%; border: 1px solid #c5d1ce; color: var(--ink); background: #fbfdfc; min-height: 42px; padding: 8px 11px; outline: none; }
select:focus, input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.control-footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 15px; padding-top: 14px; border-top: 1px solid #edf1ef; }
.control-footer strong { color: var(--accent-dark); font-size: 14px; }
.action-group { display: flex; gap: 8px; }
button { min-height: 36px; padding: 6px 11px; border: 1px solid #b9ceca; color: var(--accent-dark); background: #f4faf8; cursor: pointer; }
button:hover { background: var(--accent-soft); border-color: var(--accent); }
button span { font-size: 17px; line-height: 0; vertical-align: -1px; }
.pending-note { display: flex; align-items: center; gap: 8px; margin: 18px 0 10px; color: var(--muted); font-size: 13px; }
.status-badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 12px; font-weight: 700; line-height: 1.5; white-space: nowrap; }
.status-badge.pending { color: var(--warning); background: var(--warning-soft); border: 1px solid #f0c6ab; }
.paper-section { margin-top: 28px; }
.paper-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 0 3px 10px; border-bottom: 2px solid var(--accent); color: var(--muted); }
.paper-heading > div { display: flex; align-items: center; gap: 10px; }
.paper-heading h2 { margin: 0; font-size: 21px; line-height: 1.3; color: var(--ink); }
.section-number, .paper-badge { color: var(--accent); font-weight: 800; }
.section-number { font-size: 23px; }
.question-card { margin: 12px 0; background: var(--surface); border: 1px solid var(--line); border-left: 4px solid #b6d8d0; border-radius: 7px; box-shadow: var(--shadow); padding: 18px 20px; }
.question-card[hidden], .paper-section[hidden] { display: none; }
.question-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; color: var(--muted); font-size: 12px; }
.paper-badge { display: inline-grid; place-items: center; min-width: 28px; height: 24px; background: var(--accent-soft); border-radius: 4px; }
.question-card h2 { margin: 7px 0 12px; font-size: 18px; line-height: 1.5; letter-spacing: 0; }
.question-prompt p, .answer-body p { margin: 8px 0; }
.question-prompt > p:first-child { margin-top: 0; }
.question-prompt ul, .answer-body ul { margin: 8px 0; padding-left: 24px; }
.question-prompt .option-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 2px 18px; padding: 10px 14px 10px 32px; background: #f7faf9; border: 1px solid #e4ece9; border-radius: 5px; }
.question-prompt .option-list li { padding: 2px 0; }
.ask-assistant { margin-top: 12px; min-height: 32px; padding: 5px 10px; color: var(--accent-dark); background: #f4faf8; border-color: #b9ceca; font-size: 13px; }
.ask-assistant:hover { background: var(--accent-soft); border-color: var(--accent); }
.answer-details { margin-top: 16px; border-top: 1px solid #e6edeb; }
.answer-details summary { display: flex; align-items: center; gap: 6px; padding: 12px 0 2px; color: var(--accent-dark); font-weight: 700; cursor: pointer; list-style: none; }
.answer-details summary::-webkit-details-marker { display: none; }
.summary-icon { display: inline-grid; place-items: center; width: 22px; height: 22px; border: 1px solid #9ec9bf; border-radius: 50%; color: var(--accent); font-size: 17px; }
.answer-details[open] .summary-icon { transform: rotate(45deg); }
.answer-body { padding: 10px 0 2px; color: #344348; }
.answer-body > ul:first-child { margin-top: 0; }
.answer-body strong { color: #173f3a; }
.answer-body code { padding: 1px 4px; background: #eef3f1; border-radius: 3px; font-family: Consolas, monospace; }
.answer-body a { color: var(--accent-dark); }
.question-image { margin: 12px 0; padding: 10px; text-align: center; background: #f7faf9; border: 1px solid #e0e9e6; border-radius: 5px; }
.question-image img { display: block; max-width: 100%; height: auto; max-height: 520px; margin: auto; object-fit: contain; }
.question-image figcaption { margin-top: 5px; color: var(--muted); font-size: 12px; }
.source-note { color: var(--warning); background: var(--warning-soft); border-left: 3px solid #e3a27d; padding: 7px 10px; }
.empty-state { margin: 28px 0; padding: 30px; text-align: center; color: var(--muted); background: var(--surface); border: 1px dashed var(--line); border-radius: 7px; }
.assistant-dock { position: fixed; right: 22px; bottom: 22px; z-index: 10; }
.assistant-launcher { min-height: 46px; padding: 8px 14px; color: #f5fbf8; background: var(--accent-dark); border: 1px solid var(--accent-dark); box-shadow: 0 8px 24px rgba(14, 81, 74, 0.24); }
.assistant-launcher:hover { color: #fff; background: var(--accent); border-color: var(--accent); }
.assistant-launcher-icon { margin-right: 5px; }
.assistant-panel { width: min(390px, calc(100vw - 32px)); height: min(640px, calc(100vh - 44px)); display: flex; flex-direction: column; overflow: hidden; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 14px 42px rgba(26, 48, 46, 0.2); }
.assistant-panel[hidden] { display: none; }
.assistant-header, .assistant-settings-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 16px; background: var(--ink); color: #f5fbf8; }
.assistant-header h2, .assistant-settings-heading h2 { margin: 0; font-size: 18px; line-height: 1.3; }
.assistant-eyebrow { margin: 0 0 3px; color: #a9d4c8; font-size: 11px; }
.assistant-header-actions { display: flex; gap: 5px; }
.icon-button { min-width: 32px; min-height: 32px; padding: 3px 8px; color: inherit; background: transparent; border-color: rgba(255, 255, 255, 0.45); font-size: 17px; }
.icon-button:hover { color: #fff; background: rgba(255, 255, 255, 0.12); border-color: #fff; }
.assistant-status { padding: 8px 16px; color: var(--accent-dark); background: var(--accent-soft); border-bottom: 1px solid var(--line); font-size: 12px; }
.assistant-context { padding: 10px 16px; color: var(--muted); background: #f7faf9; border-bottom: 1px solid #e6edeb; font-size: 12px; line-height: 1.45; }
.assistant-messages { flex: 1; overflow: auto; padding: 12px; background: #fbfdfc; }
.assistant-empty { margin: 8px; color: var(--muted); font-size: 13px; }
.assistant-message { max-width: 90%; margin: 0 0 10px; padding: 8px 10px; border-radius: 6px; white-space: pre-wrap; font-size: 13px; line-height: 1.55; }
.assistant-message.user { margin-left: auto; color: #103d37; background: var(--accent-soft); }
.assistant-message.assistant { margin-right: auto; color: var(--ink); background: #eef2f0; }
.assistant-message.error { margin-right: auto; color: #843c1b; background: var(--warning-soft); }
.assistant-quick-actions { display: flex; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--line); background: var(--surface); }
.assistant-quick-actions button { flex: 1; min-height: 32px; padding: 4px 5px; font-size: 12px; }
.assistant-form { display: grid; grid-template-columns: 1fr auto; gap: 7px; padding: 8px 12px 10px; border-top: 1px solid var(--line); background: var(--surface); }
.assistant-form textarea { width: 100%; resize: vertical; min-height: 40px; max-height: 100px; padding: 7px 8px; border: 1px solid #c5d1ce; border-radius: 6px; outline: none; font-size: 13px; }
.assistant-form textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.assistant-send { align-self: end; min-height: 40px; padding: 7px 10px; color: #fff; background: var(--accent-dark); border-color: var(--accent-dark); }
.assistant-send:hover { background: var(--accent); border-color: var(--accent); }
.assistant-send:disabled { cursor: wait; opacity: .6; }
.assistant-privacy { margin: 0; padding: 0 12px 10px; color: var(--muted); background: var(--surface); font-size: 10px; line-height: 1.4; }
.assistant-settings { width: min(460px, calc(100vw - 32px)); padding: 0; color: var(--ink); border: 0; border-radius: 8px; box-shadow: 0 14px 42px rgba(26, 48, 46, 0.24); }
.assistant-settings::backdrop { background: rgba(15, 29, 29, 0.46); }
.assistant-settings form { margin: 0; }
.assistant-settings-note { margin: 0; padding: 14px 16px 4px; color: var(--muted); font-size: 12px; }
.assistant-settings label { margin: 10px 16px 0; }
.assistant-settings-actions { display: flex; justify-content: space-between; gap: 10px; margin-top: 16px; padding: 12px 16px 16px; border-top: 1px solid var(--line); }
.primary-button { color: #fff; background: var(--accent-dark); border-color: var(--accent-dark); }
.primary-button:hover { color: #fff; background: var(--accent); border-color: var(--accent); }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.site-footer { padding: 22px 16px 32px; color: var(--muted); text-align: center; font-size: 12px; }
.no-script { width: min(1180px, calc(100% - 32px)); margin: 0 auto 24px; color: var(--warning); }
@media (max-width: 720px) {
  .header-inner { min-height: auto; padding: 28px 0 24px; display: block; }
  .source-link { display: inline-block; margin-top: 20px; }
  .control-panel { position: static; padding: 14px; }
  .control-grid { grid-template-columns: 1fr; gap: 10px; }
  .control-footer { align-items: flex-start; flex-direction: column; }
  .action-group { width: 100%; }
  button { flex: 1; }
  .paper-heading { align-items: flex-start; flex-direction: column; gap: 2px; }
  .question-card { padding: 15px 14px; }
  .question-card h2 { font-size: 17px; }
  .question-prompt .option-list { display: block; padding-left: 28px; }
  .pending-note { align-items: flex-start; }
  .assistant-dock { right: 12px; bottom: 12px; }
  .assistant-panel { width: calc(100vw - 24px); height: min(620px, calc(100vh - 24px)); }
  .assistant-launcher { min-height: 42px; padding: 7px 11px; }
}
`;

fs.writeFileSync(path.join(siteDir, 'index.html'), buildPage(parsedPapers, totalQuestions, imageReferences, uniqueImages), 'utf8');
fs.writeFileSync(path.join(siteDir, 'app.js'), appJs, 'utf8');
fs.writeFileSync(path.join(siteDir, 'styles.css'), stylesCss, 'utf8');

console.log(`Generated ${totalQuestions} questions, ${imageReferences} image references and ${uniqueImages} unique images.`);
