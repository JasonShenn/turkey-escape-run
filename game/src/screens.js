// Gobble Dash — the title, caught, escaped and pause screens.
// Each screen draws over the live farm scene and offers a clickable button.

import { VIEW_W, VIEW_H } from './config.js';

export function button(ctx, x, y, w, h, label, hover) {
  ctx.save();
  ctx.fillStyle = hover ? '#ff9a3c' : '#e87e1e';
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h, label };
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(16,8,4,${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  ctx.strokeStyle = 'rgba(255,220,140,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

function shadowed(ctx, text, x, y, font, color) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The title screen. Returns the start button's box for clicks. */
export function drawTitle(ctx, game, mouse) {
  dim(ctx, 0.45);
  shadowed(ctx, 'GOBBLE DASH', VIEW_W / 2, 150, 'bold 92px Trebuchet MS, sans-serif', '#ffd94a');
  shadowed(ctx, 'A TURKEY ESCAPE  ·  THE NIGHT BEFORE THANKSGIVING', VIEW_W / 2, 214, 'bold 22px Trebuchet MS, sans-serif', '#fff');
  ctx.save();
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c8';
  ctx.fillText('Gobble slipped the coop. The farmer is coming. The oven is already hot.', VIEW_W / 2, 258);
  ctx.fillText('Run 1200 metres to the woods — jump the fences, slide the sprinklers,', VIEW_W / 2, 286);
  ctx.fillText('hide in the haystacks, and do not become dinner.', VIEW_W / 2, 314);
  ctx.restore();
  panel(ctx, VIEW_W / 2 - 330, 350, 660, 132);
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    ['→ / ←', 'run faster / slower'],
    ['Space', 'jump  (hold for a higher hop)'],
    ['↓', 'slide — or hide beside a haystack / barrel'],
    ['Shift', 'sprint  (drains stamina, corn refills it)'],
    ['P / M', 'pause  ·  mute'],
  ];
  lines.forEach(([key, what], i) => {
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(key, VIEW_W / 2 - 300, 380 + i * 22);
    ctx.fillStyle = '#fff';
    ctx.fillText(what, VIEW_W / 2 - 200, 380 + i * 22);
  });
  ctx.restore();
  const hover = mouse.x >= VIEW_W / 2 - 130 && mouse.x <= VIEW_W / 2 + 130 && mouse.y >= 520 && mouse.y <= 584;
  const btn = button(ctx, VIEW_W / 2 - 130, 520, 260, 64, '▶  START', hover);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press Enter', VIEW_W / 2, 612);
  if (game.best > 0) ctx.fillText(`Best escape: ${game.best} m`, VIEW_W / 2, 640);
  ctx.restore();
  return { start: btn };
}

/** The caught screen. Returns the retry button's box for clicks. */
export function drawCaught(ctx, game, mouse) {
  dim(ctx, 0.5);
  shadowed(ctx, 'CAUGHT!', VIEW_W / 2, 150, 'bold 92px Trebuchet MS, sans-serif', '#ff5a4a');
  shadowed(ctx, 'The farmer has you. The oven was already preheated…', VIEW_W / 2, 214, 'bold 21px Trebuchet MS, sans-serif', '#fff');
  panel(ctx, VIEW_W / 2 - 260, 270, 520, 150);
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Distance  ${game.turkey.metres} m`, VIEW_W / 2, 308);
  ctx.fillText(`Score  ${game.score}`, VIEW_W / 2, 344);
  ctx.fillStyle = '#ffd94a';
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.fillText(game.turkey.metres >= game.best && game.best > 0 ? '★ A new best escape!' : `Best escape: ${game.best} m`, VIEW_W / 2, 384);
  ctx.restore();
  const hover = mouse.x >= VIEW_W / 2 - 130 && mouse.x <= VIEW_W / 2 + 130 && mouse.y >= 470 && mouse.y <= 534;
  const btn = button(ctx, VIEW_W / 2 - 130, 470, 260, 64, '↻  TRY AGAIN', hover);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press Enter', VIEW_W / 2, 566);
  ctx.restore();
  return { retry: btn };
}

/** The escaped screen. Returns the play-again button's box for clicks. */
export function drawEscaped(ctx, game, mouse) {
  dim(ctx, 0.35);
  shadowed(ctx, 'ESCAPED!', VIEW_W / 2, 150, 'bold 92px Trebuchet MS, sans-serif', '#7fc46a');
  shadowed(ctx, 'Gobble made the woods. No Thanksgiving dinner this year!', VIEW_W / 2, 214, 'bold 21px Trebuchet MS, sans-serif', '#fff');
  panel(ctx, VIEW_W / 2 - 260, 270, 520, 150);
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Distance  1200 m  ·  the whole way!', VIEW_W / 2, 308);
  ctx.fillText(`Score  ${game.score}`, VIEW_W / 2, 344);
  ctx.fillStyle = '#ffd94a';
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.fillText('★ Gobble lives to gobble another day.', VIEW_W / 2, 384);
  ctx.restore();
  const hover = mouse.x >= VIEW_W / 2 - 130 && mouse.x <= VIEW_W / 2 + 130 && mouse.y >= 470 && mouse.y <= 534;
  const btn = button(ctx, VIEW_W / 2 - 130, 470, 260, 64, '↻  RUN AGAIN', hover);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press Enter', VIEW_W / 2, 566);
  ctx.restore();
  return { retry: btn };
}

/** The pause overlay. */
export function drawPaused(ctx, game, mouse) {
  dim(ctx, 0.5);
  shadowed(ctx, 'PAUSED', VIEW_W / 2, 300, 'bold 72px Trebuchet MS, sans-serif', '#fff');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press P to keep running', VIEW_W / 2, 360);
  ctx.restore();
  const hover = mouse.x >= VIEW_W / 2 - 130 && mouse.x <= VIEW_W / 2 + 130 && mouse.y >= 400 && mouse.y <= 464;
  const btn = button(ctx, VIEW_W / 2 - 130, 400, 260, 64, '▶  RESUME', hover);
  return { resume: btn };
}
