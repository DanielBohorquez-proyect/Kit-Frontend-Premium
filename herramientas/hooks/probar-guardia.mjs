#!/usr/bin/env node
// Pruebas del hook guardia-frontend.mjs: funciones + ejecución real como hook (stdin JSON → exit 2 si bloquea).
// Uso: node herramientas/hooks/probar-guardia.mjs
import { motivoRuta, motivoComando, BASE_CLIENTES } from './guardia-frontend.mjs';
import { esPregunta } from './comun-guardia.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const P = BASE_CLIENTES + '\\landing-PRUEBA';
let fallos = 0;
const nivel = (m) => (!m ? false : esPregunta(m) ? 'pregunta' : true); const VERBO = { true: 'bloquea', false: 'permite', pregunta: 'pregunta' };
const caso = (espera, desc, motivo) => { const ok = nivel(motivo) === espera; if (!ok) fallos++; console.log(`${ok ? '✓' : '✗'} ${VERBO[espera]}: ${desc}${ok ? '' : `  → ${motivo || 'permitido'}`}`); };

// Rutas
caso(false, 'Edit en /frontend', motivoRuta(P + '\\frontend\\landing.html'));
caso(false, 'Edit en assets de /frontend', motivoRuta(P + '\\frontend\\assets\\web\\app.css'));
caso(false, 'HANDOFF.md en la raíz', motivoRuta(P + '\\HANDOFF.md'));
caso(true, 'Edit en /backend', motivoRuta(P + '\\backend\\escudo.js'));
caso(true, 'API_CONTRACT.md (es del backend)', motivoRuta(P + '\\API_CONTRACT.md'));
caso(true, '.github/workflows', motivoRuta(P + '\\.github\\workflows\\deploy.yml'));
caso(true, '.github dentro de /frontend', motivoRuta(P + '\\frontend\\.github\\x.yml'));
caso(true, 'PHP dentro de /frontend', motivoRuta(P + '\\frontend\\plugin.php'));
caso(true, 'README de la raíz del repo', motivoRuta(P + '\\README.md'));
// Proyecto movido a C:\Dev (fuera de OneDrive): mismas reglas
const PD = 'C:\\Dev\\Clientes APPS\\landing-PRUEBA';
caso(false, 'C:\\Dev: Edit en /frontend', motivoRuta(PD + '\\frontend\\LEEME.md'));
caso(false, 'C:\\Dev: HANDOFF.md en la raíz', motivoRuta(PD + '\\HANDOFF.md'));
caso(true, 'C:\\Dev: API_CONTRACT.md', motivoRuta(PD + '\\API_CONTRACT.md'));
caso(true, 'C:\\Dev: .gitignore de la raíz', motivoRuta(PD + '\\.gitignore'));
caso(true, 'C:\\Dev: comando que escribe en .github', motivoComando('Remove-Item "C:\\Dev\\Clientes APPS\\landing-PRUEBA\\.github\\x.yml"', KIT));
caso(true, 'kit: _wp de un cliente',motivoRuta(KIT + '\\clientes\\landing-DEMO\\_wp\\includes\\escudo.php'));
caso(true, 'kit: _fuentes/n8n de un cliente',motivoRuta(KIT + '\\clientes\\landing-DEMO\\_fuentes\\n8n\\01-PROMPT.md'));
caso(true, 'kit: wp-export', motivoRuta(KIT + '\\clientes\\landing-DEMO\\wp-export\\LEEME.md'));
caso(true, 'kit: _traspaso-backend', motivoRuta(KIT + '\\_traspaso-backend\\LEEME.md'));
caso(false, 'kit: sitio.css', motivoRuta(KIT + '\\clientes\\landing-DEMO\\assets\\web\\sitio.css'));
caso(false, 'kit: HANDOFF.md de un cliente',motivoRuta(KIT + '\\clientes\\landing-DEMO\\HANDOFF.md'));
caso(false, 'kit: CLAUDE.md', motivoRuta(KIT + '\\CLAUDE.md'));
caso(false, 'ruta relativa en el kit', motivoRuta('clientes/landing-DEMO/_parciales/header.html', KIT));

