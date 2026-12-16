'use strict';

// Images stay inside the project, including offline copies and JSON exports.
const RoomoryPhotos = (() => {
  async function compress(file) {
    if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) {
      throw new Error('Выберите фотографию в формате JPEG, PNG, WebP, HEIC или AVIF.');
    }
    if (file.size > 20 * 1024 * 1024) throw new Error('Выберите фотографию до 20 МБ.');
    const source = new Image();
    const url = URL.createObjectURL(file);
    try {
      source.src = url;
      await source.decode();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      for (const edge of [640, 480, 360, 240, 160]) {
        const scale = Math.min(1, edge / Math.max(source.naturalWidth, source.naturalHeight));
        canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
        ctx.fillStyle = '#faf8f4';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        const photo = canvas.toDataURL('image/jpeg', 0.78);
        if (photo.startsWith('data:image/jpeg;base64,') && photo.length <= RoomoryData.photoLimit) return photo;
      }
    } catch {
      throw new Error('Не удалось открыть снимок. Попробуйте JPEG или PNG.');
    } finally {
      URL.revokeObjectURL(url);
    }
    throw new Error('Не удалось сжать снимок. Выберите другое фото.');
  }

  function picker(form, anchor) {
    const group = document.querySelector('#photo-controls').content.firstElementChild.cloneNode(true);
    anchor.after(group);
    const input = group.querySelector('input');
    const choose = group.querySelector('.photo-choose');
    const remove = group.querySelector('.photo-remove');
    const preview = group.querySelector('img');
    const status = group.querySelector('[role=status]');
    const submits = form.querySelectorAll('button[type=submit]');
    let generation = 0;
    let photo;
    function reset(value) {
      generation++;
      photo = value;
      input.value = '';
      choose.textContent = photo ? 'Заменить фото' : 'Добавить фото';
      preview.hidden = remove.hidden = !photo;
      if (photo) preview.src = photo;
      else preview.removeAttribute('src');
      for (const submit of submits) submit.disabled = false;
      status.textContent = '';
    }
    choose.addEventListener('click', () => input.click());
    remove.addEventListener('click', () => { reset(); choose.focus(); });
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const request = ++generation;
      for (const submit of submits) submit.disabled = true;
      status.textContent = 'Подготовка фото…';
      try {
        const result = await compress(file);
        if (request === generation) reset(result);
      } catch (error) {
        if (request !== generation) return;
        reset(photo);
        status.textContent = error.message;
      }
    });
    form.closest('dialog').addEventListener('close', () => reset());
    return { reset, get value() { return photo; } };
  }
  return { picker };
})();
