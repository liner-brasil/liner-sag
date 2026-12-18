# Importa o backup de 18/12/2026 para o Supabase via função temporária tmp_importar.
# Usado uma vez em 18/12/2026 (912 registros + 3 bases). A função foi apagada depois.
import json, glob, os, urllib.request, sys
B='/mnt/project-files/migracao-supabase/backup-telas-2026-12-18/'
URL='https://kqbtvyvjusrzckovdtrs.supabase.co/rest/v1/rpc/tmp_importar'
KEY='sb_publishable_IplLRPQxs2Ju1MOvqFbW4A_u4rZs2IH'
TOK=os.environ['TOKEN_IMPORTACAO']  # token da função temporária tmp_importar
def rpc(tabela, linhas):
    body=json.dumps({'tok':TOK,'tabela':tabela,'linhas':linhas}).encode()
    req=urllib.request.Request(URL,body,{'apikey':KEY,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(req,timeout=120))
tot={}
files=[(f,os.path.basename(f)[:-6]) for f in sorted(glob.glob(B+'financeiro/dados-digitados/*.jsonl'))]+[(B+'compras/dados-digitados/estado.jsonl','compras')]
for f,col in files:
    rows=[]
    for l in open(f):
        if not l.strip(): continue
        r=json.loads(l)
        rows.append({'colecao':col,'id':r['id'],'dados':r['data'],'atualizado':r.get('updatedAt')})
    for i in range(0,len(rows),200):
        tot[col]=tot.get(col,0)+rpc('registros',rows[i:i+200])
print(tot)
for nome,f in [('financeiro_data','financeiro/data.json'),('financeiro_fiscal','financeiro/fiscal.json'),('compras_cadastro','compras/cadastro.json')]:
    d=json.load(open(B+f)); ks=list(d); chunk={}; size=0
    for k in ks:
        s=len(json.dumps(d[k]))
        if chunk and size+s>400000:
            rpc('base',[{'nome':nome,'dados':chunk}]); chunk={}; size=0
        chunk[k]=d[k]; size+=s
    if chunk: rpc('base',[{'nome':nome,'dados':chunk}])
    print(nome,'ok',len(ks),'chaves')
