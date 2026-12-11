'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const IC = {
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  skip: '<path d="M5 4l10 8-10 8V4zM19 5v14"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>'
};
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

let TOKEN = null;
try { TOKEN = localStorage.getItem('sdrflow_token'); } catch (e) { /* sem storage */ }
const S = { sel: new Set(), del: null, lote: '', lotes: [], user: null, config: {}, view: '', skip: [], hist: [], msgs: [], tplId: null, varIdx: 0, waWait: 0, stats: null, fila: null, counts: null, periodo: 'hoje', timer: null, imp: null, users: null, mv: null, dupInfo: null, lf: { q: '', status: '', owner: '', lote: '', tent: '', tab: '', offset: 0 } };
const VIEWS = {};
const ACT = {};

function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'on' + (err ? ' err' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.className = ''; }, err ? 4200 : 2200);
}

async function api(path, opts = {}) {
  const headers = { 'content-type': 'application/json' };
  if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
  const r = await fetch('/api' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  if (r.status === 401 && TOKEN && path !== '/login') { logoutLocal(); throw new Error('Sessão expirada. Entre novamente.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
  return j;
}
function logoutLocal() {
  TOKEN = null; S.user = null;
  try { localStorage.removeItem('sdrflow_token'); } catch (e) { /* ok */ }
  clearInterval(S.timer);
  viewLogin();
}

const fmtPhone = (t) => {
  const d = String(t || '').replace(/^55/, '');
  const ddd = d.slice(0, 2), r = d.slice(2);
  return r.length === 9 ? `(${ddd}) ${r.slice(0, 5)}-${r.slice(5)}` : `(${ddd}) ${r.slice(0, 4)}-${r.slice(4)}`;
};
const money = (n) => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const num = (n) => Math.round(n || 0).toLocaleString('pt-BR');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) + '%' : '—');
const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function when(ms) {
  if (!ms) return '—';
  const d = new Date(ms), diff = Math.round((dayStart(d) - dayStart(new Date())) / 86400000);
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (diff === 0) return 'hoje ' + hm;
  if (diff === 1) return 'amanhã ' + hm;
  if (diff === -1) return 'ontem ' + hm;
  return diff < 0 ? 'há ' + -diff + ' dias' : 'em ' + diff + ' dias';
}
function ago(ms) {
  if (!ms) return 'sem atividade';
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return 'há ' + m + ' min';
  const h = Math.round(m / 60);
  return h < 24 ? 'há ' + h + ' h' : 'há ' + Math.round(h / 24) + ' dias';
}
const STATUS = {
  novo: ['Novo', ''], abordado: ['Abordado', 'blue'], conversando: ['Conversando', 'vio'], interessado: ['Interessado', 'sun'],
  proposta: ['Proposta', 'sun'], venda: ['Venda', 'ok'], perdido: ['Perdido', 'bad'], invalido: ['Inválido', 'bad']
};
const statusChip = (s) => `<span class="chip ${(STATUS[s] || ['', ''])[1]}">${(STATUS[s] || [s])[0]}</span>`;
const RES_LABEL = {
  nao_atendeu: 'Não atendeu', caixa_postal: 'Caixa postal', falou: 'Falou com o cliente', interessado: 'Interessado', proposta: 'Proposta enviada',
  venda: 'Venda fechada', sem_interesse: 'Sem interesse', invalido: 'Número inválido', enviado: 'Mensagem enviada', respondeu: 'Respondeu', nota: 'Anotação'
};
const RES_LIG = [['nao_atendeu', 'Não atendeu'], ['caixa_postal', 'Caixa postal'], ['falou', 'Falou com o cliente'], ['interessado', 'Interessado', 'pos'], ['proposta', 'Proposta enviada', 'pos'], ['venda', 'Venda fechada', 'pos'], ['sem_interesse', 'Sem interesse', 'neg'], ['invalido', 'Número inválido', 'neg']];
const RES_WA = [['enviado', 'Mensagem enviada'], ['respondeu', 'Respondeu'], ['interessado', 'Interessado', 'pos'], ['proposta', 'Proposta enviada', 'pos'], ['venda', 'Venda fechada', 'pos'], ['sem_interesse', 'Sem interesse', 'neg'], ['invalido', 'Sem WhatsApp', 'neg']];

function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return (d.length === 12 || d.length === 13) && d.startsWith('55') ? d : null;
}

