window.QAFORGE_SCENARIOS = {
  "title": "QA System Arena · ISW-622",
  "resources": [
    { "id": "calidad", "label": "Calidad", "initial": 55 },
    { "id": "velocidad", "label": "Velocidad", "initial": 55 },
    { "id": "recursos", "label": "Recursos", "initial": 55 },
    { "id": "reputacion", "label": "Reputación", "initial": 55 }
  ],
  "bots": [
    { "id": "bot-valeria", "name": "Valeria Solís", "role": "Arquitecta QA", "strategy": "balanced" },
    { "id": "bot-marco", "name": "Marco Vega", "role": "Startup Speedrunner", "strategy": "speed" },
    { "id": "bot-tomas", "name": "Tomás Herrera", "role": "Ahorro Extremo", "strategy": "cheap" },
    { "id": "bot-elena", "name": "Elena Vargas", "role": "Purista Cero Bugs", "strategy": "overengineer" },
    { "id": "bot-nadia", "name": "Nadia Cordero", "role": "Enterprise SaaS", "strategy": "reputation" }
  ],
  "rounds": [
    {
      "id": "r1",
      "tag": "LLM & Prompts",
      "title": "SystemPrompt recortado: 75 mocks en verde",
      "prompt": "Recortaste 35% el SystemPrompt del ChatBot+MCP para bajar gasto de InferHub. Los 75 tests con mocks pasan en verde, pero aún no probaste tool-calling ni confirmación humana contra el LLM real.",
      "code": "[LiveEvalFact] // opt-in: RUN_LIVE_EVALS=1\nvar res = await _fx.ChatAsync(\"Reserva Lab 1 mañana 9-11\");\nAssert.NotNull(res.AccionPendiente);\nAssert.Contains(\"consultar_disponibilidad\", res.HerramientasUsadas);",
      "timeLimit": 25,
      "options": [
        {
          "label": "Desplegar solo con los 75 mocks",
          "tools": ["xUnit", "Moq", "ChatBot.Tests"],
          "text": "Confías en la batería mockeada de ChatBot y MCP para liberar hoy con cero gasto extra de tokens en InferHub.",
          "archetype": "Ahorro",
          "effects": { "calidad": -14, "velocidad": 14, "recursos": 16, "reputacion": -14 },
          "feedback": "Ahorra tokens y acelera el release, pero los mocks no detectan alucinaciones ni pérdida de confirmación MCP con el modelo real."
        },
        {
          "label": "LiveEval opt-in con oráculos deterministas",
          "tools": ["LiveEval", "Oráculo determinista", "xUnit"],
          "text": "Ejecutas la batería opt-in (3 a 5 corridas) verificando en código el estado real del API y la barrera de confirmación.",
          "archetype": "Balanceada",
          "effects": { "calidad": 16, "velocidad": -4, "recursos": -5, "reputacion": 14 },
          "feedback": "Evalúa al LLM real sobre hechos objetivos (BD/API) con gasto controlado y sin frenar cada commit diario en main."
        },
        {
          "label": "DeepEval + Ragas + Promptfoo por commit",
          "tools": ["DeepEval", "Ragas", "Promptfoo"],
          "text": "Ejecutas auditoría semántica, fidelidad RAG y red-teaming completo contra el LLM real en cada commit de la rama.",
          "archetype": "Blindaje",
          "effects": { "calidad": 18, "velocidad": -16, "recursos": -18, "reputacion": 10 },
          "feedback": "Cobertura exhaustiva de fidelidad y jailbreaks, pero multiplica el consumo de tokens y vuelve lento el flujo de desarrollo."
        },
        {
          "label": "LLM-as-a-Judge rápido en 10 muestras",
          "tools": ["LLM-as-a-Judge", "Promptfoo"],
          "text": "Pides a un segundo modelo económico que califique claridad y tono en 10 respuestas de muestra antes de salir.",
          "archetype": "Velocidad",
          "effects": { "calidad": 4, "velocidad": 8, "recursos": -3, "reputacion": -6 },
          "feedback": "Es ágil para revisar tono conversacional, pero sin aserciones deterministas puede dar falsos verdes sobre reglas críticas."
        }
      ]
    },
    {
      "id": "r2",
      "tag": "UI E2E",
      "title": "Rediseño visual continuo en Blazor (3 sprints)",
      "prompt": "Frontend cambiará clases CSS, estructura y textos de botones cada semana en el catálogo de laboratorios sin tocar la lógica del backend. ¿Cómo sostienes las pruebas E2E?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Contratar SaaS visual (Applitools + Mabl)",
          "tools": ["Applitools", "Mabl", "Visual AI"],
          "text": "Migras la regresión UI a plataformas comerciales gestionadas con comparación visual inteligente desde el día uno.",
          "archetype": "Blindaje",
          "effects": { "calidad": 16, "velocidad": 12, "recursos": -20, "reputacion": 10 },
          "feedback": "Excelente detección visual y puesta en marcha rápida, pero eleva licencias mensuales y genera dependencia de proveedor."
        },
        {
          "label": "Playwright / Selenium reparando selectores",
          "tools": ["Playwright .NET", "Selenium"],
          "text": "Mantienes únicamente scripts deterministas con selectores CSS/XPath y los actualizas manualmente en cada sprint.",
          "archetype": "Ahorro",
          "effects": { "calidad": 6, "velocidad": -15, "recursos": 8, "reputacion": -2 },
          "feedback": "Cero costo en tokens o licencias y alta reproducibilidad, pero el equipo quema días reparando selectores tras cada cambio UI."
        },
        {
          "label": "Stagehand híbrido + aserciones Playwright",
          "tools": ["Stagehand", "Action Caching", "Playwright"],
          "text": "Usas act()/observe() con caché para absorber cambios de botones y validas URL, rol y contador con aserciones fijas.",
          "archetype": "Balanceada",
          "effects": { "calidad": 14, "velocidad": 10, "recursos": -4, "reputacion": 10 },
          "feedback": "Open source (MIT) y modo local: reduce mantenimiento visual usando caché mientras el veredicto sigue 100% determinista."
        },
        {
          "label": "Agente autónomo (browser-use / Skyvern)",
          "tools": ["browser-use", "Skyvern"],
          "text": "Delegas toda la regresión a un agente ReAct autónomo al que solo le das el objetivo general de probar la app.",
          "archetype": "Experimental",
          "effects": { "calidad": -4, "velocidad": -12, "recursos": -12, "reputacion": -6 },
          "feedback": "Útil para exploración abierta sin guion, pero lento, costoso y poco repetible para validar flujos críticos de negocio."
        }
      ]
    },
    {
      "id": "r3",
      "tag": "Unitarias con IA",
      "title": "40 pruebas generadas con IA en 10 minutos",
      "prompt": "A dos días del cierre, un desarrollador generó 40 pruebas unitarias para reglas de horarios y roles en el IDE. Todas compilan y salen en verde. ¿Qué decides?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Qodo + revisión Human-in-the-Loop",
          "tools": ["Qodo", "xUnit", "Human-in-the-Loop"],
          "text": "Conservas la estructura generada por Qodo, pero un ingeniero revisa las aserciones críticas frente a las historias de usuario.",
          "archetype": "Balanceada",
          "effects": { "calidad": 14, "velocidad": 8, "recursos": -3, "reputacion": 10 },
          "feedback": "Aprovechas la velocidad de la IA en fixtures repetitivos y bloqueas el Test Oracle Problem con criterio humano."
        },
        {
          "label": "Hacer merge directo por 95% de cobertura",
          "tools": ["Qodo", "Coverlet"],
          "text": "Aceptas los 40 tests tal cual para cerrar el sprint hoy y lucir un 95% de cobertura en verde en el reporte.",
          "archetype": "Velocidad",
          "effects": { "calidad": -16, "velocidad": 16, "recursos": 10, "reputacion": -14 },
          "feedback": "Entrega relámpago hoy, pero si había un bug previo la IA suele 'aprobarlo' generando cobertura inflada (hollow tests)."
        },
        {
          "label": "Stryker Mutation Testing + reescribir sin IA",
          "tools": ["Stryker.NET", "xUnit"],
          "text": "Descartas lo generado, escribes cada test a mano y corres pruebas de mutación en todo el proyecto antes de aprobar.",
          "archetype": "Blindaje",
          "effects": { "calidad": 20, "velocidad": -18, "recursos": -14, "reputacion": 12 },
          "feedback": "Garantiza oráculos casi indestructibles, pero consume demasiado tiempo humano y retrasa el cierre del sprint."
        },
        {
          "label": "Explorar con Playwright MCP sin unitarias",
          "tools": ["Playwright MCP", "AXTree"],
          "text": "Usas Playwright MCP desde el IDE para probar manualmente los bordes en pantalla sin añadir tests unitarios al repo.",
          "archetype": "Experimental",
          "effects": { "calidad": -8, "velocidad": 6, "recursos": -4, "reputacion": -6 },
          "feedback": "Excelente para diagnosticar rápido en desarrollo, pero no deja protección de regresión en la base de la pirámide."
        }
      ]
    },
    {
      "id": "r4",
      "tag": "Gobierno CI/CD",
      "title": "30 commits diarios a main en Azure Pipelines",
      "prompt": "El equipo hace 30 commits al día hacia main en azure-pipelines.yml. Debes definir qué pruebas bloquean cada PR y cómo gobernar suites con LLM sin disparar costos ni flakiness.",
      "code": "trigger: [main] # 30 commits/día · ubuntu-latest\nvariables:\n  RUN_LIVE_EVALS: '0' # opt-in o nightly programado\n  STAGEHAND_CACHE: 'frozen' # 0 tokens por PR",
      "timeLimit": 30,
      "options": [
        {
          "label": "Solo unitarias en main; integración al mes",
          "tools": ["xUnit", "Azure Pipelines"],
          "text": "Dejas únicamente tests unitarios rápidos en cada push y postergas Testcontainers, E2E y evals a una ventana mensual.",
          "archetype": "Velocidad",
          "effects": { "calidad": -16, "velocidad": 16, "recursos": 14, "reputacion": -12 },
          "feedback": "Pipelines ultrarrápidos y baratos en runners, pero las regresiones de SQL, API y UI se acumulan semanas antes de verse."
        },
        {
          "label": "Capas: determinista en main, IA en nightly",
          "tools": ["Testcontainers", "Playwright", "LiveEval"],
          "text": "En main corren unitarias, Testcontainers, Performance Guards y Playwright; Stagehand vivo y LiveEval van a opt-in/nightly.",
          "archetype": "Balanceada",
          "effects": { "calidad": 12, "velocidad": 10, "recursos": 6, "reputacion": 10 },
          "feedback": "Mantiene main veloz, determinista y con 0 tokens por PR, reservando la inferencia real para cambios de prompt y corridas nocturnas."
        },
        {
          "label": "Runners GPU propios con Ollama en cada push",
          "tools": ["Ollama", "Self-hosted GPU"],
          "text": "Aprovisionas servidores con GPU y Ollama local para correr evals y agentes E2E en cada commit sin pagar APIs externas.",
          "archetype": "Experimental",
          "effects": { "calidad": 4, "velocidad": -12, "recursos": -16, "reputacion": 6 },
          "feedback": "Aporta privacidad total sin facturación por token, pero suma costo de GPU, colas de build y menor precisión en modelos chicos."
        },
        {
          "label": "Stagehand + LiveEval + Midscene en cada PR",
          "tools": ["Stagehand", "LiveEval", "Midscene.js"],
          "text": "Ejecutas agentes visuales Stagehand/Midscene.js y evals en vivo contra el LLM en cada uno de los 30 PRs diarios.",
          "archetype": "Blindaje",
          "effects": { "calidad": 10, "velocidad": -18, "recursos": -20, "reputacion": -4 },
          "feedback": "Evalúa el sistema real en cada cambio, pero con 30 commits/día colapsa el presupuesto y bloquea PRs por latencia del LLM."
        }
      ]
    },
    {
      "id": "r5",
      "tag": "Seguridad & Blazor",
      "title": "Login y roles en Blazor con Stagehand en la nube",
      "prompt": "Automatizas login y roles en Blazor InteractiveServer usando Stagehand con un LLM en la nube. Un PR envía usuario y clave dentro del prompt sin esperar la hidratación SignalR. ¿Qué apruebas?",
      "code": "// PR #84 · /login (Blazor InteractiveServer)\nawait stagehand.act(`entra con ${USER} y ${PASS}`);\nexpect(await page.locator(\".chip-rol\").innerText()).toBe(\"Usuario\");",
      "timeLimit": 30,
      "options": [
        {
          "label": "Pasar credenciales en stagehand.act()",
          "tools": ["Stagehand", "OWASP LLM"],
          "text": "Dejas que el LLM llene usuario, clave y envíe el formulario en una sola llamada de alto nivel para cerrar el PR hoy.",
          "archetype": "Velocidad",
          "effects": { "calidad": -10, "velocidad": 14, "recursos": 4, "reputacion": -18 },
          "feedback": "Acelera el PR hoy, pero expone secretos al LLM en la nube (OWASP LLM) y sufre clics perdidos antes de conectar SignalR."
        },
        {
          "label": "Desactivar login en QA y probar en unitarias",
          "tools": ["xUnit", "Playwright"],
          "text": "Bypasseas autenticación en el entorno E2E para evitar claves y confías solo en TokenServiceTests para roles.",
          "archetype": "Ahorro",
          "effects": { "calidad": -12, "velocidad": 10, "recursos": 10, "reputacion": -10 },
          "feedback": "Elimina complejidad en E2E, pero deja sin verificar ProtectedLocalStorage y el ocultamiento real del menú Gestión en UI."
        },
        {
          "label": "esperarBlazor() + observe() + fill() local",
          "tools": ["Stagehand", "Blazor SignalR", "Playwright"],
          "text": "Esperas window.Blazor, ubicas inputs con observe(), escribes la clave localmente con fill() y validas el rol con expect().",
          "archetype": "Balanceada",
          "effects": { "calidad": 14, "velocidad": 4, "recursos": -3, "reputacion": 16 },
          "feedback": "La contraseña nunca viaja al LLM, se evitan fallos intermitentes de SignalR y el control de roles queda verificado en código."
        },
        {
          "label": "Red teaming externo + Promptfoo cada sprint",
          "tools": ["Promptfoo", "OWASP LLM", "Red Teaming"],
          "text": "Contratas auditoría externa de seguridad LLM y ejecutas suites completas de red teaming antes de aprobar cada sprint.",
          "archetype": "Blindaje",
          "effects": { "calidad": 10, "velocidad": -14, "recursos": -18, "reputacion": 18 },
          "feedback": "Blindaje de nivel bancario y alta confianza de auditoría, pero desproporcionado en costo y plazo para el ritmo semanal."
        }
      ]
    },
    {
      "id": "r6",
      "tag": "Rendimiento CI",
      "title": "Regresión N+1 en EF Core (listado tarda 4.2 s)",
      "prompt": "Usuarios reportan lentitud al abrir el catálogo por consultas N+1 en EF Core. Quieres evitar que vuelva a pasar en CI sin introducir fallos aleatorios por carga de CPU del runner.",
      "code": "var labs = await db.Laboratorios.ToListAsync();\nforeach (var lab in labs) // N+1 queries en EF Core\n  lab.Reservas = await db.Reservas.Where(r => r.LabId == lab.Id).ToListAsync();",
      "timeLimit": 30,
      "options": [
        {
          "label": "Escalar SQL Server al doble de CPU y RAM",
          "tools": ["Azure SQL", "Infraestructura"],
          "text": "Subes el tamaño del servidor de base de datos hoy mismo para bajar los tiempos sin tocar el código ni las pruebas.",
          "archetype": "Velocidad",
          "effects": { "calidad": -10, "velocidad": 14, "recursos": -20, "reputacion": 4 },
          "feedback": "Alivia el síntoma en minutos, pero multiplica la factura mensual dejando el defecto N+1 vivo para futuros picos."
        },
        {
          "label": "Assert.True(elapsedMs < 20) en cada PR",
          "tools": ["xUnit", "Stopwatch"],
          "text": "Agregas un umbral estricto en milisegundos dentro de la suite normal de CI para bloquear cualquier consulta lenta.",
          "archetype": "Ahorro",
          "effects": { "calidad": -6, "velocidad": -10, "recursos": 8, "reputacion": -4 },
          "feedback": "Barato de escribir, pero en runners compartidos falla al azar por ruido de CPU y termina provocando que ignoren el CI."
        },
        {
          "label": "Carga k6 / JMeter de 2,000 usuarios por PR",
          "tools": ["k6", "JMeter", "CI/CD"],
          "text": "Ejecutas pruebas de estrés masivo con 2,000 usuarios concurrentes dentro de azure-pipelines.yml en cada commit.",
          "archetype": "Blindaje",
          "effects": { "calidad": 12, "velocidad": -20, "recursos": -16, "reputacion": 8 },
          "feedback": "Da señal realista bajo estrés extremo, pero encarece infraestructura y vuelve inviable el tiempo de espera por PR."
        },
        {
          "label": "Performance Guard SQL en main + k6 opt-in",
          "tools": ["Performance Guards", "k6", "EF Core"],
          "text": "Corriges el Include(), bloqueas main con conteo máx. de queries SQL y dejas p50/p95 con k6 como Performance Measure opt-in.",
          "archetype": "Balanceada",
          "effects": { "calidad": 14, "velocidad": 10, "recursos": 4, "reputacion": 12 },
          "feedback": "El conteo de queries es 100% determinista e inmune al ruido de CPU en main; k6 mide latencia real antes de liberar."
        }
      ]
    },
    {
      "id": "r7",
      "tag": "Crisis Pre-Release",
      "title": "Hallazgo EV-03 (6 h) + caída 502 del proveedor",
      "prompt": "A horas de lanzar, LiveEval detecta que el ChatBot prepara una reserva inválida de 6 h (el API frena con 400 al confirmar) y en 1 de 5 corridas el proveedor devolvió 502. ¿Cómo cierras?",
      "code": "{\"id\":\"EV-03\",\"ok\":false,\"accion\":\"crear 08:00-14:00 (6h)\",\"apiFallback\":400}\n{\"id\":\"EV-03\",\"run\":4,\"ok\":false,\"error\":\"502 Proveedor IA no respondió\"}",
      "timeLimit": 30,
      "options": [
        {
          "label": "Lanzar ya: el API protege la BD con 400",
          "tools": ["ASP.NET Core API", "Defensa en capas"],
          "text": "Confías en la validación final del backend (400 Bad Request) para cumplir la fecha de salida sin retrasos.",
          "archetype": "Velocidad",
          "effects": { "calidad": -8, "velocidad": 14, "recursos": 10, "reputacion": -16 },
          "feedback": "Evita corrupción de datos y cumple el deadline, pero los usuarios se frustran cuando el bot promete reservas que luego fallan."
        },
        {
          "label": "Ocultar/validar el aviso con Midscene.js",
          "tools": ["Midscene.js", "Playwright"],
          "text": "Agregas un parche visual y chequeo UI con Midscene.js para detectar el aviso en pantalla sin tocar el ChatBot.",
          "archetype": "Experimental",
          "effects": { "calidad": -10, "velocidad": 6, "recursos": -6, "reputacion": -6 },
          "feedback": "Evita tocar lógica de backend a corto plazo, pero deja vivo el bug en PreparadorAcciones y aplica la herramienta equivocada."
        },
        {
          "label": "Posponer 2 semanas y reescribir ChatBot",
          "tools": ["LiveEval", "Promptfoo", "Arquitectura"],
          "text": "Frenas el release 2 semanas para migrar a otro proveedor LLM, reescribir el orquestador y reauditar todo el flujo.",
          "archetype": "Blindaje",
          "effects": { "calidad": 12, "velocidad": -20, "recursos": -18, "reputacion": -6 },
          "feedback": "Mitiga dependencia de proveedor único, pero sobrerreacciona ante un 502 aislado y golpea presupuesto y fecha comprometida."
        },
        {
          "label": "TDD en PreparadorAcciones + LiveEval N=5",
          "tools": ["PreparadorAcciones", "LiveEval", "xUnit"],
          "text": "Creas test de regresión, validas duración en PreparadorAcciones y re-evalúas LiveEval N=5 separando el 502 de red.",
          "archetype": "Balanceada",
          "effects": { "calidad": 18, "velocidad": -5, "recursos": -4, "reputacion": 16 },
          "feedback": "Cierra la causa raíz con prueba determinista y separa calidad del modelo vs red (29/30 en N=5) con impacto mínimo en plazo."
        }
      ]
    }
  ]
};

