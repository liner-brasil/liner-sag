// Liner SAG — ponte entre as telas e o Supabase.
// As telas foram feitas para o banco do Claude (window.claude.use('db')).
// Este arquivo oferece a mesma interface, mas grava no Supabase, com login.
// Requer supabase.js (carregado antes) e o atributo data-app no <script>.
(function () {
  'use strict';
  // Só o endereço oficial usa o banco oficial. Qualquer outro endereço
  // (sistema de teste teste.liner-sag.pages.dev, prévias de mudanças, computador local)
  // usa o banco de TESTE, com cópia dos dados: nada feito ali afeta os dados reais.
  // Endereço com ponto no final (liner-sag.pages.dev.) é o mesmo site: volta para o endereço normal
  if (/\.$/.test(location.hostname)) {
    location.replace(location.href.replace(location.host, location.host.replace(/\.(:|$)/, '$1')));
    return;
  }
  var OFICIAL = location.hostname.replace(/\.$/, '') === 'liner-sag.pages.dev';
  var SUPABASE_URL = OFICIAL ? 'https://kqbtvyvjusrzckovdtrs.supabase.co'
                             : 'https://rrcdjuosqzvflfklsclb.supabase.co';
  var SUPABASE_KEY = OFICIAL ? 'sb_publishable_IplLRPQxs2Ju1MOvqFbW4A_u4rZs2IH'
                             : 'sb_publishable_VJpi8jJLU4SYPd-batYZJA_Em380n9F'; // chaves públicas (podem ficar no código)
  window.LINER_TESTE = !OFICIAL;

  var me = document.currentScript;
  var APP = (me && me.getAttribute('data-app')) || 'financeiro';
  // A página inicial abre o Financeiro com ?m=fin e o Fiscal com #modfiscal
  if (APP === 'financeiro' && /[?&]m=fin\b/.test(location.search)) {
    try { sessionStorage.removeItem('liner_mod'); } catch (e) {}
  }
  // Coleções com o mesmo nome nos dois apps, mas conteúdos diferentes
  var RENOMEAR = APP === 'compras' ? { pend: 'compras_pend' } : {};
  // Arquivos de base que as telas buscam com fetch()
  var BASES = APP === 'compras'
    ? { 'cadastro.json': 'compras_cadastro' }
    : { 'data.json': 'financeiro_data', 'fiscal.json': 'financeiro_fiscal' };

  // Guardar antes de o supabase-js limpar o endereço (link de convite/nova senha)
  var HASH0 = location.hash;
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true }
  });
  window.LINER_SB = sb;

  // ---------- login ----------
  var resolverLogin;
  var logado = new Promise(function (r) { resolverLogin = r; });

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#lsag-login{position:fixed;inset:0;z-index:2147483647;background:#f3f5f8;display:flex;align-items:center;justify-content:center;font:15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b2430}' +
      '#lsag-login form{background:#fff;padding:28px 30px;border-radius:12px;box-shadow:0 6px 30px rgba(0,0,0,.12);width:320px;max-width:90vw}' +
      '#lsag-login h1{font-size:19px;margin:0 0 4px}#lsag-login p{margin:0 0 18px;color:#5b6675;font-size:13px}' +
      '#lsag-login label{display:block;font-size:13px;margin:12px 0 4px;color:#3a4552}' +
      '#lsag-login input{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #c9d1db;border-radius:7px;font:inherit}' +
      '#lsag-login button{margin-top:18px;width:100%;padding:10px;border:0;border-radius:7px;background:#1f5fae;color:#fff;font:inherit;font-weight:600;cursor:pointer}' +
      '#lsag-login button[disabled]{opacity:.6}#lsag-login .err{color:#b3261e;font-size:13px;margin-top:10px;min-height:1em}' +
      '#lsag-login a{color:#1f5fae;font-size:13px;display:inline-block;margin-top:12px;cursor:pointer}' +
      '#lsag-barra{position:fixed;right:10px;bottom:10px;z-index:2147483646;display:flex;gap:6px}' +
      '#lsag-barra button{font:12px system-ui,sans-serif;background:#fff;border:1px solid #c9d1db;border-radius:6px;padding:4px 8px;cursor:pointer;color:#3a4552;opacity:.75}' +
      '#lsag-barra button:hover{opacity:1}' +
      '#lsag-barra #lsag-tela{background:#1f5fae;border-color:#1f5fae;color:#fff;font-weight:600;opacity:.9}';
    document.head.appendChild(s);
    if (window.LINER_TESTE) {
      var t = document.createElement('div');
      t.id = 'lsag-teste';
      t.textContent = 'SISTEMA DE TESTE · dados de cópia, nada aqui afeta o sistema oficial';
      t.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:2147483647;' +
        'background:#e8590c;color:#fff;font:600 12px system-ui,sans-serif;padding:3px 12px;' +
        'border-radius:0 0 8px 8px;pointer-events:none;opacity:.92';
      (document.body || document.documentElement).appendChild(t);
    }
  }

  function telaLogin(msg) {
    var box = document.createElement('div');
    box.id = 'lsag-login';
    box.innerHTML =
      '<form autocomplete="on"><h1>Liner — Sistema Administrativo</h1>' +
      '<p>' + (APP === 'compras' ? 'Compras' : 'Financeiro') + ' · entre com seu e-mail e senha</p>' +
      '<label>E-mail<input name="email" type="email" required autocomplete="username"></label>' +
      '<label>Senha<input name="senha" type="password" required autocomplete="current-password"></label>' +
      '<button type="submit">Entrar</button><div class="err"></div>' +
      '<a data-esqueci>Esqueci minha senha</a></form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), err = box.querySelector('.err'), bt = box.querySelector('button');
    if (msg) err.textContent = msg;
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      bt.disabled = true; err.textContent = '';
      var r = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value });
      bt.disabled = false;
      if (r.error) { err.textContent = /invalid/i.test(r.error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar: ' + r.error.message; return; }
      box.remove(); entrou();
    });
    box.querySelector('[data-esqueci]').addEventListener('click', async function () {
      var email = f.email.value.trim();
      if (!email) { err.textContent = 'Digite seu e-mail acima e clique de novo.'; return; }
      var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] });
      err.textContent = r.error ? 'Não foi possível enviar: ' + r.error.message : 'Enviamos um link para criar nova senha no seu e-mail.';
    });
  }

  function telaNovaSenha(trocar) {
    var box = document.createElement('div');
    box.id = 'lsag-login';
    box.innerHTML =
      '<form><h1>' + (trocar ? 'Trocar senha' : 'Criar senha') + '</h1><p>Escolha sua nova senha (mínimo 8 caracteres).</p>' +
      '<label>Nova senha<input name="s1" type="password" minlength="8" required autocomplete="new-password"></label>' +
      '<label>Repita a senha<input name="s2" type="password" minlength="8" required autocomplete="new-password"></label>' +
      '<button type="submit">Salvar senha</button><div class="err"></div>' +
      (trocar ? '<a data-cancelar>Cancelar</a>' : '') + '</form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), err = box.querySelector('.err');
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (f.s1.value !== f.s2.value) { err.textContent = 'As senhas não são iguais.'; return; }
      var r = await sb.auth.updateUser({ password: f.s1.value });
      if (r.error) { err.textContent = 'Não foi possível salvar: ' + r.error.message; return; }
      box.remove();
      if (trocar) { alert('Senha trocada.'); return; }
      history.replaceState(null, '', location.pathname + location.search); entrou();
    });
    var c = box.querySelector('[data-cancelar]');
    if (c) c.addEventListener('click', function () { box.remove(); });
  }

  // Depois do login: baixa os dados de base e só então roda as telas
  // (os <script> das telas vêm marcados como type="text/liner-adiado").
  var cacheBase = {};
  async function entrou() {
    var barra = document.createElement('div');
    barra.id = 'lsag-barra';
    // Tela cheia: um clique ocupa o monitor inteiro; outro clique (ou Esc) volta.
    var el = document.documentElement;
    var pedir = el.requestFullscreen || el.webkitRequestFullscreen;
    var sairTela = document.exitFullscreen || document.webkitExitFullscreen;
    if (pedir && sairTela) {
      var tc = document.createElement('button');
      tc.id = 'lsag-tela';
      var cheia = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
      var rotulo = function () {
        tc.textContent = cheia() ? 'Sair da tela cheia' : 'Tela cheia';
        tc.title = cheia() ? 'Voltar ao tamanho normal (ou aperte Esc)' : 'Ocupar o monitor inteiro';
      };
      tc.onclick = function () {
        var r = cheia() ? sairTela.call(document) : pedir.call(el);
        if (r && r.catch) r.catch(function () {});
      };
      document.addEventListener('fullscreenchange', rotulo);
      document.addEventListener('webkitfullscreenchange', rotulo);
      rotulo();
      barra.appendChild(tc);
    }
    var ts = document.createElement('button');
    ts.id = 'lsag-senha'; ts.textContent = 'Trocar senha';
    ts.onclick = function () { telaNovaSenha(true); };
    barra.appendChild(ts);
    var b = document.createElement('button');
    b.id = 'lsag-sair'; b.textContent = 'Sair';
    b.onclick = async function () { await sb.auth.signOut(); location.reload(); };
    barra.appendChild(b);
    document.body.appendChild(barra);
    var aviso = document.createElement('div');
    aviso.id = 'lsag-login'; aviso.innerHTML = '<p>Carregando dados…</p>';
    document.body.appendChild(aviso);
    try {
      var eq = await sb.rpc('e_da_equipe');
      if (eq.error) throw new Error(eq.error.message);
      if (!eq.data) {
        aviso.innerHTML = '<p>Seu e-mail ainda não foi liberado para o sistema. Fale com o administrador.</p>';
        return;
      }
      // Administrador (tabela equipe) entra direto, sem a segunda tela de usuário/senha
      var sess = (await sb.auth.getSession()).data.session;
      var email = sess && sess.user && sess.user.email ? sess.user.email.toLowerCase() : '';
      var eu = await sb.from('equipe').select('admin').eq('email', email).maybeSingle();
      if (eu.data && eu.data.admin) {
        try {
          if (!sessionStorage.getItem('liner_usr')) sessionStorage.setItem('liner_usr', JSON.stringify({ u: 'adm' }));
          if (!sessionStorage.getItem('liner_usr_fis')) sessionStorage.setItem('liner_usr_fis', JSON.stringify({ u: 'adm' }));
          if (!sessionStorage.getItem('liner_cmp_usr')) sessionStorage.setItem('liner_cmp_usr', 'adm');
        } catch (e) {}
      }
      await Promise.all(Object.keys(BASES).map(async function (arq) {
        var r = await sb.from('base').select('dados').eq('nome', BASES[arq]).single();
        if (r.error) throw new Error(r.error.message);
        cacheBase[arq] = JSON.stringify(r.data.dados);
      }));
    } catch (e) {
      aviso.innerHTML = '<p>Não foi possível carregar os dados: ' + String(e.message || e).replace(/</g, '&lt;') + '</p>';
      return;
    }
    aviso.remove();
    resolverLogin();
    document.querySelectorAll('script[type="text/liner-adiado"]').forEach(function (velho) {
      var novo = document.createElement('script');
      novo.textContent = velho.textContent;
      velho.replaceWith(novo);
    });
  }

  async function iniciarLogin() {
    css();
    var convite = /type=(invite|recovery)/.test(HASH0);
    var r = await sb.auth.getSession();
    if (convite) {
      // o supabase-js já trocou o link pelo login; falta criar a senha
      if (!r.data.session) await new Promise(function (ok) { setTimeout(ok, 800); });
      telaNovaSenha();
    } else if (r.data.session) entrou();
    else telaLogin();
  }
  if (document.body) iniciarLogin(); else document.addEventListener('DOMContentLoaded', iniciarLogin);

  // ---------- dados de base (data.json etc.) ----------
  function nomeBase(url) {
    var n = typeof url === 'string' ? url : (url && url.url) || '';
    n = n.replace(/^\.\//, '').split('?')[0];
    return BASES[n] ? n : null;
  }
  var fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (url, opt) {
    var n = nomeBase(url);
    if (n) {
      await logado;
      return new Response(cacheBase[n], { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return fetchOriginal(url, opt);
  };
  // O Compras lê cadastro.json com XMLHttpRequest síncrono
  var xopen = XMLHttpRequest.prototype.open, xsend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) {
    this._lsag = nomeBase(url);
    if (!this._lsag) return xopen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    if (!this._lsag) return xsend.apply(this, arguments);
    var txt = cacheBase[this._lsag];
    Object.defineProperty(this, 'status', { value: txt != null ? 200 : 404 });
    Object.defineProperty(this, 'readyState', { value: 4 });
    Object.defineProperty(this, 'responseText', { value: txt || '' });
    Object.defineProperty(this, 'response', { value: txt || '' });
    var self = this;
    setTimeout(function () {
      if (self.onreadystatechange) self.onreadystatechange();
      if (self.onload) self.onload();
    }, 0);
  };

  // ---------- banco: mesma interface do banco do Claude ----------
  function nomeCol(c) { return RENOMEAR[c] || c; }
  function copia(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function docSnap(id, dados) {
    return { id: id, exists: dados !== undefined, data: function () { return copia(dados); } };
  }

  async function lerColecao(col) {
    var tudo = [], de = 0, passo = 1000;
    for (;;) {
      var r = await sb.from('registros').select('id,dados').eq('colecao', col).order('id').range(de, de + passo - 1);
      if (r.error) throw new Error(r.error.message);
      tudo = tudo.concat(r.data);
      if (r.data.length < passo) return tudo;
      de += passo;
    }
  }

  // Um canal ao vivo por coleção, compartilhado por todos os ouvintes
  var canais = {};
  function ouvir(col, aoMudar) {
    if (!canais[col]) {
      var lista = [];
      var ch = sb.channel('reg-' + col + '-' + Math.random().toString(36).slice(2, 8))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'registros', filter: 'colecao=eq.' + col }, function (p) {
          lista.forEach(function (fn) { fn(p); });
        })
        .subscribe();
      canais[col] = { ch: ch, lista: lista };
    }
    canais[col].lista.push(aoMudar);
    return function () {
      var l = canais[col] && canais[col].lista, i = l ? l.indexOf(aoMudar) : -1;
      if (i >= 0) l.splice(i, 1);
    };
  }

  function colecao(nome) {
    var col = nomeCol(nome);
    return {
      doc: function (id) { return documento(col, String(id)); },
      get: async function () {
        var linhas = await lerColecao(col);
        return { docs: linhas.map(function (l) { return docSnap(l.id, l.dados); }), size: linhas.length, empty: !linhas.length };
      },
      onSnapshot: function (cb, aoErro) {
        var mapa = {}, pronto = false, parar, timer = null;
        function emitir() {
          var docs = Object.keys(mapa).map(function (id) { return docSnap(id, mapa[id]); });
          try { cb({ docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }); } catch (e) { console.error(e); }
        }
        function depois() { if (!pronto) return; clearTimeout(timer); timer = setTimeout(emitir, 150); }
        parar = ouvir(col, function (p) {
          if (p.eventType === 'DELETE') delete mapa[p.old.id];
          else mapa[p.new.id] = p.new.dados;
          depois();
        });
        lerColecao(col).then(function (linhas) {
          linhas.forEach(function (l) { mapa[l.id] = l.dados; });
          pronto = true; emitir();
        }, function (e) { if (aoErro) aoErro(e); });
        return function () { parar(); };
      }
    };
  }

  function documento(col, id) {
    return {
      id: id,
      set: async function (obj) {
        var r = await sb.from('registros').upsert({ colecao: col, id: id, dados: copia(obj) });
        if (r.error) throw new Error(r.error.message);
      },
      update: async function (obj) {
        var atual = await this.get();
        await this.set(Object.assign({}, atual.exists ? atual.data() : {}, obj));
      },
      delete: async function () {
        var r = await sb.from('registros').delete().eq('colecao', col).eq('id', id);
        if (r.error) throw new Error(r.error.message);
      },
      get: async function () {
        var r = await sb.from('registros').select('dados').eq('colecao', col).eq('id', id).maybeSingle();
        if (r.error) throw new Error(r.error.message);
        return docSnap(id, r.data ? r.data.dados : undefined);
      },
      onSnapshot: function (cb, aoErro) {
        var pronto = false;
        var parar = ouvir(col, function (p) {
          var alvo = p.eventType === 'DELETE' ? p.old.id : p.new.id;
          if (!pronto || alvo !== id) return;
          try { cb(Object.assign(docSnap(id, p.eventType === 'DELETE' ? undefined : p.new.dados), { metadata: { fromCache: false } })); } catch (e) { console.error(e); }
        });
        this.get().then(function (s) {
          pronto = true;
          try { cb(Object.assign(s, { metadata: { fromCache: false } })); } catch (e) { console.error(e); }
        }, function (e) { if (aoErro) aoErro(e); });
        return function () { parar(); };
      }
    };
  }

  var db = { collection: colecao };

  var downloads = {
    save: async function (o) {
      var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = o.filename || 'arquivo';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }
  };

  window.claude = {
    use: async function (nome) {
      if (nome === 'db') { await logado; return db; }
      if (nome === 'downloads') return downloads;
      return null;
    }
  };
})();
