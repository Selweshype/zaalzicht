// Phones and tablets: a bar at the bottom with the chosen showing and a button to the seats, which are below the list.
import { cinemaById, dateLabel, hallById, showingById } from '../data/demo';
import { state, subscribe } from '../state';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function mountPhoneBar(host: HTMLElement, seats: HTMLElement) {
  const bar = document.createElement('div');
  bar.className = 'pb is-off';
  bar.innerHTML = `<p class="pb-txt" style="margin:0"></p><button type="button" class="pb-go">Kies je stoel <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>`;
  host.appendChild(bar);
  const text = bar.querySelector('.pb-txt')!;
  let below = true; // the seats are still under the edge of the screen

  function update() {
    const s = state.showingId ? showingById(state.showingId) : undefined;
    bar.classList.toggle('is-off', !s || !below);
    if (s) text.innerHTML = `<b>${esc(dateLabel(s.date, 'short'))} ${s.time}</b><span>${esc(cinemaById(s.cinemaId)?.name ?? '')} · ${esc(hallById(s.hallId)?.hall.name ?? '')}</span>`;
  }
  new IntersectionObserver(([e]) => {
    below = !e.isIntersecting && e.boundingClientRect.top > 0;
    update();
  }, { rootMargin: '0px 0px -140px 0px' }).observe(seats);
  bar.querySelector('button')!.addEventListener('click', () => seats.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  subscribe((s, p) => { if (s.showingId !== p.showingId) update(); });
  update();
}
