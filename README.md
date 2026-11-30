# NovaCommerce
Proyecto académico de Gestión de la Configuración de Software. Node.js 22.13+ (preferiblemente última actualización de 22), SQLite integrado, HTML/CSS/JS. Sin dependencias externas.

## Windows PowerShell
```powershell
npm ci
$env:ADMIN_PASSWORD='CambiaEstaClave123!'
$env:APP_VARIANT='basic'
npm start
```
Abrir http://localhost:3000. Administrador: admin@nova.local con la contraseña definida al crear la base. Crear clientes desde Registro. Para Premium detener con Ctrl+C, ejecutar `$env:APP_VARIANT='premium'` y `npm start`. Cupón NOVA10 (10%). Los precios administrativos se ingresan en centavos (3999 = $39.99). Las sesiones se guardan en memoria y se pierden al reiniciar; la base local se conserva. Cambiar ADMIN_PASSWORD no modifica una cuenta existente. No utilizar datos reales ni pagos reales.

## Validación
`npm run build` comprueba sintaxis; `npm test` ejecuta pruebas de API y configuración. El log local está en docs/test-local.txt. No se ha verificado visualmente en navegador. Para evidenciar fallo real, en una rama feature/demo-fallo cambiar temporalmente la expectativa de total básico de 2000 a 2001 en test/app.test.js, subir, observar Actions, revertir el cambio y subir de nuevo. No fusionar la versión fallida.

## GitHub
Crear repositorio vacío, ejecutar `git init -b main`, `git add .`, `git commit -m "feat: base NovaCommerce"`, `git remote add origin URL_REAL`, `git push -u origin main`. Crear develop con `git switch -c develop` y `git push -u origin develop`. Cada integrante crea su rama feature/nombre desde develop, realiza cambios reales, commit, push y Pull Request hacia develop. Después integrar develop hacia main mediante PR. Crear releases v1.0.0 y v1.1.0 en GitHub sobre dos commits estables distintos, con notas de cambios reales. No atribuir commits a otros integrantes. Configurar protección de ramas y CI requerido si el plan lo permite.

## Render
Crear Web Service conectado al repositorio, rama main, runtime Node, build `npm ci && npm run build`, start `npm start`, Node 22, health check `/api/health`. Configurar ADMIN_PASSWORD fuerte y APP_VARIANT. Desactivar auto-deploy de Render para que el workflow sea la única vía habitual de despliegue; copiar Deploy Hook en Settings de Render y guardarlo como secret RENDER_DEPLOY_HOOK en GitHub. El primer despliegue de creación del servicio puede ser manual; las siguientes publicaciones se solicitan desde Actions después de CI. El hook confirma solicitud, no salud final: comprobar eventos Render y URL. SQLite en disco efímero puede perder datos al desplegar; para persistencia usar disco persistente y DB_PATH apuntando al disco (crear directorio si es necesario). Un único proceso/instancia. Para demostrar ambas variantes localmente basta reiniciar con APP_VARIANT; para alojar dos servicios configurar dos hooks y ajustar el workflow. No hay despliegue real efectuado todavía.

## Evidencias pendientes
Capturas de ramas, PR, commits individuales, dos releases, ejecución CI fallida y exitosa, artefacto descargado, despliegue Render, dos variantes y video de todos los integrantes. Ver docs/guia.md. No incluye informe PDF terminado ni video.
