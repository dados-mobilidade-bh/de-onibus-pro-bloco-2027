param([string]$Nome = "de-onibus-pro-bloco")
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
function Executar([string]$Programa, [string[]]$Parametros) {
    & $Programa @Parametros
    if ($LASTEXITCODE -ne 0) { throw "Falha ao executar $Programa" }
}
if ($Nome -notmatch '^[a-z0-9][a-z0-9-]*$') { throw "Nome de repositorio invalido" }
if (Test-Path .git) { throw "Use uma pasta recem-extraida do ZIP para a primeira publicacao." }
Executar gh @('auth','status')
$usuario = gh api user --jq .login
if (!$usuario) { throw "Conta GitHub indisponivel" }
$repo = "$usuario/$Nome"
Write-Host "Criando repositorio PUBLICO $repo"
Executar git @('init','-b','main')
Executar git @('add','--','.github','scripts','public','publicar.ps1','README.md','.gitignore')
Executar git @('commit','-m','De Onibus pro Bloco - versao 16 para Pages')
Executar gh @('repo','create',$repo,'--public','--source=.','--remote=origin')
Executar git @('push','-u','origin','main')
Executar gh @('api','--method','POST',"repos/$repo/pages",'-f','build_type=workflow')
Executar gh @('workflow','run','pages.yml','--repo',$repo,'--ref','main')
Write-Host "Acompanhe https://github.com/$repo/actions"
Write-Host "Site apos o deploy https://$usuario.github.io/$Nome/"
