# Guía del componente
## Fase 1
NovaCommerce: catálogo público, clientes registrados, carrito y pedidos con stock transaccional, administración. Variante básica y premium comparten servidor, interfaz y esquema SQLite. Premium añade cupón NOVA10, reportes, alertas y CSV. APP_VARIANT se valida al iniciar y las restricciones también se aplican en servidor.
## Fases 2–4
Seguir README. GitHub Actions instala, comprueba sintaxis, prueba ambas variantes y empaqueta el commit mediante git archive. Solo un push a main con CI exitoso puede solicitar despliegue Render. Guardar capturas con fecha y enlace real. El empaquetado no requiere compilación de frontend.
## Fase 5
Modelo de características: consultar archivos .mmd (Mermaid). Validación: prueba de configuración inválida, banderas de ambas variantes y acceso a reportes. Capturar catálogo y panel administrador en ambas configuraciones.
## Distribución sugerida (4–5 personas)
1. Repositorio y control de versiones; 2. Backend y pruebas; 3. CI/CD y despliegue; 4. Frontend y variabilidad; 5. Documentación y validación (combinar con 4 si son cuatro). Ajustar a aportes reales.
## Informe PDF pendiente
Portada institucional, introducción, objetivo, descripción, herramientas y justificación, responsabilidades reales, cinco fases con evidencias, diagramas, variantes, conclusiones y referencias APA 7. Añadir URL de repositorio y video con acceso docente. Referencias a consultar: https://docs.github.com/en/actions ; https://nodejs.org/api/sqlite.html ; https://render.com/docs/deploys ; https://mermaid.js.org/ .
## Video 14 min
1 min presentación, 2 min ramas/PR/releases, 3 min CI y artefactos, 2 min fallo y corrección, 2 min despliegue, 3 min variantes y reutilización, 1 min conclusiones. Todos comparten pantalla y explican sus contribuciones reales.