/* ---------- modal ---------- */
function modal(html, locked) {
  closeModal();
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.id = 'modal';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  if (!locked) bg.addEventListener('click', (e) => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

/* ---------- login ---------- */
function viewLogin() {
  $('#app').innerHTML = `
  <div class="login"><form class="login-card" id="lf">
    <div class="logo"><div class="logo-mark">${ic('zap', 22)}</div><span>SDR Flow</span></div>
    <h1 style="margin-top:22px">Bem-vindo</h1>
    <p class="muted" style="margin:6px 0 0">Entre para começar a trabalhar a sua fila.</p>
    <label class="field"><span>Usuário</span><input type="text" id="lu" autocomplete="username" autocapitalize="none" autocorrect="off" required></label>
    <label class="field"><span>Senha</span><input type="password" id="lp" autocomplete="current-password" required></label>
    <div id="le" class="alert bad hide" style="margin-top:14px"></div>
    <button class="btn block" style="margin-top:20px" type="submit">Entrar</button>
  </form></div>`;
  $('#lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('#lf button'); b.disabled = true;
    try {
      const r = await api('/login', { method: 'POST', body: { usuario: $('#lu').value, senha: $('#lp').value } });
      TOKEN = r.token;
      try { localStorage.setItem('sdrflow_token', TOKEN); } catch (er) { /* ok */ }
      S.user = r.user; S.config = r.config;
      boot();
    } catch (er) {
      const x = $('#le'); x.textContent = er.message; x.classList.remove('hide'); b.disabled = false;
    }
  });
}

/* ---------- shell ---------- */
const NAV = {
  sdr: [['fila', 'Fila', 'phone'], ['hoje', 'Hoje', 'calendar'], ['numeros', 'Números', 'chart'], ['contatos', 'Contatos', 'user']],
  gestor: [['painel', 'Painel', 'chart'], ['relatorio', 'Relatório', 'calendar'], ['listas', 'Listas', 'download'], ['envio', 'Enviar', 'chat'], ['contatos', 'Contatos', 'upload'], ['equipe', 'Equipe', 'users'], ['mensagens', 'Mensagens', 'msg'], ['config', 'Ajustes', 'sliders']]
};
function renderShell() {
  const nav = NAV[S.user.papel];
  const btn = (n) => `<button data-act="nav" data-v="${n[0]}" data-nav="${n[0]}">${ic(n[2], 22)}<span>${n[1]}</span>${n[0] === 'hoje' ? '<b class="badge-n hide" id="bdg"></b>' : ''}</button>`;
  $('#app').innerHTML = `
  <div class="shell">
    <aside class="side">
      <div class="logo"><div class="logo-mark">${ic('zap', 22)}</div><span>${esc(S.config.empresa || 'SDR Flow')}</span></div>
      <nav>${nav.map(btn).join('')}</nav>
      <div class="who"><b>${esc(S.user.nome)}</b><span class="muted" style="color:#9AA6C4">${S.user.papel === 'gestor' ? 'Gestor' : 'SDR'}</span>
        <div class="row" style="margin-top:10px"><button class="btn sm sec" data-act="pwd">Senha</button><button class="btn sm sec" data-act="logout">Sair</button></div></div>
    </aside>
    <main class="main">
      <div class="mtop"><div class="logo"><div class="logo-mark" style="width:32px;height:32px">${ic('zap', 18)}</div><span>${esc(S.config.empresa || 'SDR Flow')}</span></div>
        <div class="row"><span class="mname">${esc(S.user.nome)}</span><button class="btn ghost" data-act="pwd" aria-label="Trocar senha">${ic('user', 20)}</button><button class="btn ghost" data-act="logout" aria-label="Sair">${ic('logout', 20)}</button></div></div>
      <div id="main"></div>
    </main>
    <nav class="tabs">${nav.map(btn).join('')}</nav>
  </div>`;
}
function setBadge(n) {
  $$('#bdg').forEach((b) => { b.textContent = n; b.classList.toggle('hide', !n); });
}
async function go(view, arg) {
  S.view = view;
  $$('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === view));
  clearInterval(S.timer);
  const m = $('#main');
  m.innerHTML = '<div class="muted" style="padding:40px;text-align:center">Carregando…</div>';
  try { await VIEWS[view](arg); } catch (e) { m.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; }
  window.scrollTo(0, 0);
}

async function boot() {
  if (!TOKEN) return viewLogin();
  try {
    const r = await api('/me');
    S.user = r.user; S.config = r.config;
  } catch (e) { return viewLogin(); }
  try { S.msgs = await api('/mensagens'); } catch (e) { S.msgs = []; }
  renderShell();
  if (S.user.trocar_senha) pwdModal(true);
  go(S.user.papel === 'gestor' ? 'painel' : 'fila');
  if (S.user.papel === 'sdr') api('/hoje').then((h) => setBadge(h.counts.devidos)).catch(() => {});
}

/* ---------- senha ---------- */
function pwdModal(forced) {
  modal(`<h2>${forced ? 'Crie a sua senha' : 'Trocar senha'}</h2>
    <p class="muted small">${forced ? 'No primeiro acesso é preciso trocar a senha provisória.' : 'Use pelo menos 6 caracteres.'}</p>
    <label class="field"><span>Senha atual</span><input type="password" id="p0" autocomplete="current-password"></label>
    <label class="field"><span>Nova senha</span><input type="password" id="p1" autocomplete="new-password"></label>
    <label class="field"><span>Repita a nova senha</span><input type="password" id="p2" autocomplete="new-password"></label>
    <div class="row" style="margin-top:18px">${forced ? '' : '<button class="btn sec grow" data-act="close">Cancelar</button>'}<button class="btn grow" data-act="pwdsave">Salvar</button></div>`, forced);
}
ACT.pwd = () => pwdModal(false);
ACT.close = () => closeModal();
ACT.pwdsave = async () => {
  const a = $('#p0').value, b = $('#p1').value, c = $('#p2').value;
  if (b !== c) return toast('As senhas novas não conferem', true);
  try { await api('/me/senha', { method: 'POST', body: { atual: a, nova: b } }); S.user.trocar_senha = 0; closeModal(); toast('Senha alterada'); } catch (e) { toast(e.message, true); }
};
ACT.logout = async () => { try { await api('/logout', { method: 'POST' }); } catch (e) { /* ok */ } logoutLocal(); };
ACT.nav = (t) => go(t.dataset.v);
ACT.open = (t) => { if (S.user.papel === 'gestor') leadModal(t.dataset.id); else go('fila', t.dataset.id); };

/* ---------- mensagens ---------- */
function renderTpl(text, lead) {
  return String(text || '')
    .replace(/\{nome\}/g, first(lead.nome))
    .replace(/\{nome_completo\}/g, lead.nome || '')
    .replace(/\{empresa\}/g, lead.empresa || '')
    .replace(/\{cidade\}/g, lead.cidade || '')
    .replace(/\{consumo\}/g, lead.consumo || '')
    .replace(/\{sdr\}/g, first(S.user.nome))
    .replace(/\{link\}/g, S.config.pdf_link || '')
    .replace(/[ \t]+\n/g, '\n').trim();
}
function msgPool(lead) {
  const esp = S.msgs.filter((m) => m.lote && lead && m.lote === lead.lote);
  return esp.length ? esp : S.msgs.filter((m) => !m.lote);
}
function pickMsg(rotate) {
  const f = S.fila, pool = msgPool(f.lead);
  const tpl = pool.find((t) => String(t.id) === String(S.tplId)) || pool[0];
  if (!tpl) { f.msgText = ''; return; }
  S.tplId = tpl.id;
  const n = tpl.variantes.length;
  S.varIdx = rotate ? (S.varIdx + 1) % n : Math.floor(Math.random() * n);
  f.msgText = renderTpl(tpl.variantes[S.varIdx], f.lead);
}

/* ---------- fila (SDR) ---------- */
VIEWS.fila = (forceId) => loadFila(forceId);
async function loadFila(forceId, voltando) {
  const stP = api('/stats/meu');
  let nx;
  if (forceId) {
    const r = await api('/leads/' + forceId);
    nx = { lead: r.lead, historico: r.historico.slice(0, 8), motivo: voltando ? 'voltou' : 'manual' };
  } else nx = await api('/fila/proxima?pular=' + S.skip.join(',') + '&lote=' + encodeURIComponent(S.lote));
  try { S.lotes = await api('/lotes'); } catch (e) { S.lotes = []; }
  S.stats = await stP;
  if (!nx.counts) nx.counts = (await api('/hoje')).counts;
  S.counts = nx.counts; setBadge(nx.counts.devidos);
  S.fila = { ...nx, canal: null, resultado: null, followup: 'auto', nota: '', valor: '', msgText: '' };
  if (S.fila.lead) pickMsg(false);
  drawFila();
}
function followupMs(v) {
  const h = 3600 * 1000, d = new Date();
  if (v === '2h') return Date.now() + 2 * h;
  if (v === 'amanha') { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); }
  if (v === '3d') return Date.now() + 72 * h;
  if (v === '7d') return Date.now() + 168 * h;
  if (v === 'nenhum') return null;
  return undefined;
}
function progRow(label, v, meta, cls) {
  const p = meta ? Math.min(100, Math.round((v / meta) * 100)) : 0;
  return `<div class="prog-row"><div class="row sp"><span>${label}</span><span>${num(v)} <span class="muted">/ ${num(meta)}</span></span></div><div class="prog ${cls}"><i style="width:${p}%"></i></div></div>`;
}
function drawFila() {
  const f = S.fila, st = S.stats, c = f.counts || {};
  const lid = f.lead ? f.lead.id : 0;
  if (S.lastLead !== lid) { S.lastLead = lid; window.scrollTo(0, 0); }
  const m = $('#main');
  const head = `
    <div class="top"><div><h1>Fila de trabalho</h1><div class="muted small">${c.devidos || 0} retornos agora · ${c.novos || 0} contatos novos na fila</div></div></div>
    ${S.lotes.length > 1 ? `<label class="field" style="margin:0 0 10px"><span>Campanha</span><select data-bind="lote"><option value="">Todas as campanhas</option>${S.lotes.map((x) => `<option value="${esc(x.lote)}" ${S.lote === x.lote ? 'selected' : ''}>${esc(x.lote)} (${x.novos} novos)</option>`).join('')}</select></label>` : ''}
    <div class="card" style="padding:14px 16px">
      ${progRow('Ligações hoje', st.hoje.ligacoes, st.metas.ligacoes, 'g')}
      ${progRow('WhatsApp hoje', st.hoje.whatsapp, st.metas.whatsapp, 'w')}
    </div>`;
  const voltar = `<button class="btn sec" data-act="back"${S.hist.length ? '' : ' disabled'}>${ic('back', 18)} Voltar</button>`;
  if (!f.lead) {
    m.innerHTML = head + `<div class="card empty" style="margin-top:14px"><div class="big">${ic('check', 34)}</div><h2>Fila zerada</h2>
      <p class="muted">Não há contatos novos nem retornos vencidos agora.${S.skip.length ? ' Alguns foram pulados nesta sessão.' : ''}</p>
      ${S.skip.length ? '<button class="btn sec" data-act="unskip">Rever os pulados</button>' : ''} ${S.hist.length ? voltar : ''}</div>`;
    return;
  }
  const l = f.lead;
  const motivo = f.motivo === 'followup'
    ? (l.followup_em < dayStart(new Date()) ? '<span class="chip bad">Retorno atrasado</span>' : '<span class="chip sun">Retorno de hoje</span>')
    : f.motivo === 'novo' ? '<span class="chip blue">Contato novo</span>' : f.motivo === 'voltou' ? '<span class="chip">Contato anterior</span>' : '<span class="chip">Aberto manualmente</span>';
  const lim = parseInt(S.config.wa_limite_dia) || 80;
  const resList = f.canal === 'whatsapp' ? RES_WA : RES_LIG;
  const pool = msgPool(l), tplOpts = pool.map((t) => `<option value="${t.id}" ${String(t.id) === String(S.tplId) ? 'selected' : ''}>${esc(t.titulo)}</option>`).join('');
  m.innerHTML = head + `
  <div class="card" style="margin-top:14px">
    <div class="pills" style="margin-bottom:10px">${motivo}${statusChip(l.status)}${l.tentativas ? `<span class="chip">${l.tentativas} tentativa${l.tentativas > 1 ? 's' : ''}</span>` : ''}</div>
    <div class="lead-name">${esc(l.nome)}</div>
    ${l.empresa ? `<div class="small" style="margin-top:2px"><b>${esc(l.empresa)}</b>${l.ramo ? ' · ' + esc(l.ramo) : ''}${l.porte ? ' · ' + esc(l.porte) : ''}</div>` : ''}
    <div class="row" style="margin-top:6px"><span class="lead-phone">${fmtPhone(l.telefone)}</span>
      <button class="btn ghost sm" data-act="copy" aria-label="Copiar número">${ic('copy', 18)}</button></div>
    <div class="muted small" style="margin-top:4px">${[l.cidade, l.consumo ? 'Consumo: ' + l.consumo : '', l.email].filter(Boolean).map(esc).join(' · ') || 'Sem mais dados'}</div>
    ${l.alt_tel ? `<div class="muted small" style="margin-top:4px">Outros números: ${esc(l.alt_tel)}</div>` : ''}
    ${l.obs ? `<div class="alert" style="margin-top:10px">${esc(l.obs)}</div>` : ''}
    <div class="actions">
      <button class="act call" data-act="call">${ic('phone', 28)}Ligar<small>${fmtPhone(l.telefone)}</small></button>
      <button class="act wa" id="wabtn" data-act="wa">${ic('chat', 28)}WhatsApp<small id="wasub">${st.hoje.whatsapp >= lim ? 'Limite do dia atingido' : 'Abrir conversa'}</small></button>
      <button class="act wacall" data-act="wacall">${ic('phone', 22)}Chamar no WhatsApp (voz)<small>abre a conversa, toque no telefone</small></button>
    </div>
    <div class="msgbox">
      <div class="row sp"><b class="small">Mensagem do WhatsApp</b><button class="btn ghost sm" data-act="rotate">${ic('refresh', 16)} Outra versão</button></div>
      ${pool.length > 1 ? `<select data-bind="tpl" style="margin-top:8px">${tplOpts}</select>` : ''}
      <textarea data-bind="msgText" placeholder="Escreva a mensagem">${esc(f.msgText)}</textarea>
      ${!S.config.pdf_link && /\{link\}/.test(JSON.stringify(S.msgs)) ? '<div class="tiny muted" style="margin-top:6px">Dica: o gestor pode definir o link do material em Ajustes para ele entrar automático nos textos.</div>' : ''}
    </div>
  </div>
  <div class="card">
    <h3>Registrar resultado</h3>
    <div class="seg" style="margin-top:10px"><button class="${f.canal === 'ligacao' ? 'on' : ''}" data-act="canal" data-v="ligacao">Ligação</button><button class="${f.canal === 'whatsapp' ? 'on' : ''}" data-act="canal" data-v="whatsapp">WhatsApp</button></div>
    ${f.canal ? `<div class="results">${resList.map((r) => `<button class="res ${r[2] || ''} ${f.resultado === r[0] ? 'on' : ''}" data-act="res" data-v="${r[0]}">${r[1]}</button>`).join('')}</div>` : '<p class="muted small" style="margin:10px 0 0">Toque em Ligar ou WhatsApp, ou escolha o canal acima para registrar.</p>'}
    ${f.resultado === 'venda' ? `<label class="field"><span>Valor da venda (opcional)</span><input type="number" inputmode="decimal" data-bind="valor" value="${esc(f.valor)}" placeholder="Ex.: 1500"></label>` : ''}
    ${f.canal && !['venda', 'sem_interesse', 'invalido'].includes(f.resultado) ? `<label class="field"><span>Próximo retorno</span>
      <select data-bind="followup">${[['auto', 'Automático (regra da equipe)'], ['2h', 'Em 2 horas'], ['amanha', 'Amanhã às 9h'], ['3d', 'Em 3 dias'], ['7d', 'Em 1 semana'], ['nenhum', 'Sem retorno']].map((o) => `<option value="${o[0]}" ${f.followup === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>` : ''}
    <label class="field"><span>Observação (opcional)</span><input type="text" data-bind="nota" value="${esc(f.nota)}" placeholder="Ex.: pediu para ligar depois das 18h"></label>
  </div>
  ${f.historico && f.historico.length ? `<div class="sec-title">Histórico</div><div class="card">${histHtml(f.historico)}</div>` : ''}
  <div class="row savebar">${voltar}<button class="btn sec" data-act="skip">${ic('skip', 18)} Pular</button><button class="btn grow" data-act="save">Salvar e próximo</button></div>`;
  updateWa();
}
function updateWa() {
  const b = $('#wabtn'); if (!b) return;
  const left = Math.ceil((S.waWait - Date.now()) / 1000), sub = $('#wasub');
  if (left > 0) { b.disabled = true; if (sub) sub.textContent = 'Aguarde ' + left + 's para o próximo envio'; }
  else if (b.disabled) {
    b.disabled = false;
    const lim = parseInt(S.config.wa_limite_dia) || 80;
    if (sub) sub.textContent = S.stats && S.stats.hoje.whatsapp >= lim ? 'Limite do dia atingido' : 'Abrir conversa';
  }
}
setInterval(updateWa, 1000);

ACT.call = () => {
  const f = S.fila;
  const a = document.createElement('a'); a.href = 'tel:+' + f.lead.telefone;
  document.body.appendChild(a); a.click(); a.remove();
  f.canal = 'ligacao'; f.viaWa = false; if (!RES_LIG.some((r) => r[0] === f.resultado)) f.resultado = null;
  drawFila();
};
ACT.wacall = () => {
  const f = S.fila;
  const url = isMobile() ? `https://wa.me/${f.lead.telefone}` : `https://web.whatsapp.com/send?phone=${f.lead.telefone}`;
  window.open(url, isMobile() ? '_blank' : 'sdrflow_wa');
  f.canal = 'ligacao'; f.viaWa = true; if (!RES_LIG.some((r) => r[0] === f.resultado)) f.resultado = null;
  toast('Na conversa, toque no ícone de telefone para ligar');
  drawFila();
};
ACT.wa = () => {
  const f = S.fila;
  if (Date.now() < S.waWait) return;
  const lim = parseInt(S.config.wa_limite_dia) || 80;
  if (S.stats.hoje.whatsapp >= lim && !confirm(`Você já enviou ${S.stats.hoje.whatsapp} mensagens hoje (limite ${lim}). Enviar mesmo assim?`)) return;
  const txt = encodeURIComponent(f.msgText || '');
  const url = isMobile() ? `https://wa.me/${f.lead.telefone}?text=${txt}` : `https://web.whatsapp.com/send?phone=${f.lead.telefone}&text=${txt}`;
  window.open(url, isMobile() ? '_blank' : 'sdrflow_wa');
  f.canal = 'whatsapp'; if (!RES_WA.some((r) => r[0] === f.resultado)) f.resultado = null;
  drawFila();
};
ACT.copy = async () => {
  try { await navigator.clipboard.writeText(fmtPhone(S.fila.lead.telefone)); toast('Número copiado'); } catch (e) { toast('Não foi possível copiar', true); }
};
ACT.rotate = () => { pickMsg(true); drawFila(); };
ACT.canal = (t) => {
  const f = S.fila; f.canal = t.dataset.v;
  const list = f.canal === 'whatsapp' ? RES_WA : RES_LIG;
  if (!list.some((r) => r[0] === f.resultado)) f.resultado = null;
  drawFila();
};
ACT.res = (t) => { S.fila.resultado = t.dataset.v; drawFila(); };
const lembrar = (id) => { S.hist = S.hist.filter((x) => x !== id).concat(id).slice(-50); };
ACT.skip = () => { lembrar(S.fila.lead.id); S.skip.push(S.fila.lead.id); loadFila(); };
ACT.back = async (t) => {
  const id = S.hist.pop();
  if (!id) return;
  t.disabled = true;
  S.skip = S.skip.filter((x) => x !== id);
  try { await loadFila(id, true); }
  catch (e) { toast(e.message, true); await loadFila(); }
};
ACT.unskip = () => { S.skip = []; loadFila(); };
ACT.save = async (t) => {
  const f = S.fila;
  if (!f.canal || !f.resultado) return toast('Escolha o canal e o resultado', true);
  const body = { canal: f.canal, resultado: f.resultado, nota: ((f.viaWa && f.canal === 'ligacao' ? '[Ligação pelo WhatsApp] ' : '') + (f.nota || '')).trim(), origem: f.motivo === 'followup' ? 'followup' : null };
  if (f.resultado === 'venda' && f.valor) body.valor = parseFloat(String(f.valor).replace(',', '.'));
  const fu = followupMs(f.followup);
  if (fu !== undefined) body.followup_em = fu;
  t.disabled = true;
  try {
    const r = await api(`/leads/${f.lead.id}/registrar`, { method: 'POST', body });
    if (f.canal === 'whatsapp' && f.resultado === 'enviado') S.waWait = Date.now() + (parseInt(S.config.wa_intervalo_s) || 25) * 1000;
    toast(r.status === 'venda' ? 'Venda registrada. Parabéns!' : 'Salvo');
    S.skip = [];
    lembrar(f.lead.id);
    await loadFila();
  } catch (e) { toast(e.message, true); t.disabled = false; }
};

document.addEventListener('input', (e) => {
  const k = e.target.dataset && e.target.dataset.bind; if (!k || !S.fila) return;
  if (k === 'lote') { S.lote = e.target.value; S.skip = []; loadFila(); return; }
  if (k === 'tpl') { S.tplId = e.target.value; pickMsg(false); drawFila(); return; }
  S.fila[k] = e.target.value;
});

/* ---------- hoje ---------- */
VIEWS.hoje = async () => {
  const h = await api('/hoje');
  setBadge(h.counts.devidos);
  const ini = dayStart(new Date());
  const atras = h.followups.filter((l) => l.followup_em < ini);
  const hoje = h.followups.filter((l) => l.followup_em >= ini);
  const row = (l) => `<div class="list-item" data-act="open" data-id="${l.id}"><div class="ava">${esc(first(l.nome)[0] || '?')}</div>
    <div class="grow"><b>${esc(l.nome)}</b>${l.empresa ? `<div class="small">${esc(l.empresa)}</div>` : ''}<div class="muted small">${fmtPhone(l.telefone)}${l.cidade ? ' · ' + esc(l.cidade) : ''}</div></div>
    <div style="text-align:right">${statusChip(l.status)}<div class="tiny muted" style="margin-top:4px">${when(l.followup_em)}</div></div></div>`;
  const sec = (t, arr) => arr.length ? `<div class="sec-title">${t} (${arr.length})</div><div class="card" style="padding:6px 14px">${arr.map(row).join('')}</div>` : '';
  $('#main').innerHTML = `<div class="top"><div><h1>Hoje</h1><div class="muted small">Seus retornos e follow-ups</div></div></div>
    <div class="kpis"><div class="kpi ${atras.length ? 'hl' : ''}"><div class="l">Atrasados</div><div class="v">${atras.length}</div></div>
    <div class="kpi"><div class="l">Para hoje</div><div class="v">${hoje.length}</div></div>
    <div class="kpi"><div class="l">Contatos novos</div><div class="v">${h.counts.novos}</div></div>
    <div class="kpi"><div class="l">Agendados</div><div class="v">${h.proximos.length}${h.proximos.length >= 20 ? '+' : ''}</div></div></div>
    ${h.followups.length ? '<button class="btn block" style="margin-top:14px" data-act="nav" data-v="fila">Começar pela fila</button>' : ''}
    ${sec('Atrasados', atras)}${sec('Hoje', hoje)}
    ${!h.followups.length ? '<div class="card empty" style="margin-top:14px"><div class="big">' + ic('check', 34) + '</div><h2>Tudo em dia</h2><p class="muted">Nenhum retorno pendente para hoje.</p></div>' : ''}
    ${sec('Próximos retornos', h.proximos)}`;
};

/* ---------- números (SDR) ---------- */
function barsDias(arr) {
  const max = Math.max(1, ...arr.map((d) => d.ligacoes + d.whatsapp));
  return `<div class="bars">${arr.map((d) => { const t = d.ligacoes + d.whatsapp; return `<div title="${d.ligacoes} ligações, ${d.whatsapp} WhatsApp"><b>${t || ''}</b><i style="height:${Math.round((t / max) * 100)}%"></i><em>${d.dia.slice(3)}/${d.dia.slice(0, 2)}</em></div>`; }).join('')}</div>`;
}
function hoursHeat(h) {
  const max = Math.max(1, ...h);
  return `<div class="hours">${h.map((v, i) => `<div class="${v ? 'a' : ''}" style="${v ? 'opacity:' + (0.3 + 0.7 * v / max).toFixed(2) : ''}" title="${i}h: ${v}"></div>`).join('')}</div><div class="hlabels"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>`;
}
S.nm = S.nm || { de: '', ate: '', canal: '', res: '', q: '', notas: false, itens: [], total: 0 };
const fdia = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const NM_RES = [['nao_atendeu', 'Não atendeu'], ['caixa_postal', 'Caixa postal'], ['falou', 'Falou com o cliente'], ['respondeu', 'Respondeu (WhatsApp)'], ['enviado', 'Mensagem enviada'], ['interessado', 'Interessado'], ['proposta', 'Proposta enviada'], ['venda', 'Venda fechada'], ['sem_interesse', 'Sem interesse'], ['invalido', 'Número inválido']];
VIEWS.numeros = async () => {
  const n = S.nm; if (!n.de) { n.de = hojeISO(); n.ate = hojeISO(); }
  $('#main').innerHTML = `<div class="top"><div><h1>Meus números</h1><div class="muted small">Seu desempenho e todos os seus registros</div></div></div>
  <div class="card" style="margin-bottom:12px"><div class="row wrap" style="gap:8px"><input type="date" id="nde" value="${n.de}" style="width:auto"><span class="small muted">até</span><input type="date" id="nate" value="${n.ate}" style="width:auto">
    <select id="ncanal" style="width:auto"><option value="">Ligações e WhatsApp</option><option value="ligacao" ${n.canal === 'ligacao' ? 'selected' : ''}>Só ligações</option><option value="whatsapp" ${n.canal === 'whatsapp' ? 'selected' : ''}>Só WhatsApp</option></select></div>
    <div class="chips" style="margin-top:8px"><button class="fchip" data-act="nmper" data-v="hoje">Hoje</button><button class="fchip" data-act="nmper" data-v="ontem">Ontem</button><button class="fchip" data-act="nmper" data-v="7">7 dias</button><button class="fchip" data-act="nmper" data-v="mes">Este mês</button><button class="fchip" data-act="nmper" data-v="30">30 dias</button></div></div>
  <div id="nbody"><p class="muted">Carregando…</p></div>`;
  const ch = () => { n.de = $('#nde').value || hojeISO(); n.ate = $('#nate').value || n.de; n.canal = $('#ncanal').value; loadNum(); };
  $('#nde').addEventListener('change', ch); $('#nate').addEventListener('change', ch); $('#ncanal').addEventListener('change', ch);
  loadNum();
};
ACT.nmper = (t) => {
  const v = t.dataset.v, n = S.nm, d = (o) => new Date(Date.now() - 3 * 3600 * 1000 - o * 86400000).toISOString().slice(0, 10);
  if (v === 'hoje') { n.de = d(0); n.ate = d(0); } else if (v === 'ontem') { n.de = d(1); n.ate = d(1); } else if (v === '7') { n.de = d(6); n.ate = d(0); } else if (v === '30') { n.de = d(29); n.ate = d(0); } else { n.de = d(0).slice(0, 8) + '01'; n.ate = d(0); }
  $('#nde').value = n.de; $('#nate').value = n.ate; loadNum();
};
ACT.nmres = (t) => { S.nm.res = S.nm.res === t.dataset.v ? '' : t.dataset.v; loadNum(true); };
ACT.nmmais = () => loadReg(true);
async function loadNum(soLista) {
  const n = S.nm, box = $('#nbody'); if (!box) return;
  try {
    if (!soLista) n.s = await api('/stats/meu?' + new URLSearchParams({ de: n.de, ate: n.ate, canal: n.canal }));
  } catch (e) { box.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  const s = n.s, p = s.periodo, h = s.hoje, tb = p.tab || {};
  const k = (l, v, sub, hl) => `<div class="kpi ${hl ? 'hl' : ''}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${sub || ' '}</div></div>`;
  const ro = !n.de ? '' : (n.de === n.ate ? fdia(n.de) : fdia(n.de) + ' a ' + fdia(n.ate));
  box.innerHTML = `<div class="card">${progRow('Ligações hoje', h.ligacoes, s.metas.ligacoes, 'g')}${progRow('WhatsApp enviados hoje', h.whatsapp, s.metas.whatsapp, 'w')}</div>
  <div class="sec-title">Resumo do período · ${esc(ro)}</div>
  <div class="kpis">
    ${k('Contatos trabalhados', num(p.contatos))}${k('Ligações', num(p.ligacoes), pct(p.atendidas, p.ligacoes) + ' atendidas')}${k('WhatsApp enviados', num(p.whatsapp), p.respostas + ' respostas')}${k('Follow-ups feitos', num(p.followups))}
    ${k('Interessados', num(p.interessados))}${k('Propostas', num(p.propostas))}${k('Vendas', num(p.vendas), p.valor ? money(p.valor) : '', true)}${k('Sem interesse', num(tb.sem_interesse || 0))}
    ${k('Não atendeu', num(tb.nao_atendeu || 0))}${k('Caixa postal', num(tb.caixa_postal || 0))}${k('Número inválido', num(tb.invalido || 0))}${k('Falou com o cliente', num(tb.falou || 0))}
  </div>
  <div class="sec-title">Meus registros</div>
  <div class="chips"><button class="fchip ${n.res ? '' : 'on'}" data-act="nmres" data-v="">Todos</button>${NM_RES.filter(([r]) => tb[r]).map(([r, l]) => `<button class="fchip ${n.res === r ? 'on' : ''}" data-act="nmres" data-v="${r}">${l} <b>${tb[r]}</b></button>`).join('')}</div>
  <div class="row wrap" style="gap:8px;margin:10px 0"><input type="search" id="nq" placeholder="Buscar nome, telefone, empresa ou anotação" value="${esc(n.q)}" style="flex:1;min-width:200px"><label class="row" style="gap:6px"><input type="checkbox" id="nnotas" ${n.notas ? 'checked' : ''} style="width:auto"> <span class="small">Só com anotação</span></label></div>
  <div class="card" style="padding:6px 14px" id="nlista"></div><div id="nmais"></div>
  <div class="sec-title">Contatos por dia</div><div class="card">${barsDias(s.porDia)}</div>
  <div class="sec-title">Atividade por hora</div><div class="card">${hoursHeat(s.horas)}</div>`;
  let tm; $('#nq').addEventListener('input', (e) => { clearTimeout(tm); tm = setTimeout(() => { n.q = e.target.value; loadReg(); }, 350); });
  $('#nnotas').addEventListener('change', (e) => { n.notas = e.target.checked; loadReg(); });
  loadReg();
}
async function loadReg(mais) {
  const n = S.nm, box = $('#nlista'); if (!box) return;
  const p = new URLSearchParams({ de: n.de, ate: n.ate, limit: 50, offset: mais ? n.itens.length : 0 });
  if (n.canal) p.set('canal', n.canal); if (n.res) p.set('resultado', n.res); if (n.q) p.set('q', n.q); if (n.notas) p.set('so_notas', '1');
  try {
    const r = await api('/atividades?' + p);
    n.itens = mais ? n.itens.concat(r.itens) : r.itens; n.total = r.total;
  } catch (e) { box.innerHTML = `<p class="muted small" style="padding:8px 0">${esc(e.message)}</p>`; return; }
  box.innerHTML = n.itens.length ? n.itens.map((a) => atvRow(a)).join('') : '<p class="muted small" style="padding:10px 0">Nenhum registro com esses filtros.</p>';
  const m = $('#nmais'); if (m) m.innerHTML = n.total > n.itens.length ? `<button class="btn sec block" style="margin-top:10px" data-act="nmmais">Carregar mais (${n.itens.length} de ${n.total})</button>` : (n.total ? `<div class="tiny muted" style="text-align:center;margin-top:8px">${n.total} registro${n.total === 1 ? '' : 's'}</div>` : '');
}

/* ---------- contatos ---------- */
VIEWS.contatos = async () => {
  const g = S.user.papel === 'gestor';
  $('#main').innerHTML = `<div class="top"><div><h1>Contatos</h1><div class="muted small">${g ? 'Importe a base, distribua e acompanhe' : 'Seus contatos e histórico'}</div></div></div>
  ${g ? '<div id="imp"></div><div id="dist"></div><div id="lotesbox"></div>' : ''}
  <div class="card" style="margin-top:14px">
    <div class="row wrap" style="gap:8px"><input type="search" id="lq" placeholder="Buscar nome, telefone ou cidade" value="${esc(S.lf.q)}" style="flex:1;min-width:180px">
      <select id="ls" style="width:auto"><option value="">Todos os status</option>${Object.keys(STATUS).map((k) => `<option value="${k}" ${S.lf.status === k ? 'selected' : ''}>${STATUS[k][0]}</option>`).join('')}</select>
      <select id="lt" style="width:auto"><option value="">Todas as listas</option></select>
      ${g ? '<select id="lo" style="width:auto"><option value="">Todas as SDRs</option><option value="sem">Sem dono</option></select>' : ''}
      ${g ? `<select id="lten" style="width:auto"><option value="">Qualquer nº de tentativas</option>${[['0', 'Sem tentativa (virgem)'], ['1', '1 tentativa'], ['2', '2 tentativas'], ['3', '3 ou mais tentativas']].map(([v, l]) => `<option value="${v}" ${S.lf.tent === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="ltab" style="width:auto"><option value="">Qualquer última tabulação</option><option value="__nenhuma" ${S.lf.tab === '__nenhuma' ? 'selected' : ''}>Nunca tabulado</option>${MOTIVOS.map((m) => `<option value="${m[0]}" ${S.lf.tab === m[0] ? 'selected' : ''}>${m[1]}</option>`).join('')}</select>` : ''}</div>
    <div id="ll" style="margin-top:8px"></div></div>`;
  if (g) { drawImport(); drawDist(); drawLotes(); const us = S.users || (S.users = await api('/usuarios')); $('#lo').innerHTML += us.filter((u) => u.papel === 'sdr' && u.ativo).map((u) => `<option value="${u.id}" ${String(S.lf.owner) === String(u.id) ? 'selected' : ''}>${esc(u.nome)}</option>`).join(''); if (S.lf.owner) $('#lo').value = S.lf.owner; }
  api('/lotes').then((ls) => { const sel = $('#lt'); if (!sel) return; sel.innerHTML += ls.map((x) => `<option value="${esc(x.lote)}" ${S.lf.lote === x.lote ? 'selected' : ''}>${esc(x.lote)} (${x.total})</option>`).join(''); });
  $('#lt').addEventListener('change', (e) => { S.lf.lote = e.target.value; S.lf.offset = 0; loadLeads(); });
  let t;
  $('#lq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { S.lf.q = e.target.value; S.lf.offset = 0; loadLeads(); }, 300); });
  $('#ls').addEventListener('change', (e) => { S.lf.status = e.target.value; S.lf.offset = 0; loadLeads(); });
  if (g) $('#lo').addEventListener('change', (e) => { S.lf.owner = e.target.value; S.lf.offset = 0; loadLeads(); });
  if (g) { $('#lten').addEventListener('change', (e) => { S.lf.tent = e.target.value; S.lf.offset = 0; loadLeads(); }); $('#ltab').addEventListener('change', (e) => { S.lf.tab = e.target.value; S.lf.offset = 0; loadLeads(); }); }
  loadLeads();
};
async function loadLeads(append) {
  const f = S.lf, p = new URLSearchParams({ limit: 40, offset: f.offset });
  if (f.q) p.set('q', f.q); if (f.status) p.set('status', f.status); if (f.owner) p.set('owner', f.owner); if (f.lote) p.set('lote', f.lote); if (f.tent) p.set('tent', f.tent); if (f.tab) p.set('tab', f.tab);
  const r = await api('/leads?' + p);
  const g = S.user.papel === 'gestor';
  const rows = r.leads.map((l) => {
    const inner = `<div class="ava">${esc(first(l.nome)[0] || '?')}</div>
    <div class="grow"><b>${esc(l.nome)}</b>${l.empresa ? `<div class="small">${esc(l.empresa)}</div>` : ''}<div class="muted small">${fmtPhone(l.telefone)}${l.cidade ? ' · ' + esc(l.cidade) : ''}${g ? ' · ' + esc(l.owner_nome || 'sem dono') : ''}</div></div>${statusChip(l.status)}`;
    return g ? `<div class="list-item" style="cursor:default"><label class="selwrap"><input type="checkbox" class="selbox" data-id="${l.id}"></label><div class="open-area" data-act="open" data-id="${l.id}">${inner}</div></div>`
      : `<div class="list-item" data-act="open" data-id="${l.id}">${inner}</div>`;
  }).join('');
  S.lfTotal = r.total;
  const box = $('#ll'); if (!box) return;
  const more = f.offset + 40 < r.total ? '<button class="btn sec block" style="margin-top:10px" data-act="more">Carregar mais</button>' : '';
  const html = (append ? box.dataset.html || '' : '') + rows;
  box.dataset.html = html;
  const tools = g && html ? `<div class="row wrap seltools"><button class="btn sec sm" data-act="selall">Selecionar visíveis</button><button class="btn sec sm hide" id="btnselclr" data-act="selclr">Limpar seleção</button><button class="btn sm" id="btnselmov" data-act="movsel" disabled>Mover selecionados</button><button class="btn sm" data-act="movfiltro">Mover todos do filtro</button><button class="btn danger sm" id="btnseldel" data-act="delsel" disabled>Excluir selecionados</button><button class="btn danger sm" data-act="delfiltro">Excluir todos do filtro</button></div>` : '';
  box.innerHTML = `<div class="muted tiny" style="margin:4px 0">${num(r.total)} contato${r.total === 1 ? '' : 's'}</div>${tools}${html || '<p class="muted">Nenhum contato encontrado.</p>'}${more}`;
  box.querySelectorAll('.selbox').forEach((c) => { c.checked = S.sel.has(Number(c.dataset.id)); });
  updSel();
}
ACT.more = () => { S.lf.offset += 40; loadLeads(true); };

const fdt = (ms) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const CANAL_L = { ligacao: 'Ligação', whatsapp: 'WhatsApp', nota: 'Nota' };
S.ints = {};
const editBtn = (h) => { if (!h.id || S.user.papel !== 'gestor') return ''; S.ints[h.id] = h; return ` <button class="lnk" data-act="editint" data-id="${h.id}">Editar</button>`; };
function histHtml(list) {
  if (!list || !list.length) return '<p class="muted small">Nenhuma interação ainda.</p>';
  return `<div class="hist">${list.map((h) => h.canal === 'movimento' ? `<div class="h"><b>↔ ${esc(h.nota)}</b><div class="muted tiny">${h.user_nome ? 'por ' + esc(h.user_nome) + ' · ' : ''}${fdt(h.criado_em)}</div></div>` : `<div class="h ${h.resultado === 'venda' ? 'venda' : ''}"><b>${CANAL_L[h.canal] || h.canal}</b> · ${RES_LABEL[h.resultado] || h.resultado}${h.valor ? ' · <b>' + money(h.valor) + '</b>' : ''}${h.origem === 'followup' ? ' <span class="chip">retorno</span>' : ''}
    <div class="muted tiny">${esc(h.user_nome || h.sdr_nome || '')} · ${fdt(h.criado_em)}${editBtn(h)}</div>${h.nota ? `<div class="nota">${esc(h.nota)}</div>` : ''}</div>`).join('')}</div>`;
}
function leadInfo(l) {
  const rows = [['Empresa', l.empresa], ['CNPJ', l.cnpj], ['Ramo', l.ramo], ['Porte', l.porte], ['E-mail', l.email], ['Outro telefone', l.alt_tel ? fmtPhone(l.alt_tel) : ''], ['Campanha', l.lote],
    ['Tentativas', l.tentativas], ['Último contato', l.ultimo_contato ? fdt(l.ultimo_contato) : ''], ['Próximo retorno', l.followup_em ? fdt(l.followup_em) : ''], ['Valor da venda', l.valor_venda ? money(l.valor_venda) : ''], ['Observações', l.obs]]
    .filter((r) => r[1] !== null && r[1] !== undefined && r[1] !== '' && r[1] !== 0);
  return rows.length ? `<div class="info">${rows.map((r) => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('')}</div>` : '';
}
async function leadModal(id) {
  const r = await api('/leads/' + id), l = r.lead;
  const us = S.users || (S.users = await api('/usuarios'));
  modal(`<div class="row sp"><h2>${esc(l.nome)}</h2>${statusChip(l.status)}</div>
    <div class="muted" style="margin-top:4px">${fmtPhone(l.telefone)}${l.cidade ? ' · ' + esc(l.cidade) : ''}${l.consumo ? ' · ' + esc(l.consumo) : ''}</div>
    ${leadInfo(l)}
    <label class="field"><span>Responsável</span><select id="own"><option value="">Sem dono</option>${us.filter((u) => u.papel === 'sdr' && u.ativo).map((u) => `<option value="${u.id}" ${l.owner_id === u.id ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></label>
    <div class="sec-title">Histórico</div>
    ${histHtml(r.historico)}
    ${S.user.papel === 'gestor' ? `<button class="btn danger sm block" style="margin-top:14px" data-act="dellead" data-id="${l.id}" data-nome="${esc(l.nome)}" data-tel="${esc(fmtPhone(l.telefone))}">Excluir este contato</button>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn sec grow" data-act="close">Fechar</button><button class="btn grow" data-act="assign" data-id="${l.id}">Salvar responsável</button></div>`);
}
ACT.assign = async (t) => {
  try { await api(`/leads/${t.dataset.id}/atribuir`, { method: 'PUT', body: { owner_id: $('#own').value || null } }); closeModal(); toast('Responsável atualizado'); S.lf.offset = 0; loadLeads(); } catch (e) { toast(e.message, true); }
};

/* ---------- exclusão (gestor) ---------- */
async function drawLotes() {
  const box = $('#lotesbox'); if (!box) return;
  let ls = []; try { ls = await api('/lotes'); } catch (e) { return; }
  if (!ls.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<details class="card lotes"><summary><b>Listas importadas</b> <span class="muted small">(${ls.length}) · excluir listas</span></summary>
    <p class="muted small" style="margin:8px 0 4px">“Não trabalhados” são os contatos novos, sem nenhuma ligação ou mensagem registrada.</p>
    ${ls.map((x) => `<div class="lote-row"><div class="grow"><b>${esc(x.lote)}</b><div class="muted tiny">${num(x.total)} contatos · ${num(x.limpos)} não trabalhados · ${num(x.total - x.limpos)} trabalhados · ${num(x.vendas)} venda${x.vendas === 1 ? '' : 's'}</div></div>
      <button class="btn sec sm" data-act="dellote" data-modo="limpos" data-lote="${esc(x.lote)}" ${x.limpos ? '' : 'disabled'}>Só não trabalhados</button>
      <button class="btn danger sm" data-act="dellote" data-modo="tudo" data-lote="${esc(x.lote)}">Tudo</button></div>`).join('')}</details>`;
}
function updSel() {
  const n = S.sel.size, b = $('#btnseldel'), c = $('#btnselclr'), mv = $('#btnselmov');
  if (mv) { mv.disabled = !n; mv.textContent = n ? `Mover selecionados (${num(n)})` : 'Mover selecionados'; }
  if (b) { b.disabled = !n; b.textContent = n ? `Excluir selecionados (${num(n)})` : 'Excluir selecionados'; }
  if (c) c.classList.toggle('hide', !n);
}
ACT.selall = () => { document.querySelectorAll('.selbox').forEach((c) => { c.checked = true; S.sel.add(Number(c.dataset.id)); }); updSel(); };
ACT.selclr = () => { S.sel.clear(); document.querySelectorAll('.selbox').forEach((c) => { c.checked = false; }); updSel(); };

async function abrirExclusao(cfg) {
  S.del = { ...cfg, tr: !!cfg.tr, sim: null };
  await simularExclusao();
}
async function simularExclusao() {
  const d = S.del, r = d.mk(d.tr);
  try { d.sim = await api(r.path, { method: 'POST', body: { ...r.body, simular: true } }); } catch (e) { toast(e.message, true); return; }
  drawExclusao();
}
const exigeTexto = (d) => d.sim.alvo >= 100 || (d.tr && d.sim.trabalhados > 0 && d.sim.alvo > 1);
function drawExclusao() {
  const d = S.del, s = d.sim, pl = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
  const aviso = s.alvo
    ? `<div class="card flat" style="margin-top:12px;border-color:var(--bad)"><b>Serão excluídos ${pl(s.alvo, 'contato', 'contatos')}</b>${d.tr && s.interacoes ? ` e ${pl(s.interacoes, 'registro de ligação/mensagem/nota', 'registros de ligação/mensagem/nota')}` : ''}.
        <div class="small" style="margin-top:6px">Não dá para desfazer. Os telefones excluídos poderão ser importados de novo.${d.tr && s.interacoes ? ' Os números do Painel que vieram desses registros deixam de contar.' : ''}</div></div>`
    : `<div class="card flat" style="margin-top:12px">Nada para excluir com estas opções.</div>`;
  modal(`<h2>${esc(d.titulo)}</h2>${d.desc ? `<div class="muted small" style="margin-top:4px">${esc(d.desc)}</div>` : ''}
    <div class="small" style="margin-top:10px">Encontrados: <b>${num(s.total)}</b> · não trabalhados: <b>${num(s.limpos)}</b> · já trabalhados: <b>${num(s.trabalhados)}</b>${s.vendas ? ` (<b>${num(s.vendas)}</b> venda${s.vendas === 1 ? '' : 's'})` : ''}</div>
    ${d.fixo ? '' : `<label class="chk"><input type="checkbox" id="dxtr" ${d.tr ? 'checked' : ''}> <span>Incluir também os já trabalhados <span class="muted">(apaga o histórico de ligações e mensagens deles)</span></span></label>`}
    ${aviso}
    ${d.tr && s.vendas ? `<label class="chk"><input type="checkbox" id="dxv"> <span>Sei que isso apaga ${pl(s.vendas, 'venda registrada', 'vendas registradas')}</span></label>` : ''}
    ${s.alvo && exigeTexto(d) ? `<label class="field"><span>Para confirmar, digite EXCLUIR</span><input type="text" id="dxt" autocomplete="off" autocapitalize="characters" placeholder="EXCLUIR"></label>` : ''}
    <div class="row" style="margin-top:16px"><button class="btn sec grow" data-act="close">Cancelar</button><button class="btn danger grow" id="dxgo" data-act="dodel" disabled>Excluir</button></div>`);
  validarExclusao();
}
function validarExclusao() {
  const d = S.del, b = $('#dxgo'); if (!d || !b) return;
  const t = $('#dxt'), v = $('#dxv');
  b.disabled = !d.sim.alvo || (t && t.value.trim().toUpperCase() !== 'EXCLUIR') || (v && !v.checked);
}
ACT.dodel = async (t) => {
  const d = S.del; if (!d) return;
  t.disabled = true;
  const r = d.mk(d.tr);
  try {
    const out = await api(r.path, { method: 'POST', body: { ...r.body, confirmar_vendas: !!$('#dxv') && $('#dxv').checked } });
    closeModal();
    toast(`${num(out.excluidos)} contato${out.excluidos === 1 ? '' : 's'} excluído${out.excluidos === 1 ? '' : 's'}`);
    S.sel.clear(); S.del = null;
    try { const ls = await api('/lotes'); if (S.lf.lote && !ls.some((x) => x.lote === S.lf.lote)) S.lf.lote = ''; if (S.lote && !ls.some((x) => x.lote === S.lote)) S.lote = ''; } catch (e) { /* ok */ }
    S.lf.offset = 0; S.stats = null;
    if (S.view === 'contatos') VIEWS.contatos(); else go('contatos');
  } catch (e) { toast(e.message, true); t.disabled = false; }
};
ACT.dellote = (t) => {
  const lote = t.dataset.lote;
  abrirExclusao({ titulo: 'Excluir lista', desc: lote, tr: t.dataset.modo === 'tudo', mk: (tr) => ({ path: '/lotes/excluir', body: { lote, modo: tr ? 'tudo' : 'limpos' } }) });
};
ACT.dellead = (t) => {
  const id = Number(t.dataset.id);
  abrirExclusao({ titulo: 'Excluir contato', desc: `${t.dataset.nome} · ${t.dataset.tel}`, tr: true, fixo: true, mk: () => ({ path: '/leads/excluir', body: { ids: [id], incluir_trabalhados: true } }) });
};
ACT.delsel = () => {
  const ids = [...S.sel]; if (!ids.length) return;
  abrirExclusao({ titulo: 'Excluir contatos selecionados', desc: `${num(ids.length)} selecionado${ids.length === 1 ? '' : 's'}`, tr: false, mk: (tr) => ({ path: '/leads/excluir', body: { ids, incluir_trabalhados: tr } }) });
};
function filtroAtual() {
  const f = S.lf, filtro = {}, partes = [];
  if (f.q) { filtro.q = f.q; partes.push('busca: “' + f.q + '”'); }
  if (f.status) { filtro.status = f.status; partes.push('status: ' + ((STATUS[f.status] || [f.status])[0])); }
  if (f.owner) { filtro.owner = f.owner; partes.push(f.owner === 'sem' ? 'sem dono' : 'SDR: ' + (((S.users || []).find((u) => String(u.id) === String(f.owner)) || {}).nome || f.owner)); }
  if (f.lote) { filtro.lote = f.lote; partes.push('lista: ' + f.lote); }
  if (f.tent !== '' && f.tent !== undefined) { filtro.tent = f.tent; partes.push(({ 0: 'sem tentativa', 1: '1 tentativa', 2: '2 tentativas', 3: '3+ tentativas' })[f.tent]); }
  if (f.tab) { filtro.tab = f.tab; partes.push('última tabulação: ' + (f.tab === '__nenhuma' ? 'nunca tabulado' : (RES_LABEL[f.tab] || f.tab))); }
  return { filtro, partes };
}
ACT.delfiltro = () => {
  const f = S.lf, filtro = {};
  const filtro0 = filtroAtual(); Object.assign(filtro, filtro0.filtro);
  if (!Object.keys(filtro).length) { toast('Aplique um filtro (lista, status, SDR, tentativas, tabulação ou busca) para excluir em massa', true); return; }
  const partes = filtro0.partes;
  abrirExclusao({ titulo: 'Excluir todos os contatos do filtro', desc: partes.join(' · '), tr: false, mk: (tr) => ({ path: '/leads/excluir', body: { filtro, incluir_trabalhados: tr } }) });
};
document.addEventListener('change', (e) => {
  const t = e.target; if (!t || !t.classList) return;
  if (t.classList.contains('selbox')) { const id = Number(t.dataset.id); if (t.checked) S.sel.add(id); else S.sel.delete(id); updSel(); }
  else if (t.id === 'dxtr' && S.del) { S.del.tr = t.checked; simularExclusao(); }
  else if (t.id === 'dxv') validarExclusao();
});
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'dxt') validarExclusao(); if (e.target && e.target.id === 'mvlista' && S.mv) { S.mv.lista = e.target.value; const g = $('#mvgo'); if (g) g.disabled = true; clearTimeout(S.mvT); S.mvT = setTimeout(mvPreview, 450); } });

/* ---------- mover contatos para outro SDR (gestor) ---------- */
ACT.movsel = () => { const ids = [...S.sel]; if (!ids.length) return; abrirMover({ titulo: 'Mover contatos selecionados', desc: `${num(ids.length)} contato${ids.length === 1 ? '' : 's'} selecionado${ids.length === 1 ? '' : 's'}`, base: { ids }, qtd: ids.length }); };
ACT.movfiltro = () => {
  const f = filtroAtual();
  if (!Object.keys(f.filtro).length) { toast('Aplique um filtro (lista, status, SDR, tentativas, tabulação ou busca) para mover em massa', true); return; }
  abrirMover({ titulo: 'Mover todos os contatos do filtro', desc: f.partes.join(' · '), base: { filtro: f.filtro }, qtd: S.lfTotal });
};
async function abrirMover(cfg) {
  const us = S.users || (S.users = await api('/usuarios'));
  S.mv = { ...cfg, sdrs: us.filter((u) => u.papel === 'sdr' && u.ativo), sel: [], modo: 'dividir', evitar: true, nl: false, lista: '', vir: true, prev: null, seq: 0 };
  if (cfg.sel) S.mv.sel = cfg.sel.filter((id) => S.mv.sdrs.some((u) => u.id === id));
  drawMover();
}
function mvBody(m, simular) {
  const b = { ...m.base, destinos: m.sel, modo: m.modo, evitar_quem_ligou: m.evitar };
  if (m.nl && m.lista.trim()) { b.nova_lista = m.lista.trim(); b.so_sem_tentativa = m.vir; }
  if (simular) b.simular = true;
  return b;
}
function mvDest() {
  const m = S.mv;
  if (m.modo === 'um') return `<select id="mvone"><option value="">Escolha o SDR</option>${m.sdrs.map((u) => `<option value="${u.id}" ${m.sel[0] === u.id ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select>`;
  return `<div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-mvsdr]" data-v="1">Marcar todos</button><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-mvsdr]" data-v="0">Desmarcar todos</button></div><div class="checks">${m.sdrs.map((u) => `<label><input type="checkbox" data-mvsdr="${u.id}" ${m.sel.includes(u.id) ? 'checked' : ''}> ${esc(u.nome)}</label>`).join('')}</div>`;
}
function drawMover() {
  const m = S.mv;
  modal(`<h2>${esc(m.titulo)}</h2><div class="muted small" style="margin-top:4px">${esc(m.desc)}</div>
    <div class="small" style="margin-top:8px">O histórico (tentativas, tabulações e anotações) fica com o contato. Só muda o responsável, e cada troca fica registrada: “movido de X para Y”.</div>
    <div class="sec-title">Como distribuir</div>
    <label class="chk"><input type="radio" name="mvmodo" value="dividir" ${m.modo === 'dividir' ? 'checked' : ''}> <span>Dividir igualmente entre os SDRs marcados</span></label>
    <label class="chk"><input type="radio" name="mvmodo" value="um" ${m.modo === 'um' ? 'checked' : ''}> <span>Todos para um SDR</span></label>
    <div class="sec-title">${m.modo === 'um' ? 'SDR de destino' : 'SDRs de destino (marque um ou mais)'}</div>
    <div id="mvdest">${m.sdrs.length ? mvDest() : '<div class="alert">Nenhum SDR ativo cadastrado.</div>'}</div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="mvevit" ${m.evitar ? 'checked' : ''}> <span>Não passar o contato para o SDR que já ligou (ou já trabalhou) nele</span></label>
    <div class="sec-title">Nova lista (opcional)</div>
    <label class="chk"><input type="checkbox" id="mvnl" ${m.nl ? 'checked' : ''}> <span>Colocar os contatos em uma nova lista (o responsável só muda se você escolher SDR acima)</span></label>
    <div id="mvnlbox" style="${m.nl ? '' : 'display:none;'}margin-top:6px"><input type="text" id="mvlista" placeholder="Nome da nova lista" maxlength="120" value="${esc(m.lista)}">
      <label class="chk" style="margin-top:6px"><input type="checkbox" id="mvvir" ${m.vir ? 'checked' : ''}> <span>Só contatos sem nenhuma tentativa</span></label>
      <div class="small muted" style="margin-top:4px">A lista de origem fica registrada no histórico de cada contato (“lista alterada de X para Y”).</div></div>
    <div id="mvprev" style="margin-top:12px"></div>
    <div class="row" style="margin-top:16px"><button class="btn sec grow" data-act="close">Cancelar</button><button class="btn grow" id="mvgo" data-act="domover" disabled>Mover</button></div>`);
  mvPreview();
}
async function mvPreview() {
  const m = S.mv, box = $('#mvprev'), go = $('#mvgo'); if (!m || !box) return;
  const seq = ++m.seq;
  const temLista = m.nl && m.lista.trim();
  if (!m.sel.length && !temLista) { box.innerHTML = `<div class="muted small">${m.qtd ? num(m.qtd) + ' contato' + (m.qtd === 1 ? '' : 's') + ' no total. ' : ''}Escolha o SDR de destino ou informe a nova lista.</div>`; go.disabled = true; go.textContent = 'Mover'; return; }
  box.innerHTML = '<div class="muted small">Calculando…</div>'; go.disabled = true;
  let r; try { r = await api('/leads/mover', { method: 'POST', body: mvBody(m, true) }); } catch (e) { if (seq === m.seq && $('#mvprev')) $('#mvprev').innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  if (seq !== m.seq || !$('#mvprev')) return;
  m.prev = r;
  const nomes = m.sdrs.filter((u) => m.sel.includes(u.id));
  const avisos = [];
  if (m.evitar && r.ja_ligou > 0) avisos.push(nomes.length === 1 ? `${num(r.ja_ligou)} contato${r.ja_ligou === 1 ? ' já foi ligado' : 's já foram ligados'} por ${esc(nomes[0].nome)} e não ${r.ja_ligou === 1 ? 'será movido' : 'serão movidos'} para ele.` : `${num(r.ja_ligou)} contato${r.ja_ligou === 1 ? '' : 's'} já ${r.ja_ligou === 1 ? 'foi trabalhado' : 'foram trabalhados'} por todos os SDRs marcados e ${r.ja_ligou === 1 ? 'fica' : 'ficam'} onde ${r.ja_ligou === 1 ? 'está' : 'estão'}.`);
  if (r.ja_era_dono > 0) avisos.push(`${num(r.ja_era_dono)} já ${r.ja_era_dono === 1 ? 'é' : 'são'} do SDR de destino e ${r.ja_era_dono === 1 ? 'fica' : 'ficam'} como ${r.ja_era_dono === 1 ? 'está' : 'estão'}.`);
  const nlTxt = r.nova_lista ? `<div class="small" style="margin-top:6px">Lista nova “<b>${esc(r.nova_lista)}</b>”: <b>${num(r.lista_alterados)}</b> contato${r.lista_alterados === 1 ? '' : 's'} ${r.lista_alterados === 1 ? 'vai' : 'vão'} para ela${r.lista_ja_estavam ? ` (${num(r.lista_ja_estavam)} já ${r.lista_ja_estavam === 1 ? 'está' : 'estão'} nela)` : ''}.</div>` : '';
  const dst = m.sel.length ? `<b>${num(r.total)} contato${r.total === 1 ? '' : 's'} encontrado${r.total === 1 ? '' : 's'} · ${num(r.movidos)} ser${r.movidos === 1 ? 'á movido' : 'ão movidos'}</b>` : `<b>${num(r.total)} contato${r.total === 1 ? '' : 's'} encontrado${r.total === 1 ? '' : 's'}</b> · o responsável não muda`;
  box.innerHTML = `<div class="card flat">${dst}${nlTxt}
    ${r.movidos ? `<div class="small" style="margin-top:6px">${r.por_sdr.map((x) => `${esc(x.nome)}: <b>${num(x.qtd)}</b>`).join(' · ')}</div>` : ''}
    ${avisos.map((a) => `<div class="small" style="margin-top:6px;color:var(--bad)">⚠ ${a}</div>`).join('')}</div>`;
  const fazer = (m.sel.length ? r.movidos : 0) + (r.lista_alterados || 0);
  go.disabled = !fazer;
  go.textContent = !fazer ? 'Nada para mover' : (r.lista_alterados && !r.movidos) ? `Mover ${num(r.lista_alterados)} para a lista “${r.nova_lista}”` : r.lista_alterados ? `Confirmar (${num(r.movidos)} movidos · ${num(r.lista_alterados)} p/ nova lista)` : `Mover ${num(r.movidos)} contato${r.movidos === 1 ? '' : 's'}`;
}
ACT.domover = async (t) => {
  const m = S.mv; if (!m || (!m.sel.length && !(m.nl && m.lista.trim()))) return;
  t.disabled = true;
  try {
    const r = await api('/leads/mover', { method: 'POST', body: mvBody(m, false) });
    S.sel.clear(); S.mv = null;
    modal(`<h2>Contatos movidos</h2>${r.nova_lista ? `<div class="alert ok" style="margin-top:10px"><b>${num(r.lista_alterados)} contato${r.lista_alterados === 1 ? '' : 's'} na lista “${esc(r.nova_lista)}”.</b></div>` : ''}${r.por_sdr.length ? `<div class="alert ok" style="margin-top:10px"><b>${num(r.movidos)} contato${r.movidos === 1 ? '' : 's'} movido${r.movidos === 1 ? '' : 's'}.</b></div>
      <div class="sec-title">Resumo por SDR</div>` : ''}${r.por_sdr.map((x) => `<div class="row sp small" style="padding:4px 0"><span>${esc(x.nome)}</span><b>${num(x.qtd)}</b></div>`).join('')}
      ${r.ja_ligou ? `<div class="small muted" style="margin-top:8px">${num(r.ja_ligou)} não ${r.ja_ligou === 1 ? 'foi movido porque o' : 'foram movidos porque o'} SDR de destino já tinha ligado.</div>` : ''}${r.ja_era_dono ? `<div class="small muted">${num(r.ja_era_dono)} já ${r.ja_era_dono === 1 ? 'era' : 'eram'} do SDR de destino.</div>` : ''}
      <button class="btn block" style="margin-top:14px" data-act="close">Fechar</button>`);
    S.lf.offset = 0; S.stats = null; loadLeads(); drawDist();
  } catch (e) { toast(e.message, true); t.disabled = false; }
};
document.addEventListener('change', (e) => {
  const t = e.target; if (!t || !S.mv) return;
  const m = S.mv;
  if (t.dataset && t.dataset.mvsdr) { const id = Number(t.dataset.mvsdr); m.sel = t.checked ? [...new Set([...m.sel, id])] : m.sel.filter((x) => x !== id); mvPreview(); }
  else if (t.name === 'mvmodo') { m.modo = t.value; m.sel = m.modo === 'um' ? m.sel.slice(0, 1) : m.sel; const d = $('#mvdest'); if (d) d.innerHTML = mvDest(); const h = d && d.previousElementSibling; if (h) h.textContent = m.modo === 'um' ? 'SDR de destino' : 'SDRs de destino (marque um ou mais)'; mvPreview(); }
  else if (t.id === 'mvone') { m.sel = t.value ? [Number(t.value)] : []; mvPreview(); }
  else if (t.id === 'mvevit') { m.evitar = t.checked; mvPreview(); }
  else if (t.id === 'mvnl') { m.nl = t.checked; const b = $('#mvnlbox'); if (b) b.style.display = m.nl ? '' : 'none'; mvPreview(); }
  else if (t.id === 'mvvir') { m.vir = t.checked; mvPreview(); }
});

/* ---------- importação (gestor) ---------- */
function parseTable(text) {
  const head = text.split(/\r?\n/)[0] || '';
  const cnt = (c) => head.split(c).length - 1;
  const delim = cnt('\t') >= 1 ? '\t' : cnt(';') >= cnt(',') ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((c) => c.trim() !== '')) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}
const FIELDS = [['nome', 'Nome', /nome|name|cliente|titular/i], ['telefone', 'Telefone / WhatsApp', /tel|cel|whats|fone|phone|contato|numero|número/i], ['cidade', 'Cidade', /cidade|city|munic/i], ['consumo', 'Consumo / valor da conta', /consumo|kwh|valor|conta|fatura/i], ['email', 'E-mail', /mail/i], ['obs', 'Observação', /obs|nota|coment/i]];
function setupImport(rows) {
  const hasHeader = !(rows[0] || []).some((c) => String(c).replace(/\D/g, '').length >= 8);
  const headers = hasHeader ? rows[0].map((h) => String(h).trim()) : rows[0].map((_, i) => 'Coluna ' + (i + 1));
  const map = {};
  FIELDS.forEach(([k, , re]) => { const i = headers.findIndex((h, idx) => re.test(h) && !Object.values(map).includes(idx)); map[k] = i; });
  if (map.telefone < 0) {
    const best = headers.map((_, i) => rows.slice(hasHeader ? 1 : 0, 30).filter((r) => normalizePhone(r[i])).length);
    const mx = Math.max(...best); if (mx > 0) map.telefone = best.indexOf(mx);
  }
  S.imp = { rows: hasHeader ? rows.slice(1) : rows, headers, map, sel: S.imp ? S.imp.sel : null };
}
function drawImport() {
  const box = $('#imp'); if (!box) return;
  if (!S.imp) {
    box.innerHTML = `<div class="card"><h3>Importar contatos</h3><p class="muted small" style="margin:6px 0 12px">Envie um arquivo CSV (no Excel: Salvar como CSV) ou cole as linhas copiadas da planilha. Telefones duplicados são ignorados.</p>
      <div class="drop"><input type="file" id="ifile" accept=".csv,.txt,.xlsx,.xls,text/csv,text/plain" class="hide"><button class="btn" data-act="pick">${ic('upload', 18)} Escolher planilha (Excel ou CSV)</button>
      <div class="muted small" style="margin:12px 0 8px">ou cole aqui os dados (com cabeçalho)</div>
      <textarea id="ipaste" placeholder="nome;telefone;cidade&#10;Maria Souza;(34) 99999-1111;Uberlândia"></textarea>
      <button class="btn sec" style="margin-top:8px" data-act="readpaste">Ler dados colados</button></div></div>`;
    $('#ifile').addEventListener('change', readFile);
    return;
  }
  const im = S.imp, colOpts = (sel) => '<option value="-1">— não usar —</option>' + im.headers.map((h, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${esc(h)}</option>`).join('');
  const val = im.rows.map((r) => normalizePhone(r[im.map.telefone]));
  const ok = val.filter(Boolean), uniq = new Set(ok);
  const sdrs = (S.users || []).filter((u) => u.papel === 'sdr' && u.ativo);
  const sel = im.sel || sdrs.map((u) => u.id);
  box.innerHTML = `<div class="card"><div class="row sp"><h3>Conferir importação</h3><button class="btn ghost sm" data-act="impcancel">Cancelar</button></div>
    ${im.extra ? '<div class="alert ok" style="margin-top:8px">Base de empresas reconhecida: uma linha por empresa, com o melhor celular de sócio como número principal e os demais guardados como alternativos.</div>' : `<div class="two" style="margin-top:6px">${FIELDS.map(([k, label]) => `<label class="field"><span>${label}</span><select data-imp="${k}">${colOpts(im.map[k])}</select></label>`).join('')}</div>`}
    <div class="pills" style="margin:14px 0"><span class="chip">${num(im.rows.length)} linhas</span><span class="chip ok">${num(uniq.size)} telefones válidos</span>${ok.length - uniq.size ? `<span class="chip sun">${ok.length - uniq.size} repetidos no arquivo</span>` : ''}${im.rows.length - ok.length ? `<span class="chip bad">${im.rows.length - ok.length} sem telefone válido</span>` : ''}</div>
    <div class="scroll-x"><table class="t"><thead><tr><th>Nome</th>${im.extra ? '<th>Empresa</th>' : ''}<th>Telefone</th><th>Cidade</th></tr></thead><tbody>${im.rows.slice(0, 5).map((r, ri) => `<tr><td>${esc(r[im.map.nome] || '')}</td>${im.extra ? `<td>${esc(im.extra[ri].empresa)}</td>` : ''}<td>${esc(normalizePhone(r[im.map.telefone]) ? fmtPhone(normalizePhone(r[im.map.telefone])) : (r[im.map.telefone] || '—'))}</td><td>${esc(r[im.map.cidade] || '')}</td></tr>`).join('')}</tbody></table></div>
    <label class="field"><span>Nome do lote</span><input type="text" id="lote" placeholder="Ex.: Base clientes novembro"></label>
    <div class="field"><span style="display:block;font-size:13px;font-weight:600;color:var(--ink2);margin-bottom:6px">Distribuir entre</span>
      ${sdrs.length ? `<div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-isdr]" data-v="1">Marcar todos</button><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-isdr]" data-v="0">Desmarcar todos</button></div><div class="checks">${sdrs.map((u) => `<label><input type="checkbox" data-isdr="${u.id}" ${sel.includes(u.id) ? 'checked' : ''}> ${esc(u.nome)}</label>`).join('')}</div>` : '<div class="alert">Cadastre as SDRs na aba Equipe para distribuir. Sem SDR, os contatos entram sem dono e você distribui depois.</div>'}</div>
    <button class="btn block" style="margin-top:16px" data-act="doimport" ${uniq.size ? '' : 'disabled'}>Importar ${num(uniq.size)} contatos</button></div>`;
  $$('[data-imp]', box).forEach((s) => s.addEventListener('change', () => { im.map[s.dataset.imp] = parseInt(s.value); drawImport(); }));
  $$('[data-isdr]', box).forEach((c) => c.addEventListener('change', () => { im.sel = $$('[data-isdr]', box).filter((x) => x.checked).map((x) => parseInt(x.dataset.isdr)); }));
}
function loadXlsxLib() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('Não consegui carregar o leitor de Excel. Salve como CSV e tente de novo.')); document.head.appendChild(s); });
}
function readFile(e) {
  const file = e.target.files[0]; if (!file) return;
  const isX = /\.xlsx?$/i.test(file.name);
  const rd = new FileReader();
  rd.onload = async () => {
    const buf = rd.result;
    if (isX) {
      try {
        toast('Lendo planilha...');
        await loadXlsxLib();
        const wb = XLSX.read(buf, { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }).filter((r) => r.some((c) => String(c).trim() !== ''));
        return startRows(rows);
      } catch (er) { return toast(er.message, true); }
    }
    let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (er) { text = new TextDecoder('windows-1252').decode(buf); }
    startImport(text);
  };
  rd.readAsArrayBuffer(file);
}
/* base de empresas (CNPJ): uma linha por empresa, escolhe o melhor celular de sócio */
function cnpjConvert(rows) {
  const H = rows[0].map((h) => String(h || '').trim().toLowerCase());
  const col = (n) => H.indexOf(n.toLowerCase());
  const cols = (re) => H.map((h, i) => (re.test(h) ? i : -1)).filter((i) => i >= 0);
  const g = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '');
  const iSit = col('situacaoempresadesc'), iDDD = col('ddd'), iTel = col('telefone');
  const socios = [[cols(/^cel$/), col('nomesocio1')], [cols(/^cel2$/), col('nomesocio2')], [cols(/^telefone1socio3$/), col('nomesocio3')], [cols(/^telefone1socio4$/), col('nomesocio4')]];
  const out = [], extra = []; let inativas = 0;
  for (const r of rows.slice(1)) {
    if (iSit >= 0 && g(r, iSit) && !/ativa/i.test(g(r, iSit))) { inativas++; continue; }
    const cand = [], seen = new Set();
    const add = (raw, nome) => { const t = normalizePhone(raw); if (t && !seen.has(t)) { seen.add(t); cand.push({ t, nome }); } };
    socios.forEach(([cs, ni]) => cs.forEach((c) => add(g(r, c), g(r, ni))));
    add(g(r, iDDD) + g(r, iTel), '');
    const fant = g(r, col('nomefantasia')), razao = g(r, col('razaosocial'));
    const empresa = (fant || razao).replace(/\s+\d{11}$/, '');
    const mob = (t) => t.length === 13;
    cand.sort((x, y) => (mob(y.t) - mob(x.t)) || (!!y.nome - !!x.nome));
    const p = cand[0];
    const nome = (p && p.nome) || g(r, col('nomesocio1')) || empresa;
    out.push([nome, p ? p.t : '', g(r, col('cidade')), '', g(r, col('email1socio1')) || g(r, col('email')), '']);
    extra.push({ empresa, cnpj: g(r, col('cnpj')), ramo: g(r, col('cnaeprincipaldesc')).slice(0, 90), porte: g(r, col('portempresadesc')) || g(r, col('porteempresadesc')), alt_tel: cand.slice(1, 4).map((c) => fmtPhone(c.t) + (c.nome ? ' (' + c.nome.split(' ')[0] + ')' : '')).join(' · ') });
  }
  return { rows: out, extra, inativas };
}
function startRows(rows) {
  if (rows.length < 1) return toast('Não encontrei dados no arquivo', true);
  const low = rows[0].map((h) => String(h || '').trim().toLowerCase());
  if (low.includes('cnpj') && low.includes('razaosocial')) {
    const c = cnpjConvert(rows);
    S.imp = { rows: c.rows, extra: c.extra, headers: ['Nome', 'Telefone', 'Cidade', 'Consumo', 'E-mail', 'Obs'], map: { nome: 0, telefone: 1, cidade: 2, consumo: -1, email: 4, obs: -1 }, sel: S.imp ? S.imp.sel : null };
    toast('Base de empresas reconhecida' + (c.inativas ? ' · ' + c.inativas + ' inativas ignoradas' : ''));
    return drawImport();
  }
  setupImport(rows);
  if (S.imp.map.telefone < 0) { toast('Não achei a coluna de telefone. Escolha manualmente.', true); }
  drawImport();
}
function startImport(text) { startRows(parseTable(text.replace(/^\uFEFF/, ''))); }
ACT.pick = () => $('#ifile').click();
ACT.readpaste = () => { const t = $('#ipaste').value; if (!t.trim()) return toast('Cole os dados primeiro', true); startImport(t); };
ACT.impcancel = () => { S.imp = null; drawImport(); };
function migrDup(L) {
  const g = new Map();
  for (const d of L) if (d.virgem) g.set(d.lote, (g.get(d.lote) || 0) + 1);
  S.dupL = [...g.entries()].sort((a, b) => b[1] - a[1]);
  if (!S.dupL.length) return '';
  const bar = `<div class="row" style="gap:6px;margin:6px 0"><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-dupl]" data-v="1">Marcar todas</button><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-dupl]" data-v="0">Desmarcar todas</button></div>`;
  return `<div class="sec-title" style="margin-top:14px">Mover os contatos sem nenhuma tentativa</div>
    <div class="small muted">Escolha de quais listas quer mover. Nada é movido agora: você escolhe o SDR e confirma na próxima tela.</div>${bar}
    <div class="checks" style="flex-direction:column;align-items:stretch">${S.dupL.map(([lo, n], i) => `<label><input type="checkbox" data-dupl="${i}" checked> ${esc(lo)} <span class="muted small">· ${num(n)} sem tentativa</span></label>`).join('')}</div>
    <button class="btn" style="margin-top:10px" data-act="dupmover">Continuar</button>`;
}
ACT.dupmover = () => {
  const idx = $$('[data-dupl]').filter((c) => c.checked).map((c) => Number(c.dataset.dupl));
  if (!idx.length) return toast('Marque ao menos uma lista', true);
  const nomes = new Set(idx.map((i) => S.dupL[i][0]));
  const ids = [...new Set((S.dupInfo || []).filter((d) => d.virgem && nomes.has(d.lote)).map((d) => d.id))];
  abrirMover({ titulo: 'Mover contatos sem nenhuma tentativa', desc: 'Listas: ' + [...nomes].join(', '), base: { ids }, qtd: ids.length });
};
function impReport(r) {
  S.dupInfo = r.dup_lista || [];
  const L = S.dupInfo, grp = new Map();
  for (const d of L) { const k = [d.lote, d.responsavel, d.status].join('|'); grp.set(k, (grp.get(k) || 0) + 1); }
  const linhas = [...grp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => { const [lo, sd, st] = k.split('|'); return `<tr><td>${esc(lo)}</td><td>${esc(sd)}</td><td>${esc(st)}</td><td style="text-align:right"><b>${num(n)}</b></td></tr>`; }).join('');
  const arq = r.repetidos_arquivo ? ` (${num(r.repetidos_arquivo)} repetido${r.repetidos_arquivo === 1 ? '' : 's'} dentro do próprio arquivo)` : '';
  const sistema = r.duplicados_banco ?? r.duplicados;
  return `<div class="alert ok"><b>${num(r.importados)} contatos importados.</b> ${r.duplicados ? num(r.duplicados) + ' já existiam' + arq + '. ' : ''}${r.invalidos ? num(r.invalidos) + ' sem telefone válido.' : ''}</div>` +
    (sistema ? `<div class="card" style="margin-top:10px"><h3>${num(sistema)} já estavam no sistema</h3>
      <div class="small" style="margin:4px 0 8px">${num(r.dup_virgens || 0)} deles estão sem nenhuma tentativa.</div>
      <div class="scroll-x"><table class="t"><thead><tr><th>Lista</th><th>SDR</th><th>Situação</th><th style="text-align:right">Contatos</th></tr></thead><tbody>${linhas}</tbody></table></div>
      ${migrDup(L)}
      <button class="btn sec sm" style="margin-top:10px" data-act="dupcsv">${ic('download', 16)} Baixar lista de duplicados (CSV)</button></div>` : '');
}
ACT.dupcsv = () => {
  const L = S.dupInfo || []; if (!L.length) return;
  const c = (v) => { let x = String(v ?? ''); if (/^[=+\-@]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
  const rows = [['Telefone', 'Nome no arquivo', 'Nome cadastrado', 'Lista', 'Responsável', 'Situação', 'Tentativas', 'Última tabulação', 'Sem tentativa'].map(c).join(';')]
    .concat(L.map((d) => [fmtPhone(d.telefone), d.nome_arquivo, d.nome, d.lote, d.responsavel, d.status, d.tentativas, d.ultima_tab, d.virgem ? 'Sim' : 'Não'].map(c).join(';')));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'duplicados-importacao.csv'; document.body.appendChild(a); a.click(); a.remove();
};
ACT.doimport = async (t) => {
  const im = S.imp, leads = im.rows.map((r, i) => ({ ...(im.extra ? im.extra[i] : {}), nome: r[im.map.nome] || '', telefone: r[im.map.telefone] || '', cidade: r[im.map.cidade] || '', consumo: r[im.map.consumo] || '', email: r[im.map.email] || '', obs: r[im.map.obs] || '' }));
  const sel = im.sel || (S.users || []).filter((u) => u.papel === 'sdr' && u.ativo).map((u) => u.id);
  t.disabled = true;
  try {
    const r = await api('/leads/importar', { method: 'POST', body: { leads, distribuir: sel, lote: $('#lote').value } });
    S.imp = null; drawImport();
    const rep = document.createElement('div'); rep.innerHTML = impReport(r); $('#imp').prepend(...rep.childNodes);
    drawDist(); S.lf.offset = 0; loadLeads();
  } catch (e) { toast(e.message, true); t.disabled = false; }
};
async function drawDist() {
  const box = $('#dist'); if (!box) return;
  const r = await api('/leads?owner=sem&status=novo&limit=1');
  if (!r.total) { box.innerHTML = ''; return; }
  const us = S.users || (S.users = await api('/usuarios')); const sdrs = us.filter((u) => u.papel === 'sdr' && u.ativo);
  box.innerHTML = `<div class="card" style="margin-top:14px"><h3>${num(r.total)} contatos sem responsável</h3>
    <p class="muted small" style="margin:4px 0 10px">Distribua de forma igual entre as SDRs escolhidas.</p>
    ${sdrs.length ? `<div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-dsdr]" data-v="1">Marcar todos</button><button type="button" class="btn sec sm" data-act="chkall" data-sel="[data-dsdr]" data-v="0">Desmarcar todos</button></div><div class="checks">${sdrs.map((u) => `<label><input type="checkbox" data-dsdr="${u.id}" checked> ${esc(u.nome)}</label>`).join('')}</div><button class="btn" style="margin-top:12px" data-act="dodist">Distribuir</button>` : '<div class="alert">Cadastre SDRs na aba Equipe.</div>'}</div>`;
}
ACT.chkall = (t) => {
  const on = t.dataset.v === '1';
  document.querySelectorAll(t.dataset.sel).forEach((c) => { if (c.checked !== on) { c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); } });
};
ACT.dodist = async (t) => {
  const ids = $$('[data-dsdr]').filter((c) => c.checked).map((c) => parseInt(c.dataset.dsdr));
  if (!ids.length) return toast('Escolha ao menos uma SDR', true);
  t.disabled = true;
  try { const r = await api('/leads/distribuir', { method: 'POST', body: { sdr_ids: ids } }); toast(num(r.distribuidos) + ' contatos distribuídos'); drawDist(); S.lf.offset = 0; loadLeads(); } catch (e) { toast(e.message, true); t.disabled = false; }
};

/* ---------- painel (gestor) ---------- */
VIEWS.painel = async (silent) => {
  const [d, vd, nt] = await Promise.all([api('/stats/equipe?periodo=' + S.periodo), api('/atividades?limit=50&resultado=venda&periodo=' + S.periodo), api('/atividades?limit=15&so_notas=1&periodo=' + S.periodo)]);
  const t = d.totais, fn = d.funil;
  const lbl = { hoje: 'Hoje', '7d': '7 dias', mes: 'Este mês', '30d': '30 dias' };
  const atras = d.equipe.reduce((a, s) => a + s.atrasados, 0);
  const ranking = d.equipe.slice().sort((a, b) => b.vendas - a.vendas || b.interessados - a.interessados || (b.ligacoes + b.whatsapp) - (a.ligacoes + a.whatsapp));
  const stages = [['Base total', fn.base], ['Contatados', fn.tocados], ['Conversas', fn.conversas], ['Interessados', fn.interessados], ['Propostas', fn.propostas], ['Vendas', fn.vendas]];
  const mx = Math.max(1, fn.base);
  $('#main').innerHTML = `<div class="top"><div><h1>Painel</h1><div class="muted small">Visão em tempo real da operação</div></div><button class="btn sec sm" data-act="export">${ic('download', 16)} Exportar</button></div>
  <div class="seg">${Object.keys(lbl).map((k) => `<button class="${S.periodo === k ? 'on' : ''}" data-act="periodo" data-v="${k}">${lbl[k]}</button>`).join('')}</div>
  ${atras ? `<div class="alert bad" style="margin-top:12px"><b>${atras} retornos atrasados</b> na equipe. Veja quem está acumulando abaixo.</div>` : ''}
  ${d.semDono ? `<div class="alert" style="margin-top:12px"><b>${num(d.semDono)} contatos novos sem responsável.</b> Distribua na aba Contatos.</div>` : ''}
  <div class="kpis" style="margin-top:14px">
    <div class="kpi hl"><div class="l">Vendas</div><div class="v">${num(t.vendas || 0)}</div><div class="s">${money(t.valor || 0)}</div></div>
    <div class="kpi"><div class="l">Interessados</div><div class="v">${num(t.interessados || 0)}</div><div class="s">${num(t.propostas || 0)} propostas</div></div>
    <div class="kpi"><div class="l">Ligações</div><div class="v">${num(t.ligacoes || 0)}</div><div class="s">${pct(t.atendidas, t.ligacoes)} atendidas</div></div>
    <div class="kpi"><div class="l">WhatsApp</div><div class="v">${num(t.whatsapp || 0)}</div><div class="s">${pct(t.respostas, t.whatsapp)} responderam</div></div>
  </div>
  <div class="sec-title">Funil do período</div>
  <div class="card funnel">${stages.map((s, i) => `<div class="f"><div class="bar" style="width:${Math.max(0, Math.round((s[1] / mx) * 100))}%"><span>${s[0]}</span><span>${num(s[1])}</span></div>${i > 1 ? `<div class="conv">${pct(s[1], stages[i - 1][1])} da etapa anterior</div>` : ''}</div>`).join('')}</div>
  <div class="sec-title">Ranking da equipe</div>
  ${ranking.length ? ranking.map((s, i) => `<div class="card sdr-card"><div class="row sp"><div class="row"><div class="ava" style="width:38px;height:38px;border-radius:12px;background:var(--sun-bg);color:#92400E;font-weight:800;display:flex;align-items:center;justify-content:center">${i + 1}</div><div><b>${esc(s.nome)}</b><div class="tiny muted">${ago(s.ultima_atividade)}</div></div></div>
      <div class="pills">${s.atrasados ? `<span class="chip bad">${s.atrasados} atrasados</span>` : '<span class="chip ok">Em dia</span>'}<span class="chip">${s.fila_novos} na fila</span></div></div>
      ${S.periodo === 'hoje' ? progRow('Ligações', s.ligacoes, s.meta_ligacoes, 'g') + progRow('WhatsApp', s.whatsapp, s.meta_whatsapp, 'w') : ''}
      <div class="nums"><div><b>${num(s.ligacoes)}</b><span>ligações</span></div><div><b>${num(s.whatsapp)}</b><span>WhatsApp</span></div><div><b>${num(s.interessados)}</b><span>interessados</span></div><div><b>${num(s.vendas)}</b><span>vendas</span></div></div>
      <div class="muted tiny" style="margin-top:10px">Atendimento ${pct(s.atendidas, s.ligacoes)} · Resposta ${pct(s.respostas, s.whatsapp)} · ${s.followups} follow-ups feitos${s.valor ? ' · ' + money(s.valor) : ''}</div></div>`).join('') : '<div class="card"><p class="muted">Cadastre as SDRs na aba Equipe para acompanhar a produtividade.</p></div>'}
  <div class="sec-title">Vendas do período (${vd.total})</div>
  <div class="card" style="padding:6px 14px">${vd.itens.length ? vd.itens.map((a) => atvRow(a)).join('') : '<p class="muted small" style="padding:8px 0">Nenhuma venda no período.</p>'}</div>
  <div class="sec-title">O que as SDRs escreveram</div>
  <div class="card" style="padding:6px 14px">${nt.itens.length ? nt.itens.map((a) => atvRow(a)).join('') + (nt.total > nt.itens.length ? `<button class="btn sec sm block" style="margin:8px 0" data-act="nav" data-v="relatorio">Ver tudo no Relatório</button>` : '') : '<p class="muted small" style="padding:8px 0">Nenhuma anotação no período.</p>'}</div>
  <div class="sec-title">Contatos por dia</div><div class="card">${barsDias(d.dias)}</div>
  <div class="sec-title">Atividade por hora</div><div class="card">${hoursHeat(d.horas)}</div>`;
  if (!silent) { clearInterval(S.timer); S.timer = setInterval(() => { if (S.view === 'painel' && !$('#modal')) VIEWS.painel(true).catch(() => {}); }, 30000); }
};
ACT.periodo = (t) => { S.periodo = t.dataset.v; go('painel'); };
ACT.export = async () => {
  try {
    const r = await fetch('/api/export.csv?periodo=' + (S.periodo === 'hoje' ? '30d' : S.periodo), { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('Falha ao exportar');
    const blob = await r.blob(), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sdr-flow-atividades.csv'; document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast(e.message, true); }
};

/* ---------- atividades / relatório (gestor) ---------- */
function atvRow(a) {
  return `<div class="list-item atv" data-act="open" data-id="${a.lead_id}"><div class="ava ${a.resultado === 'venda' ? 'ok' : ''}">${esc(first(a.nome)[0] || '?')}</div>
    <div class="grow"><div class="row sp"><b>${esc(a.nome)}${a.empresa ? ' · ' + esc(a.empresa) : ''}</b><span class="tiny muted">${fdt(a.criado_em)}${editBtn(a)}</span></div>
      <div class="muted small">${fmtPhone(a.telefone)}${a.cidade ? ' · ' + esc(a.cidade) : ''} ${S.user.papel === 'gestor' ? ' · ' + esc(a.sdr_nome) : ''}</div>
      <div class="small" style="margin-top:2px">${CANAL_L[a.canal] || a.canal} · ${RES_LABEL[a.resultado] || a.resultado}${a.valor ? ' · <b>' + money(a.valor) + '</b>' : ''}</div>
      ${a.nota ? `<div class="nota">${esc(a.nota)}</div>` : ''}</div></div>`;
}
const hojeISO = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
const MOTIVOS = [['nao_atendeu', 'Não atendeu', 'N.Atend'], ['caixa_postal', 'Caixa postal', 'CxPost'], ['falou', 'Falou com o cliente', 'Falou'], ['respondeu', 'Respondeu (WhatsApp)', 'Resp'], ['enviado', 'Mensagem enviada', 'Enviada'], ['interessado', 'Interessado', 'Interes'], ['proposta', 'Proposta enviada', 'Propost'], ['venda', 'Venda fechada', 'Venda'], ['sem_interesse', 'Sem interesse', 'S.Int'], ['invalido', 'Número inválido', 'Invál']];
S.rel = S.rel || { data: '', dias: [], user: '', motivo: '', d: null };
S.rel.sel = S.rel.sel || [];
const REL_DEF = { resumo: true, tabgeral: true, tabsdr: true, vendas: true, interessados: true, notas: true, atrasados: false, tel: false, cab: 'Relatório SDR', rod: '' };
function relOpts() { let o = {}; try { o = JSON.parse(localStorage.getItem('sdrflow_relopts') || '{}'); } catch (e) { /* sem storage */ } return { ...REL_DEF, ...o }; }
function relSave(o) { try { localStorage.setItem('sdrflow_relopts', JSON.stringify(o)); } catch (e) { /* sem storage */ } }
const trab = (s) => s.atividades.filter((a) => a.canal !== 'nota');
function buildMsg(d, o, sdrs) {
  const L = [], pad = (x, n) => String(x).padEnd(n), lp = (x, n) => String(x).padStart(n);
  const ttl = d.titulo.charAt(0).toUpperCase() + d.titulo.slice(1);
  const all = sdrs.flatMap((s) => trab(s).map((a) => ({ ...a, sdr: s.nome })));
  const sum = (k) => sdrs.reduce((a, s) => a + (s[k] || 0), 0);
  L.push(`*${o.cab || 'Relatório'} – ${ttl}*`, '');
  if (o.resumo) {
    L.push('*Resumo do dia*', `• Contatos trabalhados: ${new Set(all.map((a) => a.lead_id)).size}`, `• Ligações: ${sum('ligacoes')} (${sum('atendidas')} atendidas)`, `• WhatsApp enviados: ${sum('whatsapp')} (${sum('respostas')} respostas)`, `• Interessados: ${sum('interessados')} · Propostas: ${sum('propostas')}`, `• Vendas: ${sum('vendas')}${sum('valor') ? ' – ' + money(sum('valor')) : ''}`, '');
  }
  if (o.tabgeral) {
    const rows = MOTIVOS.map((m) => [m[1], all.filter((a) => a.resultado === m[0] && a.canal === 'ligacao').length, all.filter((a) => a.resultado === m[0] && a.canal === 'whatsapp').length]).filter((r) => r[1] + r[2] > 0);
    if (rows.length) {
      const w = Math.max(6, ...rows.map((r) => r[0].length));
      L.push('*Tabulação do dia*', '```', `${pad('Motivo', w)}  Lig   WA  Total`);
      rows.forEach((r) => L.push(`${pad(r[0], w)}  ${lp(r[1], 3)}  ${lp(r[2], 3)}  ${lp(r[1] + r[2], 5)}`));
      const tl = rows.reduce((a, r) => a + r[1], 0), tw = rows.reduce((a, r) => a + r[2], 0);
      L.push(`${pad('TOTAL', w)}  ${lp(tl, 3)}  ${lp(tw, 3)}  ${lp(tl + tw, 5)}`, '```', '');
    }
  }
  if (o.tabsdr && sdrs.length) {
    const w = Math.max(4, ...sdrs.map((x) => Math.min(10, x.nome.length)));
    const C = [['Lig', (t) => t.filter((a) => a.canal === 'ligacao').length], ['Atend', (t) => t.filter((a) => a.canal === 'ligacao' && !['nao_atendeu', 'caixa_postal', 'invalido'].includes(a.resultado)).length], ['WA', (t) => t.filter((a) => a.canal === 'whatsapp' && a.resultado === 'enviado').length], ['Int', (t) => t.filter((a) => a.resultado === 'interessado').length], ['Prop', (t) => t.filter((a) => a.resultado === 'proposta').length], ['Venda', (t) => t.filter((a) => a.resultado === 'venda').length]];
    L.push('*Por SDR*', '```', `${pad('SDR', w)} ${C.map((c) => lp(c[0], 5)).join(' ')}`);
    sdrs.forEach((x) => { const t = trab(x); L.push(`${pad(x.nome.slice(0, 10), w)} ${C.map((c) => lp(c[1](t), 5)).join(' ')}`); });
    L.push('```', '');
  }
  const fl = (a) => `${a.nome}${a.empresa ? ' (' + a.empresa + ')' : ''}${a.cidade ? ' – ' + a.cidade : ''}${o.tel ? ' – ' + fmtPhone(a.telefone) : ''}`;
  const lista = (titulo, arr) => { if (!arr.length) return; L.push(`*${titulo} (${arr.length})*`); arr.forEach((a) => L.push(`• ${fl(a)} – ${a.sdr}${a.valor ? ' – ' + money(a.valor) : ''}${a.nota ? '\n   “' + a.nota + '”' : ''}`)); L.push(''); };
  if (o.vendas) lista('Vendas', all.filter((a) => a.resultado === 'venda'));
  if (o.interessados) lista('Interessados e propostas', all.filter((a) => ['interessado', 'proposta'].includes(a.resultado)));
  if (o.notas) {
    const n = all.filter((a) => a.nota && !['venda', 'interessado', 'proposta'].includes(a.resultado));
    if (n.length) { L.push(`*Anotações das SDRs (${n.length})*`); n.forEach((a) => L.push(`• ${a.hora} ${a.sdr} – ${a.nome}: “${a.nota}”`)); L.push(''); }
  }
  if (o.atrasados) { const at = sdrs.filter((s) => s.atrasados); if (at.length) { L.push('*Retornos atrasados*'); at.forEach((s) => L.push(`• ${s.nome}: ${s.atrasados}`)); L.push(''); } }
  if (o.rod) L.push(o.rod);
  return L.join('\n').trim();
}
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fbr = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
const rangeISO = (a, b) => { if (a > b) [a, b] = [b, a]; const out = []; for (let x = a; x <= b && out.length < 92; x = isoAdd(x, 1)) out.push(x); return out; };
const relDias = () => (S.rel.dias && S.rel.dias.length ? S.rel.dias : [hojeISO()]);
function rdSum() {
  const el = $('#rdsum'); if (!el) return;
  const d = relDias(), h = hojeISO();
  const cont = d.length > 1 && d[d.length - 1] === isoAdd(d[0], d.length - 1);
  el.textContent = (d.length === 1 ? (d[0] === h ? 'Hoje · ' : '') + d[0].slice(8, 10) + '/' + d[0].slice(5, 7) + '/' + d[0].slice(0, 4) : cont ? fbr(d[0]) + ' a ' + fbr(d[d.length - 1]) + ' (' + d.length + ' dias)' : d.length + ' datas escolhidas') + ' ▾';
}
function rdPanel() {
  const box = $('#rdlist'); if (!box) return;
  const h = hojeISO(), sel = new Set(relDias());
  const mes = S.rel.cal || relDias()[0].slice(0, 7);
  const [Y, M] = mes.split('-').map(Number);
  const first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), nd = new Date(Date.UTC(Y, M, 0)).getUTCDate();
  const NM = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
  for (let d = 1; d <= nd; d++) { const iso = `${mes}-${String(d).padStart(2, '0')}`; const fut = iso > h; cells += `<button type="button" class="cal-d ${sel.has(iso) ? 'on' : ''} ${iso === h ? 'hoje' : ''}" ${fut ? 'disabled' : `data-act="rdtog" data-v="${iso}"`}>${d}</button>`; }
  const dias = relDias();
  const q = (id, t) => `<button class="fchip" data-act="rdq" data-v="${id}">${t}</button>`;
  box.innerHTML = `<div class="chips" style="margin-bottom:8px">${q('hoje', 'Hoje')}${q('ontem', 'Ontem')}${q('7', 'Últimos 7 dias')}${q('mes', 'Este mês')}${q('mesant', 'Mês passado')}</div>
  <div class="cal-h"><button type="button" class="btn sec sm" data-act="rdmes" data-v="-1">‹</button><b>${NM[M - 1]} de ${Y}</b><button type="button" class="btn sec sm" data-act="rdmes" data-v="1" ${mes >= h.slice(0, 7) ? 'disabled' : ''}>›</button></div>
  <div class="cal"><i>D</i><i>S</i><i>T</i><i>Q</i><i>Q</i><i>S</i><i>S</i>${cells}</div>
  <div class="tiny muted" style="margin:6px 0 4px">Clique nos dias para marcar ou desmarcar quantos quiser.</div>
  <div class="row wrap" style="gap:6px;margin:6px 0"><span class="tiny muted">Intervalo:</span><input type="date" id="rdde" max="${h}" style="width:auto"><span class="tiny muted">até</span><input type="date" id="rdate" max="${h}" style="width:auto"><button type="button" class="btn sec sm" data-act="rdint">Aplicar</button></div>
  <div class="tiny muted">${dias.length} dia${dias.length === 1 ? '' : 's'} marcado${dias.length === 1 ? '' : 's'}</div>
  <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sec sm" data-act="rdq" data-v="hoje">Limpar</button><button type="button" class="btn sm" data-act="rdok">Pronto</button></div>`;
  rdSum();
}
let relTimer = null;
function relAgenda() { rdPanel(); clearTimeout(relTimer); relTimer = setTimeout(() => drawRel(true), 350); }
ACT.rdtog = (t) => { const iso = t.dataset.v, d = new Set(relDias()); if (d.has(iso)) { if (d.size > 1) d.delete(iso); } else d.add(iso); S.rel.dias = [...d].sort(); relAgenda(); };
ACT.rdmes = (t) => { const [Y, M] = (S.rel.cal || relDias()[0].slice(0, 7)).split('-').map(Number); const d = new Date(Date.UTC(Y, M - 1 + Number(t.dataset.v), 1)); S.rel.cal = d.toISOString().slice(0, 7); rdPanel(); };
ACT.rdq = (t) => {
  const h = hojeISO(), v = t.dataset.v; let r;
  if (v === 'hoje') r = [h]; else if (v === 'ontem') r = [isoAdd(h, -1)]; else if (v === '7') r = rangeISO(isoAdd(h, -6), h);
  else if (v === 'mes') r = rangeISO(h.slice(0, 7) + '-01', h);
  else { const p = isoAdd(h.slice(0, 7) + '-01', -1); r = rangeISO(p.slice(0, 7) + '-01', p); }
  S.rel.dias = r; S.rel.cal = r[0].slice(0, 7); relAgenda();
};
ACT.rdint = () => { const a = $('#rdde').value, b = $('#rdate').value; if (!a && !b) return toast('Escolha as datas do intervalo', true); const h = hojeISO(); const x = a || b, y = b || a; S.rel.dias = rangeISO(x, y).filter((i) => i <= h); if (!S.rel.dias.length) S.rel.dias = [h]; S.rel.cal = S.rel.dias[0].slice(0, 7); relAgenda(); };
ACT.rdok = () => { const d = $('#rdatas'); if (d) d.removeAttribute('open'); };
document.addEventListener('click', (e) => { const d = $('#rdatas'); if (d && d.open && !e.composedPath().includes(d)) d.removeAttribute('open'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = $('#rdatas'); if (d) d.removeAttribute('open'); } });
VIEWS.relatorio = async () => {
  if (!S.rel.dias || !S.rel.dias.length) S.rel.dias = [S.rel.data || hojeISO()];
  $('#main').innerHTML = `<div class="top"><div><h1>Relatório</h1><div class="muted small">O que cada SDR fez, com as anotações — escolha um ou vários dias</div></div></div>
  <div class="card row wrap" style="gap:8px;margin-bottom:12px">
    <details id="rdatas" class="msel"><summary id="rdsum" class="btn sec sm">Datas ▾</summary><div class="msel-p" id="rdlist" style="min-width:300px"></div></details>
    <button class="btn sec sm" data-act="reldia" data-v="-1">‹ Dia anterior</button><button class="btn sec sm" data-act="reldia" data-v="0">Hoje</button>
    <details id="rsdrs" class="msel"><summary id="rsum" class="btn sec sm">Todas as SDRs ▾</summary><div class="msel-p" id="rlist"></div></details>
    <select id="rlote" style="width:auto;max-width:260px"><option value="">Todas as listas</option></select></div>
  <div id="rbody"><p class="muted">Carregando…</p></div>`;
  $('#rlote').addEventListener('change', (e) => { S.rel.lote = e.target.value; drawRel(); });
  rdPanel();
  drawRel(true);
};
ACT.reldia = (t) => {
  const v = Number(t.dataset.v), h = hojeISO();
  const d = relDias();
  S.rel.dias = [v === 0 ? h : isoAdd(d[0], v)];
  S.rel.cal = S.rel.dias[0].slice(0, 7); rdPanel(); drawRel(true);
};
ACT.relmotivo = (t) => { S.rel.motivo = t.dataset.v; drawRel(); };
const FUNIL = ['interessado', 'proposta', 'venda'];
const filtraMotivo = (atv, m) => { const out = atv.filter((x) => matchMotivo(x, m)); if (!FUNIL.includes(m)) return out; const vistos = new Set(); return out.slice().sort((x, y) => y.criado_em - x.criado_em).filter((x) => !vistos.has(x.lead_id) && vistos.add(x.lead_id)).sort((x, y) => x.criado_em - y.criado_em); };
const matchMotivo = (a, m) => !m || (m === 'nota' ? !!a.nota : m === 'ligacao' || m === 'whatsapp' ? a.canal === m : (m === 'interessado' ? ['interessado', 'proposta', 'venda'].includes(a.resultado) : a.resultado === m));
function rsdrSum() {
  const el = $('#rsum'); if (!el || !S.rel.d) return;
  const n = S.rel.d.sdrs.filter((s) => S.rel.sel.map(String).includes(String(s.id))).map((s) => s.nome);
  el.textContent = (!n.length ? 'Todas as SDRs' : n.length <= 2 ? n.join(', ') : n.length + ' SDRs') + ' ▾';
}
function rsdrPanel() {
  const box = $('#rlist'); if (!box || !S.rel.d) return;
  const sel = S.rel.sel.map(String);
  box.innerHTML = `<div class="tiny muted" style="margin-bottom:6px">Marque as SDRs que quer ver</div>` + S.rel.d.sdrs.map((s) => `<label><input type="checkbox" data-sdr="${s.id}" ${sel.includes(String(s.id)) ? 'checked' : ''}> ${esc(s.nome)}</label>`).join('') + `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sec sm" data-act="relsdrclr">Mostrar todas</button><button class="btn sm" data-act="rsdrok">Pronto</button></div>`;
  rsdrSum();
}
ACT.rsdrok = () => { const d = $('#rsdrs'); if (d) d.removeAttribute('open'); };
document.addEventListener('click', (e) => { const d = $('#rsdrs'); if (d && d.open && !e.target.closest('#rsdrs')) d.removeAttribute('open'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = $('#rsdrs'); if (d) d.removeAttribute('open'); } });
ACT.relsdrclr = () => { S.rel.sel = []; rsdrPanel(); drawRel(); };
document.addEventListener('change', (e) => {
  const id = e.target.dataset && e.target.dataset.sdr; if (!id) return;
  const sel = S.rel.sel.map(String); const i = sel.indexOf(id);
  if (e.target.checked && i < 0) sel.push(id); else if (!e.target.checked && i >= 0) sel.splice(i, 1);
  S.rel.sel = sel; rsdrSum(); drawRel();
});
const loteKey = (a) => a.lote || '__none';
const loteNome = (k) => (k === '__none' ? 'Sem lista' : k);
function cliStats(work) {
  const s = { ligacoes: 0, atendidas: 0, whatsapp: 0, respostas: 0, interessados: 0, propostas: 0, vendas: 0, valor: 0, contatos: new Set(work.map((r) => r.lead_id)).size };
  const vi = new Set(), vp = new Set(), vv = new Set();
  for (const r of work) {
    if (r.canal === 'ligacao') { s.ligacoes++; if (!['nao_atendeu', 'caixa_postal', 'invalido'].includes(r.resultado)) s.atendidas++; }
    else if (r.canal === 'whatsapp') { if (r.resultado === 'enviado') s.whatsapp++; }
    if (['falou', 'respondeu', 'interessado', 'proposta', 'venda'].includes(r.resultado) && r.canal === 'whatsapp') s.respostas++;
    if (['interessado', 'proposta', 'venda'].includes(r.resultado)) vi.add(r.lead_id);
    if (['proposta', 'venda'].includes(r.resultado)) vp.add(r.lead_id);
    if (r.resultado === 'venda') { vv.add(r.lead_id); s.valor += r.valor || 0; }
  }
  s.interessados = vi.size; s.propostas = vp.size; s.vendas = vv.size;
  return s;
}
function viewLote(s, lo) {
  const f = (arr) => arr.filter((a) => loteKey(a) === lo);
  const atv = f(s.atividades), work = atv.filter((a) => a.canal !== 'nota');
  return { ...s, ...cliStats(work), atividades: atv, vendas_lista: f(s.vendas_lista), interessados_lista: f(s.interessados_lista), primeira: work.length ? work[0].hora : null, ultima: work.length ? work[work.length - 1].hora : null };
}
function listasLinha(s) {
  const m = new Map();
  for (const a of s.atividades) if (a.canal !== 'nota') { const k = loteKey(a); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(a.lead_id); }
  if (!m.size) return '';
  return `<div class="tiny" style="margin:2px 0 8px">Listas: ${[...m.entries()].sort((x, y) => y[1].size - x[1].size).map(([k, v]) => `<b>${esc(loteNome(k))}</b> (${v.size})`).join(' · ')}</div>`;
}
function rloteFill() {
  const sel = $('#rlote'); if (!sel || !S.rel.d) return;
  const m = new Map();
  for (const s of S.rel.d.sdrs) for (const a of s.atividades) if (a.canal !== 'nota') { const k = loteKey(a); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(a.lead_id); }
  if (S.rel.lote && !m.has(S.rel.lote)) S.rel.lote = '';
  sel.innerHTML = '<option value="">Todas as listas</option>' + [...m.entries()].sort((x, y) => y[1].size - x[1].size).map(([k, v]) => `<option value="${esc(k)}" ${S.rel.lote === k ? 'selected' : ''}>${esc(loteNome(k))} (${v.size} contato${v.size === 1 ? "" : "s"})</option>`).join('');
}
async function drawRel(fetchNew) {
  const box = $('#rbody'); if (!box) return;
  if (fetchNew) { box.innerHTML = '<p class="muted">Carregando…</p>'; try { S.rel.d = await api('/relatorio?datas=' + relDias().join(',')); } catch (e) { box.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; } rsdrPanel(); rloteFill(); }
  const d = S.rel.d, mo = S.rel.motivo, sel = S.rel.sel.map(String), lo = S.rel.lote || '';
  const base = d.sdrs.filter((s) => !sel.length || sel.includes(String(s.id)));
  const list = lo ? base.map((s) => viewLote(s, lo)) : base;
  const t = (sel.length || lo) ? list.reduce((a, s) => { for (const k of ['contatos', 'ligacoes', 'atendidas', 'whatsapp', 'respostas', 'interessados', 'vendas', 'valor']) a[k] = (a[k] || 0) + (s[k] || 0); return a; }, {}) : d.totais;
  const cnt = (m) => list.reduce((a, s) => a + filtraMotivo(s.atividades, m).length, 0);
  const chips = [['', 'Todos'], ...MOTIVOS.filter((m) => cnt(m[0])).map((m) => [m[0], m[0] === 'interessado' ? 'Interessados (c/ proposta e venda)' : m[1]]), ['nota', 'Com anotação']];
  const fchips = `<div class="chips">${chips.map((c) => `<button class="fchip ${mo === c[0] ? 'on' : ''}" data-act="relmotivo" data-v="${c[0]}">${esc(c[1])} <b>${cnt(c[0])}</b></button>`).join('')}</div>`;
  const card = (s) => {
    const fil = filtraMotivo(s.atividades, mo).slice().reverse();
    return `<div class="card sdr-card" style="margin-top:12px"><div class="row sp"><div><b>${esc(s.nome)}</b><div class="tiny muted">${s.atividades.length ? (d.multi ? `${s.contatos} contatos · ${s.atividades.length} atividades` : `Das ${s.primeira || '—'} às ${s.ultima || '—'} · ${s.contatos} contatos`) : (d.multi ? 'Sem atividade no período' : 'Sem atividade neste dia')}</div>${lo ? '' : listasLinha(s)}</div>${s.atrasados ? `<span class="chip bad">${s.atrasados} atrasados</span>` : ''}</div>
    <div class="nums"><div><b>${num(s.ligacoes)}</b><span>ligações</span></div><div><b>${num(s.whatsapp)}</b><span>WhatsApp</span></div><div><b>${num(s.interessados)}</b><span>interessados</span></div><div><b>${num(s.vendas)}</b><span>vendas</span></div></div>
    ${mo ? (fil.length ? `<div class="sec-title">${fil.length} ${FUNIL.includes(mo) ? 'contato' : 'atividade'}${fil.length === 1 ? '' : 's'} no filtro</div>${fil.map((a) => atvRow({ ...a, sdr_nome: s.nome })).join('')}` : '<p class="muted small" style="margin-top:10px">Nada neste filtro.</p>')
    : `${s.vendas_lista.length ? `<div class="sec-title">Vendas</div>${s.vendas_lista.map((a) => atvRow({ ...a, sdr_nome: s.nome })).join('')}` : ''}
    ${s.atividades.length ? `<details style="margin-top:10px"><summary class="small"><b>Todas as atividades (${s.atividades.length})</b></summary>${fil.map((a) => atvRow({ ...a, sdr_nome: s.nome })).join('')}</details>` : ''}`}</div>`;
  };
  box.innerHTML = `<div class="row sp wrap" style="margin-bottom:8px"><h2 style="margin:0">${esc(d.titulo.charAt(0).toUpperCase() + d.titulo.slice(1))}</h2><button class="btn sec sm" data-act="relprint">Imprimir / PDF</button></div>
  <div class="kpis"><div class="kpi"><div class="l">Contatos</div><div class="v">${num(t.contatos)}</div><div class="s">trabalhados</div></div>
    <div class="kpi"><div class="l">Ligações</div><div class="v">${num(t.ligacoes)}</div><div class="s">${num(t.atendidas)} atendidas</div></div>
    <div class="kpi"><div class="l">WhatsApp</div><div class="v">${num(t.whatsapp)}</div><div class="s">${num(t.respostas)} respostas</div></div>
    <div class="kpi hl"><div class="l">Vendas</div><div class="v">${num(t.vendas)}</div><div class="s">${money(t.valor)} · ${num(t.interessados)} interessados</div></div></div>
  ${lo ? `<div class="alert" style="margin-bottom:8px">Mostrando só a lista <b>${esc(loteNome(lo))}</b>.</div>` : ''}<div class="sec-title">Filtrar por motivo</div>${fchips}
  ${list.map(card).join('') || '<p class="muted">Nenhuma SDR cadastrada.</p>'}`;
}
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.opt; if (!k) return;
  const o = relOpts(); o[k] = e.target.checked; relSave(o); regenMsg();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'rcab' && e.target.id !== 'rrod') return;
  const o = relOpts(); o.cab = $('#rcab').value; o.rod = $('#rrod').value; relSave(o); regenMsg();
});
function regenMsg() {
  const d = S.env.d, ta = $('#rmsg'); if (!d || !ta) return;
  const sl = S.env.sel.map(String), list = d.sdrs.filter((s) => !sl.length || sl.includes(String(s.id)));
  ta.value = buildMsg(d, relOpts(), list);
}
ACT.relregen = () => { regenMsg(); toast('Texto refeito'); };
ACT.relcopy = async () => { try { await navigator.clipboard.writeText($('#rmsg').value); toast('Copiado — cole no WhatsApp'); } catch (e) { $('#rmsg').select(); toast('Selecione e copie manualmente', true); } };
ACT.relwa = () => { window.open('https://wa.me/?text=' + encodeURIComponent($('#rmsg').value), '_blank'); };
ACT.relprint = () => { document.querySelectorAll('#rbody details').forEach((x) => { x.open = true; }); window.print(); };

/* ---------- enviar relatório (gestor) ---------- */
S.env = S.env || { data: '', user: '', d: null };
S.env.sel = S.env.sel || [];
function esdrSum() {
  const el = $('#esum'); if (!el || !S.env.d) return;
  const n = S.env.d.sdrs.filter((s) => S.env.sel.map(String).includes(String(s.id))).map((s) => s.nome);
  el.textContent = (!n.length ? 'Todas as SDRs' : n.length <= 2 ? n.join(', ') : n.length + ' SDRs') + ' ▾';
}
function esdrPanel() {
  const box = $('#elist'); if (!box || !S.env.d) return;
  const sel = S.env.sel.map(String);
  box.innerHTML = `<div class="tiny muted" style="margin-bottom:6px">Marque as SDRs que entram na mensagem</div>` + S.env.d.sdrs.map((s) => `<label><input type="checkbox" data-esdr="${s.id}" ${sel.includes(String(s.id)) ? 'checked' : ''}> ${esc(s.nome)}</label>`).join('') + `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sec sm" data-act="esdrclr">Mostrar todas</button><button class="btn sm" data-act="esdrok">Pronto</button></div>`;
  esdrSum();
}
ACT.esdrok = () => { const d = $('#esdrs'); if (d) d.removeAttribute('open'); };
ACT.esdrclr = () => { S.env.sel = []; esdrPanel(); regenMsg(); };
document.addEventListener('click', (e) => { const d = $('#esdrs'); if (d && d.open && !e.target.closest('#esdrs')) d.removeAttribute('open'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = $('#esdrs'); if (d) d.removeAttribute('open'); } });
document.addEventListener('change', (e) => {
  const id = e.target.dataset && e.target.dataset.esdr; if (!id) return;
  const sel = S.env.sel.map(String); const i = sel.indexOf(id);
  if (e.target.checked && i < 0) sel.push(id); else if (!e.target.checked && i >= 0) sel.splice(i, 1);
  S.env.sel = sel; esdrSum(); regenMsg();
});
VIEWS.envio = async () => {
  if (!S.env.data) S.env.data = hojeISO();
  const o = relOpts(), ck = (k, l) => `<label class="chk"><input type="checkbox" data-opt="${k}" ${o[k] ? 'checked' : ''}> ${l}</label>`;
  $('#main').innerHTML = `<div class="top"><div><h1>Enviar relatório</h1><div class="muted small">Monte a mensagem do dia, ajuste e envie</div></div></div>
  <div class="env-grid">
    <div class="card"><div class="sec-title" style="margin-top:0">Dia e SDR</div>
      <div class="row wrap" style="gap:8px"><input type="date" id="edata" value="${S.env.data}" max="${hojeISO()}" style="width:auto"><button class="btn sec sm" data-act="envdia" data-v="-1">‹ Anterior</button><button class="btn sec sm" data-act="envdia" data-v="0">Hoje</button></div>
      <details id="esdrs" class="msel" style="margin-top:8px"><summary id="esum" class="btn sec sm">Todas as SDRs ▾</summary><div class="msel-p" id="elist"></div></details>
      <div class="sec-title">O que incluir</div>
      <div class="opts col">${ck('resumo', 'Resumo do dia')}${ck('tabgeral', 'Tabulação por motivo')}${ck('tabsdr', 'Resultado por SDR')}${ck('vendas', 'Vendas')}${ck('interessados', 'Interessados e propostas')}${ck('notas', 'Anotações das SDRs')}${ck('atrasados', 'Retornos atrasados')}${ck('tel', 'Mostrar telefones')}</div>
      <div class="sec-title">Texto</div>
      <input type="text" id="rcab" value="${esc(o.cab)}" placeholder="Título (ex.: Relatório SDR)"><input type="text" id="rrod" value="${esc(o.rod)}" placeholder="Rodapé / assinatura" style="margin-top:8px"></div>
    <div class="card"><div class="row sp"><b>Mensagem</b><span class="muted tiny">pode editar o texto</span></div>
      <textarea id="rmsg" rows="22" style="width:100%;margin-top:8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px" placeholder="Carregando…"></textarea>
      <div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn sm" data-act="relcopy">${ic('copy', 16)} Copiar</button><button class="btn sec sm" data-act="relwa">Abrir no WhatsApp</button><button class="btn sec sm" data-act="relregen">Refazer texto</button></div></div>
  </div>`;
  $('#edata').addEventListener('change', (e) => { S.env.data = e.target.value || hojeISO(); loadEnv(); });
  loadEnv();
};
ACT.envdia = (t) => {
  const v = Number(t.dataset.v);
  if (v === 0) S.env.data = hojeISO();
  else { const d = new Date(S.env.data + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + v); S.env.data = d.toISOString().slice(0, 10); }
  $('#edata').value = S.env.data; loadEnv();
};
async function loadEnv() {
  const ta = $('#rmsg'); if (!ta) return;
  try { S.env.d = await api('/relatorio?data=' + S.env.data); } catch (e) { ta.value = e.message; return; }
  esdrPanel();
  regenMsg();
}

/* editar atividade */
ACT.editint = (t) => {
  const h = S.ints[t.dataset.id]; if (!h) return;
  const opts = { ligacao: RES_LIG, whatsapp: RES_WA, nota: [['nota', 'Anotação']] }[h.canal] || [];
  modal(`<h2>Editar atividade</h2><div class="muted small">${CANAL_L[h.canal] || h.canal} · ${esc(h.nome || '')} · ${fdt(h.criado_em)}</div>
    <label class="field"><span>Motivo / resultado</span><select id="eres">${opts.map((o) => `<option value="${o[0]}" ${o[0] === h.resultado ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
    <label class="field" id="evwrap" style="${h.resultado === 'venda' ? '' : 'display:none'}"><span>Valor da venda (R$)</span><input type="number" id="eval" value="${h.valor || ''}" min="0" step="any"></label>
    <label class="field"><span>Anotação</span><textarea id="enota" rows="3">${esc(h.nota || '')}</textarea></label>
    <p class="muted tiny">Se for a última atividade do contato, o status dele acompanha o novo motivo.</p>
    <div class="row" style="margin-top:12px"><button class="btn sec grow" data-act="close">Cancelar</button><button class="btn grow" data-act="saveint" data-id="${h.id}">Salvar</button></div>`);
  $('#eres').addEventListener('change', (e) => { $('#evwrap').style.display = e.target.value === 'venda' ? '' : 'none'; });
};
ACT.saveint = async (t) => {
  try {
    const body = { resultado: $('#eres').value, nota: $('#enota').value };
    if (body.resultado === 'venda') body.valor = $('#eval').value;
    await api('/interacoes/' + t.dataset.id, { method: 'PUT', body });
    closeModal(); toast('Atividade atualizada');
    if (S.view === 'relatorio') drawRel(true); else if (S.view === 'painel') VIEWS.painel(true); else if (S.view === 'contatos') loadLeads();
  } catch (e) { toast(e.message, true); }
};

/* ---------- equipe ---------- */
VIEWS.equipe = async () => {
  S.users = await api('/usuarios');
  const row = (u) => `<div class="list-item" data-act="edituser" data-id="${u.id}"><div class="ava">${esc(first(u.nome)[0] || '?')}</div>
    <div class="grow"><b>${esc(u.nome)}</b><div class="muted small">@${esc(u.usuario)}${u.papel === 'sdr' ? ` · meta ${u.meta_ligacoes} lig. / ${u.meta_whatsapp} WhatsApp` : ''}</div></div>
    <div class="pills"><span class="chip ${u.papel === 'gestor' ? 'vio' : 'blue'}">${u.papel === 'gestor' ? 'Gestor' : 'SDR'}</span>${u.ativo ? '' : '<span class="chip bad">Inativo</span>'}</div></div>`;
  const ger = S.users.filter((u) => u.papel === 'gestor'), sd = S.users.filter((u) => u.papel !== 'gestor');
  $('#main').innerHTML = `<div class="top"><div><h1>Equipe</h1><div class="muted small">Logins, senhas, perfis e metas. Toque numa pessoa para editar ou excluir.</div></div><div class="row" style="gap:8px"><button class="btn sec sm" data-act="newuser" data-v="gestor">${ic('plus', 16)} Novo administrador</button><button class="btn sun sm" data-act="newuser" data-v="sdr">${ic('plus', 16)} Nova SDR</button></div></div>
  <div class="sec-title">Administradores (${ger.length})</div><div class="card" style="padding:6px 14px">${ger.map(row).join('') || '<p class="muted">Nenhum</p>'}</div>
  <div class="sec-title">SDRs (${sd.length})</div><div class="card" style="padding:6px 14px">${sd.map(row).join('') || '<p class="muted">Nenhuma</p>'}</div>`;
};
ACT.newuser = (t) => modal(`<h2>${t && t.dataset.v === 'gestor' ? 'Novo administrador' : 'Nova pessoa'}</h2>
  <label class="field"><span>Nome</span><input type="text" id="un"></label>
  <label class="field"><span>Usuário (para entrar)</span><input type="text" id="uu" autocapitalize="none" autocorrect="off"></label>
  <label class="field"><span>Senha provisória (mínimo 6 caracteres)</span><div class="row" style="gap:6px"><input type="text" id="up" class="grow"><button type="button" class="btn sec sm" data-act="gensenha" data-v="up">Gerar</button></div></label>
  <div class="two"><label class="field"><span>Perfil</span><select id="ur"><option value="sdr" ${t && t.dataset.v === 'gestor' ? '' : 'selected'}>SDR</option><option value="gestor" ${t && t.dataset.v === 'gestor' ? 'selected' : ''}>Gestor (administrador)</option></select></label>
  <label class="field"><span>Meta de ligações/dia</span><input type="number" id="ul" value="80"></label></div>
  <label class="field"><span>Meta de WhatsApp/dia</span><input type="number" id="uw" value="80"></label>
  <p class="muted small">A pessoa troca a senha no primeiro acesso.</p>
  <div class="row" style="margin-top:14px"><button class="btn sec grow" data-act="close">Cancelar</button><button class="btn grow" data-act="saveuser">Criar</button></div>`);
ACT.saveuser = async () => {
  try {
    await api('/usuarios', { method: 'POST', body: { nome: $('#un').value, usuario: $('#uu').value, senha: $('#up').value, papel: $('#ur').value, meta_ligacoes: $('#ul').value, meta_whatsapp: $('#uw').value } });
    closeModal(); toast('Pessoa cadastrada'); go('equipe');
  } catch (e) { toast(e.message, true); }
};
ACT.gensenha = (t) => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let k = 0; k < 8; k++) s += c[Math.floor(Math.random() * c.length)]; $('#' + t.dataset.v).value = s; };
ACT.edituser = (t) => {
  const u = S.users.find((x) => String(x.id) === t.dataset.id), eu = S.user && S.user.id === u.id;
  modal(`<h2>${esc(u.nome)}</h2>
  <label class="field"><span>Nome</span><input type="text" id="en" value="${esc(u.nome)}"></label>
  <div class="two"><label class="field"><span>Usuário (login)</span><input type="text" id="eu" value="${esc(u.usuario)}" autocapitalize="none" autocorrect="off"></label>
  <label class="field"><span>Perfil</span><select id="ep" ${eu ? 'disabled' : ''}><option value="sdr" ${u.papel === 'sdr' ? 'selected' : ''}>SDR</option><option value="gestor" ${u.papel === 'gestor' ? 'selected' : ''}>Gestor (administrador)</option></select></label></div>
  <div class="two"><label class="field"><span>Meta de ligações/dia</span><input type="number" id="el" value="${u.meta_ligacoes}"></label>
  <label class="field"><span>Meta de WhatsApp/dia</span><input type="number" id="ew" value="${u.meta_whatsapp}"></label></div>
  <label class="field"><span>Nova senha (deixe vazio para manter)</span><div class="row" style="gap:6px"><input type="text" id="es" class="grow"><button type="button" class="btn sec sm" data-act="gensenha" data-v="es">Gerar</button></div></label>
  <label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" id="et" style="width:auto" checked> <span class="small">Pedir para a pessoa trocar a senha no próximo acesso</span></label>
  <label class="field"><span>Situação</span><select id="ea" ${eu ? 'disabled' : ''}><option value="1" ${u.ativo ? 'selected' : ''}>Ativo</option><option value="0" ${u.ativo ? '' : 'selected'}>Inativo (sem acesso, mantém o histórico)</option></select></label>
  <div class="row" style="margin-top:14px">${eu ? '' : `<button class="btn danger sm" data-act="deluser" data-id="${u.id}">Excluir</button>`}<button class="btn sec grow" data-act="close">Cancelar</button><button class="btn grow" data-act="updateuser" data-id="${u.id}">Salvar</button></div>`);
};
ACT.updateuser = async (t) => {
  const eu = S.user && String(S.user.id) === t.dataset.id;
  try {
    const body = { nome: $('#en').value, usuario: $('#eu').value, meta_ligacoes: $('#el').value, meta_whatsapp: $('#ew').value, senha: $('#es').value || undefined, trocar_senha: $('#et').checked };
    if (!eu) { body.papel = $('#ep').value; body.ativo = $('#ea').value === '1' ? 1 : 0; }
    await api('/usuarios/' + t.dataset.id, { method: 'PUT', body });
    closeModal(); toast('Atualizado'); go('equipe');
  } catch (e) { toast(e.message, true); }
};
ACT.deluser = async (t) => {
  const u = S.users.find((x) => String(x.id) === t.dataset.id);
  let uso; try { uso = await api('/usuarios/' + u.id + '/uso'); } catch (e) { return toast(e.message, true); }
  const outros = S.users.filter((x) => x.id !== u.id && x.ativo);
  modal(`<h2>Excluir ${esc(u.nome)}?</h2><p class="muted small">@${esc(u.usuario)} deixa de existir e não consegue mais entrar. Isso não pode ser desfeito.</p>
  ${uso.leads ? `<label class="field"><span>${uso.leads} contato${uso.leads === 1 ? '' : 's'} desta pessoa: o que fazer?</span><select id="dl"><option value="liberar">Deixar sem dono (voltam para a fila)</option>${outros.map((x) => `<option value="${x.id}">Passar para ${esc(x.nome)}</option>`).join('')}</select></label>` : ''}
  ${uso.interacoes ? `<label class="row" style="gap:8px;margin-top:10px;align-items:flex-start"><input type="checkbox" id="dh" style="width:auto;margin-top:3px"> <span class="small">Apagar também as <b>${uso.interacoes}</b> atividades (ligações, WhatsApp, anotações) registradas por ela. Sem marcar, não dá para excluir: use <b>Inativo</b> para manter o histórico.</span></label>` : ''}
  <div class="row" style="margin-top:14px"><button class="btn sec grow" data-act="close">Cancelar</button><button class="btn danger grow" data-act="deluserok" data-id="${u.id}">Excluir de vez</button></div>`);
};
ACT.deluserok = async (t) => {
  const dl = $('#dl'), dh = $('#dh');
  const q = new URLSearchParams({ leads: dl ? dl.value : 'liberar', apagar_historico: dh && dh.checked ? '1' : '0' });
  try { await api('/usuarios/' + t.dataset.id + '?' + q, { method: 'DELETE' }); closeModal(); toast('Usuário excluído'); go('equipe'); }
  catch (e) { toast(e.message, true); }
};

/* ---------- listas trabalhadas (gestor) ---------- */
S.lst = S.lst || { de: '', ate: '', d: [] };
const diaISO = (off) => new Date(Date.now() - 3 * 3600 * 1000 - off * 86400000).toISOString().slice(0, 10);
VIEWS.listas = async () => {
  $('#main').innerHTML = `<div class="top"><div><h1>Listas</h1><div class="muted small">Todas as listas trabalhadas, com tabulações, e exportação para Excel (CSV)</div></div>
    <div class="row wrap" style="gap:8px"><button class="btn sec sm" data-act="lstexp" data-lote="__all" data-modo="contatos">${ic('download', 16)} Exportar todos os contatos</button><button class="btn sec sm" data-act="lstexp" data-lote="__all" data-modo="contatos" data-cpc="1">${ic('download', 16)} Exportar sem CPC</button><button class="btn sec sm" data-act="lstexp" data-lote="__all" data-modo="atividades">${ic('download', 16)} Tudo por atividade</button></div></div>
  <div class="muted tiny" style="margin:-4px 0 10px">“Exportar contatos” traz todos os contatos da lista, inclusive os nunca ligados, com o histórico completo (não depende do período). “Sem CPC” = já tentou, nunca falou com a pessoa e a última tabulação é caixa postal, não atendeu ou mensagem sem resposta.</div>
  <div class="card row wrap" style="gap:8px;margin-bottom:12px"><span class="small muted">Período</span><input type="date" id="lde" value="${S.lst.de}" style="width:auto"><span class="small muted">até</span><input type="date" id="late" value="${S.lst.ate}" style="width:auto">
    <button class="btn sec sm" data-act="lstper" data-v="tudo">Tudo</button><button class="btn sec sm" data-act="lstper" data-v="hoje">Hoje</button><button class="btn sec sm" data-act="lstper" data-v="7">7 dias</button><button class="btn sec sm" data-act="lstper" data-v="mes">Este mês</button></div>
  <div id="lbody"><p class="muted">Carregando…</p></div>`;
  $('#lde').addEventListener('change', (e) => { S.lst.de = e.target.value; loadLst(); });
  $('#late').addEventListener('change', (e) => { S.lst.ate = e.target.value; loadLst(); });
  loadLst();
};
ACT.lstper = (t) => {
  const v = t.dataset.v;
  if (v === 'tudo') { S.lst.de = ''; S.lst.ate = ''; } else if (v === 'hoje') { S.lst.de = diaISO(0); S.lst.ate = diaISO(0); } else if (v === '7') { S.lst.de = diaISO(6); S.lst.ate = diaISO(0); } else { S.lst.de = diaISO(0).slice(0, 8) + '01'; S.lst.ate = diaISO(0); }
  $('#lde').value = S.lst.de; $('#late').value = S.lst.ate; loadLst();
};
const lstQS = () => { const p = new URLSearchParams(); if (S.lst.de) p.set('de', S.lst.de); if (S.lst.ate || S.lst.de) p.set('ate', S.lst.ate || S.lst.de); return p; };
async function loadLst() {
  const box = $('#lbody'); if (!box) return;
  try { S.lst.d = await api('/listas?' + lstQS()); } catch (e) { box.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  const L = S.lst.d;
  if (!L.length) { box.innerHTML = '<div class="card"><p class="muted">Nenhuma lista importada ainda.</p></div>'; return; }
  const tot = L.reduce((a, x) => ({ c: a.c + x.trabalhados, l: a.l + x.ligacoes, v: a.v + x.vendas }), { c: 0, l: 0, v: 0 });
  box.innerHTML = `<div class="muted small" style="margin-bottom:6px">${L.length} lista${L.length === 1 ? '' : 's'} · ${num(tot.c)} contatos trabalhados · ${num(tot.l)} ligações · ${num(tot.v)} vendas</div>` + L.map((x, i) => `<div class="card" style="margin-top:12px">
    <div class="row sp wrap" style="gap:8px"><div><b>${esc(x.nome)}</b><div class="tiny muted">${num(x.total)} contato${x.total === 1 ? '' : 's'} na lista · ${num(x.trabalhados)} trabalhados · ${x.ultima ? 'última atividade ' + fdt(x.ultima) : 'sem atividade no período'}</div></div>
      <div class="row wrap" style="gap:6px"><button class="btn sec sm" data-act="lstexp" data-i="${i}" data-modo="contatos">${ic('download', 16)} Exportar contatos</button><button class="btn sec sm" data-act="lstexp" data-i="${i}" data-modo="contatos" data-cpc="1">${ic('download', 16)} Sem CPC</button><button class="btn sec sm" data-act="lstexp" data-i="${i}" data-modo="atividades">${ic('download', 16)} Exportar atividades</button></div></div>
    <div class="nums" style="margin-top:10px"><div><b>${num(x.ligacoes)}</b><span>ligações (${num(x.atendidas)} atend.)</span></div><div><b>${num(x.whatsapp)}</b><span>WhatsApp</span></div><div><b>${num(x.interessados)}</b><span>interessados</span></div><div><b>${num(x.vendas)}</b><span>vendas${x.valor ? ' · ' + money(x.valor) : ''}</span></div></div>
    <div class="tiny" style="margin-top:8px"><b>Quem trabalhou:</b> ${x.sdrs.map((s) => `${esc(s.nome)} (${s.contatos} contato${s.contatos === 1 ? '' : 's'} · ${s.ligacoes} lig. · ${s.whatsapp} WhatsApp)`).join(' · ') || '—'}</div>
    <details style="margin-top:8px"><summary class="small"><b>Tabulações e situação dos contatos</b></summary>
      <div class="sec-title">Tabulações marcadas${x.notas ? ` · ${x.notas} com anotação` : ''}</div><div class="chips">${Object.entries(x.tabulacoes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="fchip">${esc(RES_LABEL[k] || k)} <b>${v}</b></span>`).join('')}</div>
      <div class="sec-title">Situação atual dos contatos da lista</div><div class="chips">${Object.entries(x.status).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="fchip">${esc((STATUS[k] || [k])[0])} <b>${v}</b></span>`).join('')}</div></details></div>`).join('');
}
ACT.lstexp = async (t) => {
  const p = lstQS(); const i = t.dataset.i;
  p.set('lote', i !== undefined ? (S.lst.d[i].lote || '__none') : t.dataset.lote); p.set('modo', t.dataset.modo); if (t.dataset.cpc) p.set('semcpc', '1');
  try {
    const r = await fetch('/api/listas/export?' + p, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('Falha ao exportar');
    const m = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '');
    const blob = await r.blob(), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = m ? m[1] : 'lista.csv'; document.body.appendChild(a); a.click(); a.remove();
    toast('Arquivo gerado');
  } catch (e) { toast(e.message, true); }
};

/* ---------- mensagens ---------- */
VIEWS.mensagens = async () => {
  S.msgs = await api('/mensagens');
  const lotes = await api('/lotes').catch(() => []);
  const dl = `<datalist id="lotesdl">${lotes.map((x) => `<option value="${esc(x.lote)}">`).join('')}</datalist>`;
  const campo = (id, v) => `<label class="field"><span>Campanha (deixe vazio para valer para todas)</span><input type="text" list="lotesdl" id="ml${id}" value="${esc(v || '')}" placeholder="Nome do lote, ex.: Feirão Minha Casa Minha Vida"></label>`;
  const card = (m) => `<div class="card"><label class="field" style="margin-top:0"><span>Título</span><input type="text" id="mt${m.id}" value="${esc(m.titulo)}"></label>${campo(m.id, m.lote)}
    <label class="field"><span>Versões do texto (separe com uma linha contendo ---)</span><textarea id="mv${m.id}" style="min-height:170px">${esc(m.variantes.join('\n---\n'))}</textarea></label>
    <div class="row" style="margin-top:12px"><button class="btn danger sm" data-act="delmsg" data-id="${m.id}">Excluir</button><button class="btn grow" data-act="savemsg" data-id="${m.id}">Salvar</button></div></div>`;
  $('#main').innerHTML = `<div class="top"><div><h1>Mensagens</h1><div class="muted small">Modelos do WhatsApp com várias versões</div></div></div>
  <div class="alert">Variáveis: <b>{empresa}</b>, <b>{nome}</b> primeiro nome do cliente, <b>{nome_completo}</b>, <b>{cidade}</b>, <b>{consumo}</b>, <b>{sdr}</b> primeiro nome da SDR e <b>{link}</b> link do material (definido em Ajustes). Varie as versões: textos iguais enviados em massa aumentam o risco de bloqueio.</div>
  <div style="margin-top:14px">${S.msgs.map(card).join('')}</div>
  ${dl}<div class="sec-title">Novo modelo</div>
  <div class="card"><label class="field" style="margin-top:0"><span>Título</span><input type="text" id="mt0" placeholder="Ex.: Retomada de contato"></label>${campo(0, '')}
  <label class="field"><span>Versões do texto (separe com ---)</span><textarea id="mv0" style="min-height:130px" placeholder="Oi, {nome}! ...&#10;---&#10;Olá, {nome}, tudo bem? ..."></textarea></label>
  <button class="btn block" style="margin-top:12px" data-act="savemsg" data-id="0">Criar modelo</button></div>`;
};
ACT.savemsg = async (t) => {
  const id = t.dataset.id, variantes = $('#mv' + id).value.split(/\n\s*---+\s*\n/).map((x) => x.trim()).filter(Boolean);
  try {
    await api(id === '0' ? '/mensagens' : '/mensagens/' + id, { method: id === '0' ? 'POST' : 'PUT', body: { titulo: $('#mt' + id).value, lote: $('#ml' + id).value, variantes } });
    toast('Modelo salvo'); go('mensagens');
  } catch (e) { toast(e.message, true); }
};
ACT.delmsg = async (t) => { if (!confirm('Excluir este modelo?')) return; try { await api('/mensagens/' + t.dataset.id, { method: 'DELETE' }); toast('Modelo excluído'); go('mensagens'); } catch (e) { toast(e.message, true); } };

/* ---------- ajustes ---------- */
VIEWS.config = async () => {
  S.config = await api('/config'); const c = S.config;
  const f = (k, label, type, hint) => `<label class="field"><span>${label}</span><input type="${type || 'text'}" id="c_${k}" value="${esc(c[k])}">${hint ? `<div class="tiny muted" style="margin-top:4px">${hint}</div>` : ''}</label>`;
  $('#main').innerHTML = `<div class="top"><div><h1>Ajustes</h1><div class="muted small">Regras da operação</div></div></div>
  <div class="card"><h3>Geral</h3>${f('empresa', 'Nome exibido no sistema')}${f('pdf_link', 'Link do material (PDF, imagem ou simulação)', 'text', 'Entra no lugar de {link} nas mensagens. Pode ser um link do Drive ou do site.')}</div>
  <div class="card"><h3>Proteção do número no WhatsApp</h3>
    ${f('wa_limite_dia', 'Limite de mensagens por SDR por dia', 'number', 'Comece com 30 a 40 em número novo e suba aos poucos.')}
    ${f('wa_intervalo_s', 'Intervalo mínimo entre envios (segundos)', 'number', 'O botão do WhatsApp só libera depois desse tempo.')}</div>
  <div class="card"><h3>Cadência de follow-up</h3>
    ${f('max_tentativas', 'Tentativas sem contato antes de encerrar o contato', 'number')}
    ${f('cadencia_nao_atendeu_h', 'Retorno após não atender (horas)', 'number')}
    ${f('cadencia_enviado_h', 'Retorno após enviar WhatsApp (horas)', 'number')}
    ${f('cadencia_conversa_h', 'Retorno após conversa ou interesse (horas)', 'number')}
    ${f('cadencia_proposta_h', 'Retorno após proposta (horas)', 'number')}</div>
  <button class="btn block" style="margin-top:14px" data-act="savecfg">Salvar ajustes</button>`;
};
ACT.savecfg = async () => {
  const body = {}; $$('[id^="c_"]').forEach((i) => { body[i.id.slice(2)] = i.value; });
  try { S.config = await api('/config', { method: 'PUT', body }); toast('Ajustes salvos'); } catch (e) { toast(e.message, true); }
};

/* ---------- eventos ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act];
  if (fn) { e.preventDefault(); fn(t, e); }
});

boot();
