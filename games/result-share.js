// One result per mounted game. Only explicit round metrics are shared.
// Never read a result from the DOM, the URL, a profile or a saved game.
(function (KG) {
  'use strict';
  const locales = ['en', 'es', 'zh', 'fr', 'pt', 'de', 'ja'];
  const words = {
    share: ['Share result', 'Compartir resultado', '分享成绩', 'Partager le résultat', 'Compartilhar resultado', 'Ergebnis teilen', '結果をシェア'],
    apps: ['Share via…', 'Compartir con…', '更多分享方式…', 'Partager via…', 'Compartilhar via…', 'Teilen über…', 'アプリで共有…'],
    sendText: ['Share text', 'Compartir texto', '分享文字', 'Partager le texte', 'Compartilhar texto', 'Text teilen', 'テキストを共有'],
    sendImage: ['Share image', 'Compartir imagen', '分享图片', 'Partager l’image', 'Compartilhar imagem', 'Bild teilen', '画像を共有'],
    close: ['Close', 'Cerrar', '关闭', 'Fermer', 'Fechar', 'Schließen', '閉じる'],
    copy: ['Copy message', 'Copiar mensaje', '复制消息', 'Copier le message', 'Copiar mensagem', 'Text kopieren', 'メッセージをコピー'],
    copied: ['Result and link copied.', 'Resultado y enlace copiados.', '已复制成绩和链接。', 'Résultat et lien copiés.', 'Resultado e link copiados.', 'Ergebnis und Link kopiert.', '結果とリンクをコピーしました。'],
    manual: ['Select and copy the message below.', 'Selecciona y copia el mensaje.', '请选择并复制下方的消息。', 'Sélectionne et copie le message.', 'Selecione e copie a mensagem.', 'Markiere und kopiere die Nachricht.', '下のメッセージを選択してコピーしてください。'],
    failed: ['Sharing unavailable. Copy the message instead.', 'No se pudo compartir. Copia el mensaje.', '无法分享，请复制消息。', 'Partage indisponible. Copie le message.', 'Não foi possível compartilhar. Copie a mensagem.', 'Teilen nicht möglich. Kopiere die Nachricht.', '共有できません。メッセージをコピーしてください。'],
    save: ['Save image', 'Guardar imagen', '保存图片', 'Enregistrer l’image', 'Salvar imagem', 'Bild speichern', '画像を保存'],
    invite: ['Your turn!', '¡Te toca!', '轮到你了！', 'À toi de jouer !', 'Sua vez!', 'Du bist dran!', '次はあなたの番！'],
    won: ['I won!', '¡Gané!', '我赢了！', 'J’ai gagné !', 'Ganhei!', 'Gewonnen!', '勝利！'],
    lost: ['I lost', 'Perdí', '我输了', 'J’ai perdu', 'Perdi', 'Verloren', '敗北'],
    draw: ['Draw', 'Empate', '平局', 'Match nul', 'Empate', 'Unentschieden', '引き分け'],
    p1: ['Player 1 wins', 'Gana el jugador 1', '玩家 1 获胜', 'Victoire du joueur 1', 'Jogador 1 venceu', 'Spieler 1 gewinnt', 'プレイヤー1の勝利'],
    p2: ['Player 2 wins', 'Gana el jugador 2', '玩家 2 获胜', 'Victoire du joueur 2', 'Jogador 2 venceu', 'Spieler 2 gewinnt', 'プレイヤー2の勝利'],
    stay: ['Stayed', 'Me quedé', '坚持原选项', 'Porte gardée', 'Mantive a porta', 'Geblieben', '変更なし'],
    switch: ['Switched', 'Cambié', '换了门', 'Porte changée', 'Troquei de porta', 'Gewechselt', '変更あり'],
    help: ['With help', 'Con ayuda', '使用了提示', 'Avec aide', 'Com ajuda', 'Mit Hilfe', 'ヒントあり'],
    replay: ['Replay', 'Repetición', '重玩', 'Nouvel essai', 'Repetição', 'Wiederholung', '再挑戦'],
    score: ['Score', 'Puntuación', '得分', 'Score', 'Pontuação', 'Punkte', 'スコア'],
    time: ['Time', 'Tiempo', '用时', 'Temps', 'Tempo', 'Zeit', 'タイム'],
    solved: ['Solved', 'Resueltos', '已解出', 'Résolus', 'Resolvidos', 'Gelöst', 'クリア'],
    correct: ['Correct', 'Aciertos', '答对', 'Bonnes réponses', 'Acertos', 'Richtig', '正解'],
    wrong: ['Misses', 'Errores', '答错', 'Erreurs', 'Erros', 'Fehler', '不正解'],
    guesses: ['Guesses', 'Intentos', '猜测次数', 'Essais', 'Tentativas', 'Versuche', '試行回数'],
    cpuGuesses: ['Computer guesses', 'Intentos de la máquina', '电脑猜测次数', 'Essais de l’ordinateur', 'Tentativas do computador', 'Versuche des Computers', 'コンピューターの試行回数'],
    moves: ['Moves', 'Movimientos', '步数', 'Coups', 'Jogadas', 'Züge', '手数'],
    presses: ['Presses', 'Pulsaciones', '按键次数', 'Appuis', 'Toques', 'Tastendrücke', '押した回数'],
    disks: ['Disks', 'Discos', '圆盘数', 'Disques', 'Discos', 'Scheiben', '円盤数'],
    trios: ['Trios found', 'Tríos encontrados', '找到的组合', 'Trios trouvés', 'Trios encontrados', 'Gefundene Trios', '発見した組数'],
    offBy: ['Difference', 'Diferencia', '差值', 'Écart', 'Diferença', 'Abweichung', '差'],
    distance: ['Distance', 'Distancia', '距离', 'Distance', 'Distância', 'Distanz', '距離'],
    depth: ['Depth', 'Profundidad', '深度', 'Profondeur', 'Profundidade', 'Tiefe', '深さ'],
    gates: ['Gates', 'Puertas', '通过关卡', 'Portes', 'Portões', 'Tore', 'ゲート'],
    colors: ['Colors', 'Colores', '颜色数', 'Couleurs', 'Cores', 'Farben', '色数'],
    tile: ['Top tile', 'Ficha mayor', '最大数字', 'Meilleure tuile', 'Maior peça', 'Höchste Kachel', '最大タイル'],
    digs: ['Digs', 'Excavaciones', '挖掘次数', 'Fouilles', 'Escavações', 'Grabungen', '掘った回数'],
    rolls: ['Rolls', 'Tiradas', '掷骰次数', 'Lancers', 'Lançamentos', 'Würfe', '試行回数'],
    checks: ['Checks passed', 'Pruebas superadas', '通过检测', 'Tests réussis', 'Testes superados', 'Tests bestanden', '合格したテスト']
  };
  function t(key) {
    const index = locales.indexOf(window.KvI18n?.lang);
    return words[key][index] || words[key][0];
  }

  // Count nouns in the English caption read naturally after the number.
  const counts = {
    moves: 'move', disks: 'disk', digs: 'dig', presses: 'press', rolls: 'roll',
    guesses: 'guess', colors: 'color', gates: 'gate', wrong: 'miss'
  };
  function caption([label, value, key]) {
    if (!label) return value;
    if (!window.KvI18n || window.KvI18n.lang === 'en') {
      if (counts[key]) return value + ' ' + (value === '1' ? counts[key] : label.toLowerCase());
      if (key === 'correct' || key === 'solved') return value + ' ' + label.toLowerCase();
    }
    return label + ' ' + value;
  }

  // The first metric is the headline on the card. Keep text and image in sync.
  function summarize(game, daily, result) {
    const day = daily?.day || result.day;
    const name = window.KvI18n?.t(game.title) || game.title;
    const heading = name + (Number.isSafeInteger(day) ? ' #' + day : '');
    const url = 'https://knovay.com/games/#/' + (daily ? 'daily/' : '') + game.id;
    const metrics = [];
    for (const [key, value] of Object.entries(result)) {
      if (key === 'winner') {
        const winner = value === 3 ? 'draw' : result.player ? (value === result.player ? 'won' : 'lost') : 'p' + value;
        metrics.push(['', t(winner)]);
      } else if (key === 'outcome' || key === 'strategy') {
        metrics.push(['', t(value)]);
      } else if (key === 'tally') {
        const [a, b] = value;
        metrics.push(['', result.player === 2 ? b + '–' + a : a + '–' + b]);
      } else if (key === 'size') {
        metrics.push(['', value + '×' + value]);
      } else if (key === 'help') {
        if (value) metrics.push(['', t('help')]);
      } else if (Array.isArray(value) ? !value.every(n => n === null || Number.isFinite(n)) : !Number.isFinite(value)) {
        // A malformed saved score must never turn arbitrary text into a post.
        continue;
      } else if (key === 'time') {
        metrics.push([t('time'), KG.clock(value)]);
      } else if (key === 'distance') {
        metrics.push([t(game.id === 'dig' ? 'depth' : 'distance'), value + ' m']);
      } else if (key !== 'day' && key !== 'player') {
        metrics.push([t(key), Array.isArray(value) ? (value[0] ?? 'X') + '/' + value[1] : String(value), key]);
      }
    }
    if (daily?.already && game.id !== 'equation') metrics.push(['', t('replay')]);
    if (!metrics.length) return null;
    const rows = metrics.map(caption);
    const title = heading + ' · Knovay';
    const text = title + '\n' + rows.join(' · ') + '\n' + t('invite');
    return { title, text, url, message: text + ' ' + url, heading, main: metrics[0], detail: rows.slice(1).join(' · ') };
  }

  // Draw the downloadable artwork on the device, using the same illustration
  // as the game shelf. Neither the game board nor the account UI is captured.
  function drawCard(canvas, score, art) {
    const c = canvas.getContext('2d');
    if (!c) return false;
    const white = '#fff', gold = '#ffcf48', ice = '#cedffb';
    function type(text, x, y, size, width, color, weight = 700) {
      c.fillStyle = color;
      do { c.font = weight + ' ' + size-- + 'px "Atkinson Next", system-ui, sans-serif'; }
      while (size > 18 && c.measureText(text).width > width);
      c.fillText(text, x, y, width);
    }
    function star(x, y, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y - r);
      for (const [dx, dy] of [[.28,-.28],[1,0],[.28,.28],[0,1],[-.28,.28],[-1,0],[-.28,-.28]]) c.lineTo(x + r * dx, y + r * dy);
      c.fill();
    }
    const sky = c.createLinearGradient(0, 0, 1200, 700);
    sky.addColorStop(0, '#102a51'); sky.addColorStop(1, '#244f93');
    c.fillStyle = sky;
    c.fillRect(0, 0, 1200, 750);
    c.fillStyle = 'rgba(171,211,255,.10)';
    for (let i = 0; i < 1200; i += 50) c.fillRect(i, 0, 2, 750);
    for (let i = 0; i < 750; i += 50) c.fillRect(0, i, 1200, 2);
    c.strokeStyle = white; c.lineWidth = 4;
    c.beginPath(); c.ellipse(107, 93, 42, 15, -.48, 0, 2 * Math.PI); c.stroke();
    star(107, 93, 25, gold);
    type('Knovay', 170, 111, 52, 240, white, 800);
    type(score.heading, 72, 235, 68, 718, white);
    const [label, value] = score.main;
    if (label) type(label, 74, 322, 45, 675, ice, 600);
    type(value, 68, label ? 464 : 420, 146, 660, gold, 800);
    type(score.detail, 74, label ? 544 : 510, 42, 690, white, 600);
    c.strokeStyle = 'rgba(188,219,255,.65)'; c.lineWidth = 3;
    c.setLineDash([12, 12]);
    c.beginPath(); c.ellipse(957, 352, 325, 145, -.83, 0, 2 * Math.PI); c.stroke();
    c.setLineDash([]);
    c.save();
    c.translate(959, 347); c.rotate(.11);
    c.fillStyle = gold; c.beginPath(); c.roundRect(-126, -123, 296, 296, 52); c.fill();
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.roundRect(-148, -148, 296, 296, 52); c.fill();
    if (art) c.drawImage(art, -118, -118, 236, 236);
    else ['#3063bd', '#f4bb26', '#ed9090', '#3063bd'].forEach((color, i) => {
      c.fillStyle = color;
      c.beginPath(); c.roundRect((i % 2) * 112 - 104, Math.floor(i / 2) * 112 - 104, 96, 96, 19); c.fill();
    });
    c.restore();
    star(805, 125, 31, gold); star(1127, 168, 19, white); star(812, 542, 24, white);
    c.fillStyle = 'rgba(183,215,255,.4)'; c.fillRect(72, 603, 1056, 2);
    type(t('invite'), 72, 695, 50, 358, gold, 800);
    c.textAlign = 'right';
    type(score.url.replace('https://', ''), 1128, 695, 41, 682, white, 600);
    c.textAlign = 'left';
    return true;
  }

  const icon = paths => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  const shareIcon = icon('<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>');
  const copyIcon = icon('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>');
  const saveIcon = icon('<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>');
  const imageIcon = icon('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 4-5 5 6"/>');

  function preview(game, score) {
    const dialog = document.createElement('dialog');
    dialog.className = 'kg-share';
    dialog.setAttribute('translate', 'no');
    dialog.setAttribute('aria-labelledby', 'kg-share-title');
    dialog.innerHTML = '<header><h2 id="kg-share-title"></h2>' +
      '<button type="button" class="kg-close">' + icon('<path d="M6 6l12 12M6 18 18 6"/>') + '</button></header>' +
      '<canvas width="1200" height="750" role="img"></canvas>' +
      '<div class="kg-share-actions"></div><div class="kg-share-networks"></div>' +
      '<p role="status"></p><textarea readonly hidden rows="4"></textarea>';
    const find = selector => dialog.querySelector(selector);
    const canvas = find('canvas'), status = find('[role=status]'), manual = find('textarea');
    find('h2').textContent = t('share');
    find('.kg-close').setAttribute('aria-label', t('close'));
    find('.kg-close').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
    canvas.setAttribute('aria-label', score.message);
    manual.value = score.message;
    manual.setAttribute('aria-label', t('share'));
    function action(label, glyph, handler) {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = glyph;
      button.append(document.createTextNode(t(label)));
      button.onclick = handler;
      find('.kg-share-actions').append(button);
      return button;
    }
    const { title, text, url, message } = score;
    const fileName = 'knovay-' + game.id + '.png';
    async function send(data) {
      status.textContent = '';
      try { await navigator.share(data); }
      catch (error) {
        if (error.name !== 'AbortError') status.textContent = t('failed');
      }
    }
    const native = typeof navigator.share === 'function' &&
      action('apps', shareIcon, () => send({ title, text, url }));
    action('copy', copyIcon, async () => {
      try {
        await navigator.clipboard.writeText(message);
        status.textContent = t('copied');
      } catch {
        if (!dialog.open) return;
        manual.hidden = false;
        status.textContent = t('manual');
        manual.focus();
        manual.select();
      }
    });
    const download = action('save', saveIcon, () => {
      try {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = fileName;
        a.click();
      } catch { status.textContent = t('failed'); }
    });

    // Open a composer only after a deliberate click. No widgets or tracking.
    const encoded = encodeURIComponent(message);
    for (const [name, href] of [
      ['WhatsApp', 'https://wa.me/?text=' + encoded],
      ['X', 'https://twitter.com/intent/tweet?text=' + encoded],
      ['Bluesky', 'https://bsky.app/intent/compose?text=' + encoded]
    ]) {
      const link = document.createElement('a');
      link.textContent = name;
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      find('.kg-share-networks').append(link);
    }
    document.body.append(dialog);
    dialog.showModal();
    // Prepare the file before a tap so native sharing keeps its user gesture.
    // Some devices can share links but cannot send files to other apps.
    function prepareImage() {
      if (!native || !navigator.canShare || !canvas.toBlob || !dialog.open) return;
      canvas.toBlob(blob => {
        if (!blob || !dialog.open) return;
        const file = new File([blob], fileName, { type: 'image/png' });
        if (!navigator.canShare({ files: [file] })) return;
        native.lastChild.textContent = t('sendText');
        const sendImage = action('sendImage', imageIcon, () => send({ files: [file], text: message }));
        sendImage.className = 'kg-send-image';
        native.after(sendImage);
      }, 'image/png');
    }
    try {
      if (!drawCard(canvas, score)) throw Error('No canvas');
      if (game.id !== 'daily') {
        const image = new Image();
        image.onload = () => {
          if (!dialog.open) return;
          drawCard(canvas, score, image);
          prepareImage();
        };
        image.onerror = prepareImage;
        image.src = '/assets/kv/thumbs/games/' + game.id + '.svg';
      } else prepareImage();
    } catch {
      download.hidden = canvas.hidden = true;
      manual.hidden = false;
    }
    return dialog;
  }

  KG.attachSharing = function (ctx, app, game, daily) {
    let latest, dialog;
    const open = document.createElement('button');
    open.className = 'kg-share-open';
    open.type = 'button';
    open.setAttribute('translate', 'no');
    open.setAttribute('aria-haspopup', 'dialog');
    open.innerHTML = shareIcon + '<span></span>';
    function localize() {
      open.lastElementChild.textContent = t('share');
      if (dialog?.open) dialog.close();
    }
    localize();
    // A saved daily result can mount before the deferred language script.
    if (!window.KvI18n) ctx.on(document, 'DOMContentLoaded', localize, { once: true });
    ctx.on(window, 'kv:languagechange', localize);
    ctx.onDestroy(() => { if (dialog?.open) dialog.close(); });
    ctx.on(open, 'click', () => {
      if (!latest || dialog?.open) return;
      const score = summarize(game, daily, latest);
      if (score) dialog = preview(game, score);
    });
    ctx.result = function (metrics) {
      latest = metrics;
      if (!latest) {
        if (dialog?.open) dialog.close();
        open.remove();
      } else if (!open.isConnected) {
        app.querySelector('.play .msg, .dc-results .dc-share-line')?.after(open);
      }
    };
  };
})(window.KG);
