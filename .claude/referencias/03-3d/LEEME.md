# Guías de Three.js (consulta)

Origen: [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) (MIT, © 2026 CloudAI-X), commit `0e18186`, copiadas el 2026-12-17. Escritas para three.js r186 y React Three Fiber 9. Licencia en `.claude/skills/LICENCIAS-TERCEROS.md`.

**No se cargan solas:** las lee la skill `landing-escena-3d` cuando hace falta, una por tema (fundamentos, materiales, luces, shaders, posprocesado, carga de modelos, rendimiento…). `threejs-react-three-fiber.md` es para proyectos de app con React; en las webs del kit, Three.js va en vanilla.

Lo que manda sobre estas guías:
- Three.js **autoalojado** con la versión fijada del kit (`assets/vendor/three/<versión>/`), sin import maps a CDN en producción.
- Componentes del kit (`assets/kit/escena-3d`, `imagen-viva`) y reglas de `landing-escena-3d`: respaldo sin WebGL, pausa fuera de pantalla, un solo `renderer` por página y presupuesto de rendimiento en móvil.
- Los comandos `npx @gltf-transform/cli …` y `npx gltfjsx` descargan paquetes: solo con el OK del usuario y con la versión fijada (`npx @gltf-transform/cli@<versión>`).
