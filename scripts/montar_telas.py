# Gera app/<tela>/index.html a partir de telas-originais/, ligando ao Supabase.
# As telas originais não são alteradas; só ganham 2 linhas no <head>.
import shutil, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
for app in ['financeiro', 'compras']:
    s = (raiz/'telas-originais'/app/'index.html').read_text(encoding='utf-8')
    inj = ('<head>\n<script src="../vendor/supabase.js"></script>\n'
           f'<script src="../supa-db.js" data-app="{app}"></script>')
    assert s.count('<head>') == 1
    out = raiz/'app'/app; out.mkdir(parents=True, exist_ok=True)
    s = s.replace('<head>', inj, 1)
    # "← ADM · seleção" volta para a página inicial do site, na mesma aba
    adm = 'href="https://claude.ai/artifact/4Vm7pzD62UPxVcPCkgBqsZ" target="_blank" rel="noopener"'
    assert adm in s
    s = s.replace(adm, 'href="../"')
    # Os scripts das telas só rodam depois do login (ver supa-db.js)
    n = s.count('<script>'); s = s.replace('<script>', '<script type="text/liner-adiado">')
    assert n >= 1
    (out/'index.html').write_text(s, encoding='utf-8')
    for extra in (raiz/'telas-originais'/app).iterdir():
        if extra.name != 'index.html': shutil.copy(extra, out/extra.name)
    print('ok', app)
