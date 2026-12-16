// Keep the public page independent of YouTube until a visitor chooses a lesson.
// The links work directly with JavaScript disabled or a modified click.
const dialog = document.querySelector('dialog');
const player = dialog.querySelector('.player');
if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('.watch')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const video = new URL(link.href).pathname.slice(1);
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + video;
      frame.title = link.querySelector('h3').textContent;
      frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      dialog.querySelector('#video-title').textContent = frame.title;
      dialog.querySelector('.external').href = link.href;
      player.replaceChildren(frame);
      dialog.showModal();
      event.preventDefault();
    });
  }
  dialog.addEventListener('close', () => player.replaceChildren());
}

if (navigator.clipboard?.writeText) {
  for (const prompt of document.querySelectorAll('blockquote')) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'button quiet';
    copy.textContent = 'Copy prompt';
    copy.setAttribute('aria-live', 'polite');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(prompt.textContent);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select the text above to copy';
      }
    });
    prompt.closest('details').addEventListener('toggle', () => { copy.textContent = 'Copy prompt'; });
    prompt.after(copy);
  }
}