for (const f of ['herramientas\\hooks\\guardia-frontend.mjs', '.claude\\settings.json', '.mcp.json']) caso('pregunta', `barrera propia: ${f}`, motivoRuta(KIT + '\\' + f));
// Borrar o sobrescribir una barrera con la orden anidada, con varias rutas o con «-Path:»; lo mismo con un temporal, libre
const BARRERA = 'herramientas/hooks/guardia-frontend.mjs';
for (const orden of [
  (r) => `bash -c "rm ${r}"`, (r) => `sh -c 'rm ${r}'`, (r) => `powershell -Command "Remove-Item ${r}"`, (r) => `cmd /c del ${r}`, (r) => `cmd /c "del ${r}"`,
  (r) => `Remove-Item -Path nota.md, ${r}`, (r) => `Remove-Item -Path nota.md,${r}`, (r) => `Remove-Item -Path:${r}`,
  (r) => `Set-Content -Path a.md, ${r} -Value x`, (r) => `Set-Content -Path a.md,${r} -Value x`,
]) {
  caso('pregunta', orden('<barrera>'), motivoComando(orden(BARRERA), KIT));
  caso(false, orden('<temporal>'), motivoComando(orden('C:/Temp/borrador.md'), KIT));
}
caso(false, 'texto que solo nombra la orden', motivoComando(`echo "usa bash -c rm ${BARRERA}"`, KIT));
caso(false, 'commit cuyo mensaje nombra la orden', motivoComando(`git commit -m "fix: bash -c 'rm ${BARRERA}' pregunta"`, KIT));
caso(false, 'leer una barrera con bash -c', motivoComando(`bash -c "cat ${BARRERA}"`, KIT));

caso('pregunta', 'otro agente', motivoRuta('C:\\Dev\\Agentes\\Agente X\\CLAUDE.md'));
caso('pregunta', 'otro agente por shell', motivoComando('echo x > "C:\\Dev\\Agentes\\Agente X\\a.md"', KIT));

// GitHub
caso(false, 'gh pr create --draft', motivoComando('gh pr create --draft --title x', KIT));
caso(true, 'gh pr create sin --draft', motivoComando('gh pr create --title x', KIT));
caso(true, 'gh pr merge', motivoComando('gh pr merge 3', KIT));
caso(true, 'gh auth token', motivoComando('gh auth token', KIT));
caso('pregunta', 'gh repo create', motivoComando('gh repo create x --public', KIT));

// Git
caso(true, 'git push origin main', motivoComando('git push origin main'));
caso(true, 'git push origin HEAD:main', motivoComando('git push origin HEAD:main'));
caso(true, 'git push (sin rama)', motivoComando('git push'));
caso(true, 'git push origin (sin rama)', motivoComando('git push origin'));
caso(true, 'commit --no-verify', motivoComando('git commit --no-verify -m "x"'));
caso(true, 'push --no-verify', motivoComando('git push --no-verify origin fix/frontend-x'));
caso(true, 'desviar los hooks', motivoComando('git -c core.hooksPath=nada status'));
caso(false, 'consultar los hooks', motivoComando('git config --get core.hooksPath'));
caso(true, 'git push --force a mi rama', motivoComando('git push --force origin feat/frontend-hero'));
caso(true, 'git push -f', motivoComando('git push -f origin fix/frontend-x'));
caso(true, 'git push +rama', motivoComando('git push origin +feat/frontend-x'));
caso(true, 'git push a rama ajena', motivoComando('git push origin feat/backend-api'));
caso(true, 'git push --all', motivoComando('git push --all origin'));
caso(true, 'git -C ruta push origin main', motivoComando(`git -C "${P}" push origin main`));
caso(false, 'git push -u origin feat/frontend-hero', motivoComando('git push -u origin feat/frontend-hero'));
caso(false, 'git push a mi rama con 2>&1 | Select-Object', motivoComando('git push -u origin fix/frontend-menu 2>&1 | Select-Object -Last 3'));
caso(true, 'git push origin main 2>&1', motivoComando('git push origin main 2>&1'));
caso(false, 'git push origin fix/frontend-menu',motivoComando('git push origin fix/frontend-menu'));
caso(false, 'git add + commit + push a mi rama (en rama propia)', motivoComando('git add frontend && git push -u origin chore/frontend-limpieza', KIT));

