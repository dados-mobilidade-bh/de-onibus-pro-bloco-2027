"""Gera os dados da edição 2026 em diretório temporário antes da cópia."""
from pathlib import Path
import subprocess,sys,shutil,tempfile,json,os
scripts=Path(__file__).resolve().parent
entrada=Path(sys.argv[1]).resolve()
def unico(tipo):
    item,=entrada.glob('*.'+tipo)
    return item
gtfs=unico('zip')
unico('xlsx')
with tempfile.TemporaryDirectory() as pasta:
    base=Path(pasta)
    for nome in ['dist','public']:
        (base/nome).mkdir()
    for script in ['processar','horarios','pontos','planejar','referencia_alertas']:
        arg=gtfs if script in ['planejar','referencia_alertas'] else entrada
        subprocess.run([sys.executable,'-X','utf8',scripts/(script+'.py'),arg],cwd=base,check=True,env={**os.environ,'LC_ALL':'C'})
    arquivos=list(base.glob('*/*.json'))
    if not list(base.glob('public/viagens*.json')):
        raise ValueError('Sem viagens para o período')
    for arquivo in arquivos:
        json.loads(arquivo.read_bytes())
    for arquivo in arquivos:
        shutil.copy(arquivo,scripts.parent/'public'/arquivo.name)
