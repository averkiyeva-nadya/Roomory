'use strict';

(() => {
  const dialog = document.querySelector('#account-dialog');
  const openButton = document.querySelector('#show-account');
  const form = document.querySelector('#account-auth');
  const name = document.querySelector('#account-name');
  const password = document.querySelector('#account-password');
  const passwordToggle = document.querySelector('#account-toggle-password');
  const submit = document.querySelector('#account-submit');
  const modeButtons = form.querySelectorAll('[data-auth-mode]');
  const projectPanel = document.querySelector('#account-project');
  const replacement = document.querySelector('#account-replacement');
  const load = document.querySelector('#account-open-project');
  const save = document.querySelector('#account-save');
  const status = document.querySelector('#account-status');
  const errorMessage = document.querySelector('#account-error');
  const copyInfo = document.querySelector('#account-copy');

  let account = null;
  let busy = false;
  let authMode = 'login';

  function showPassword(visible) {
    password.type = visible ? 'text' : 'password';
    const label = visible ? 'Скрыть' : 'Показать';
    passwordToggle.textContent = label;
    passwordToggle.setAttribute('aria-label', `${label} пароль`);
  }

  function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === 'register';
    for (const button of modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.authMode === mode));
    }
    submit.textContent = registering ? 'Создать аккаунт' : 'Войти';
    password.autocomplete = registering ? 'new-password' : 'current-password';
    for (const input of [name, password]) {
      const hint = document.getElementById(`${input.id}-hint`);
      hint.hidden = !registering;
      if (registering) input.setAttribute('aria-describedby', hint.id);
      else input.removeAttribute('aria-describedby');
    }
    showPassword(false);
    errorMessage.textContent = '';
  }

  async function request(action, method = 'GET', body) {
    let response;
    try {
      response = await fetch(new URL(`./api/${action}`, location.href), {
        method,
        credentials: 'same-origin',
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error('Не удалось подключиться к серверу Roomory.');
    }
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('Для аккаунтов откройте Roomory через сервер приложения.');
    }
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
    return result;
  }

  function render() {
    const signedIn = Boolean(account?.username);
    form.hidden = !account || signedIn;
    projectPanel.hidden = !signedIn;
    status.textContent = signedIn ? `Вы вошли как ${account.username}.`
      : !account && busy ? 'Проверяем аккаунт…' : '';
    if (signedIn) {
      copyInfo.textContent = account.revision
        ? `Копия обновлена ${new Date(account.updatedAt).toLocaleString('ru')}.`
        : 'В аккаунте пока нет сохранённой копии.';
    }
    dialog.querySelectorAll('form input, form button, #account-project button').forEach(node => { node.disabled = busy; });
    load.disabled = busy || !account?.revision;
    save.disabled = busy || !replacement.hidden;
    dialog.setAttribute('aria-busy', String(busy));
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    errorMessage.textContent = '';
    render();
    try {
      await task();
    } catch (error) {
      if (error.status === 401 && account?.username) {
        account = { username: null, revision: 0 };
        replacement.hidden = true;
      }
      errorMessage.textContent = error.message;
    } finally {
      busy = false;
      render();
      if (dialog.open && errorMessage.textContent) errorMessage.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }

  async function openAccount() {
    if (busy) return;
    if (isCozyDemo) {
      location.assign('./?account=1');
      return;
    }
    account = null;
    replacement.hidden = true;
    setAuthMode('login');
    dialog.showModal();
    await run(async () => { account = await request('account'); });
    if (dialog.open && account && !account.username && matchMedia('(pointer: fine)').matches) name.focus();
  }
  openButton.addEventListener('click', openAccount);
  document.querySelector('#start-account').addEventListener('click', () => {
    startProjectDialog.close();
    openButton.click();
  });
  document.querySelector('#close-account').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    password.value = '';
    showPassword(false);
  });
  for (const button of modeButtons) {
    button.addEventListener('click', () => setAuthMode(button.dataset.authMode));
  }
  passwordToggle.addEventListener('click', () => showPassword(password.type === 'password'));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const registering = authMode === 'register';
    await run(async () => {
      account = await request(authMode, 'POST', { username: name.value, password: password.value });
      form.reset();
      setAuthMode('login');
      if (registering) {
        initializeProjectAfterRegistration();
        if (dialog.open) dialog.close();
      }
    });
    if (dialog.open && account?.username) (load.disabled ? save : load).focus();
  });

  function saveCopy() {
    return run(async () => {
      const { username, revision } = account;
      replacement.hidden = true;
      try {
        const project = RoomoryData.validate(projectSnapshot());
        account = await request('project', 'PUT', { username, revision, project });
        notify('Копия проекта сохранена в аккаунте.');
      } catch (error) {
        if (error.status === 409) account = await request('account');
        throw error;
      }
    });
  }

  save.addEventListener('click', () => {
    if (!account.revision) {
      void saveCopy();
      return;
    }
    replacement.hidden = false;
    render();
    document.querySelector('#account-cancel-save').focus();
  });
  document.querySelector('#account-confirm-save').addEventListener('click', saveCopy);
  document.querySelector('#account-cancel-save').addEventListener('click', () => {
    replacement.hidden = true;
    render();
    save.focus();
  });
  load.addEventListener('click', () => run(async () => {
    const saved = await request('project');
    if (saved.username !== account.username) {
      account = await request('account');
      throw new Error('Аккаунт в браузере изменился. Проверьте, чью копию открываете.');
    }
    const project = RoomoryData.validate(saved.project);
    account = { username: saved.username, revision: saved.revision, updatedAt: saved.updatedAt };
    if (!dialog.open) return;
    dialog.close();
    importGeneration++;
    previewProjectReplacement(project, `Копия аккаунта ${account.username}`, 'Открыть копию из аккаунта?');
  }));
  document.querySelector('#account-logout').addEventListener('click', async () => {
    await run(async () => {
      account = await request('logout', 'POST');
      replacement.hidden = true;
      notify('Вы вышли из аккаунта. Локальный проект доступен в этом браузере.');
    });
    if (dialog.open && account && !account.username) name.focus();
  });

  const entryUrl = new URL(location.href);
  if (!isCozyDemo && entryUrl.searchParams.get('account') === '1') {
    entryUrl.searchParams.delete('account');
    history.replaceState(history.state, '', entryUrl);
    openButton.focus({ preventScroll: true });
    void openAccount();
  }
})();