// Escrituras por shell
caso(true, 'Remove-Item en backend', motivoComando(`Remove-Item "${P}\\backend\\x.js"`, KIT));
caso(true, 'Set-Content en .github (cwd en el proyecto)', motivoComando('Set-Content .github/workflows/x.yml "a"', P));
caso(true, 'cp a un .php', motivoComando('cp a.txt plugin.php', KIT));
caso(true, 'Out-File en _wp del kit', motivoComando('"x" | Out-File clientes/landing-DEMO/_wp/a.txt', KIT));
caso(true, 'redirección > a _wp del kit', motivoComando('"x" > clientes/landing-DEMO/_wp/a.txt', KIT));
caso(true, 'redirección >> a .github', motivoComando(`echo x >> "${P}\\.github\\a.yml"`, KIT));
caso(false, 'commit cuyo mensaje cita _traspaso-backend y un email <…>', motivoComando('git commit -m "docs: _traspaso-backend es del backend\n\nCo-Authored-By: Demo <demo@ejemplo.com>"', KIT));
caso(false, 'commit con here-string de PowerShell que cita _wp', motivoComando("git commit -m @'\nfix: el _wp del cliente > no se toca\n'@", KIT));
caso(true, 'commit -m y después escribe en _traspaso-backend', motivoComando('git commit -m "x"; "y" > _traspaso-backend/a.txt', KIT));
caso(false, 'leer backend con 2>$null', motivoComando(`Get-Content "${P}\\backend\\x.js" 2>$null`, KIT));
caso(false, 'leer backend (cat)',motivoComando(`cat "${P}\\backend\\x.js"`, KIT));
caso(false, 'qa.mjs', motivoComando('node herramientas/qa.mjs clientes/landing-DEMO/landing-v2.html', KIT));
caso(false, 'exportar-proyecto.mjs', motivoComando('node herramientas/exportar-proyecto.mjs clientes/landing-PRUEBA', KIT));

caso(false, 'nombre de rama con «del»', motivoComando('git log antes-del-backend -- .github', P));

// Ejecución real como hook
const hook = (entrada) => spawnSync(process.execPath, [resolve(KIT, 'herramientas/hooks/guardia-frontend.mjs')], { input: JSON.stringify(entrada), encoding: 'utf8' }).status;
caso(true, '[hook] Write en backend → exit 2', hook({ tool_name: 'Write', tool_input: { file_path: P + '\\backend\\a.js' }, cwd: KIT }) === 2 ? 'x' : null);
caso(true, '[hook] PowerShell git push origin main → exit 2', hook({ tool_name: 'PowerShell', tool_input: { command: 'git push origin main' }, cwd: KIT }) === 2 ? 'x' : null);
caso(false, '[hook] Edit en frontend → exit 0', hook({ tool_name: 'Edit', tool_input: { file_path: P + '\\frontend\\a.html' }, cwd: KIT }) === 0 ? null : 'x');
caso(false, '[hook] Read no se evalúa → exit 0', hook({ tool_name: 'Read', tool_input: { file_path: P + '\\backend\\a.js' }, cwd: KIT }) === 0 ? null : 'x');
caso(true, '[hook] entrada ilegible → exit 2 (falla cerrado)', spawnSync(process.execPath, [resolve(KIT, 'herramientas/hooks/guardia-frontend.mjs')], { input: 'basura', encoding: 'utf8' }).status === 2 ? 'x' : null);

console.log(fallos ? `\n✗ ${fallos} fallo(s)` : '\n✓ Todas las pruebas pasan');
process.exit(fallos ? 1 : 0);
