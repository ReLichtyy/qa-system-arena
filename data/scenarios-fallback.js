window.QAFORGE_SCENARIOS = {
  "title": "QA System Arena · ISW-622",
  "resources": [
    {
      "id": "calidad",
      "label": "Calidad",
      "initial": 55
    },
    {
      "id": "velocidad",
      "label": "Velocidad",
      "initial": 55
    },
    {
      "id": "recursos",
      "label": "Recursos",
      "initial": 55
    },
    {
      "id": "reputacion",
      "label": "Reputación",
      "initial": 55
    }
  ],
  "bots": [
    {
      "id": "bot-valeria",
      "name": "Valeria Solís",
      "role": "Arquitecta QA",
      "strategy": "balanced"
    },
    {
      "id": "bot-marco",
      "name": "Marco Vega",
      "role": "Startup Speedrunner",
      "strategy": "speed"
    },
    {
      "id": "bot-tomas",
      "name": "Tomás Herrera",
      "role": "Ahorro Extremo",
      "strategy": "cheap"
    },
    {
      "id": "bot-elena",
      "name": "Elena Vargas",
      "role": "Purista Cero Bugs",
      "strategy": "overengineer"
    },
    {
      "id": "bot-nadia",
      "name": "Nadia Cordero",
      "role": "Enterprise SaaS",
      "strategy": "reputation"
    }
  ],
  "rounds": [
    {
      "id": "r1",
      "tag": "Nivel 1 · Base · Pruebas E2E",
      "title": "Rediseño visual justo antes de la demo",
      "prompt": "Diseño cambió botones y estilos de la pantalla principal. Mañana tenemos demo con el cliente y las pruebas automáticas de pantalla dejaron de encontrar los elementos. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Actualizar los selectores en Playwright uno por uno hoy mismo",
          "tools": [
            "Playwright",
            "Selectores"
          ],
          "text": "Mantenemos pruebas 100 % deterministas y sin gastar un dólar en APIs de IA.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 12,
            "velocidad": -12,
            "recursos": 8,
            "reputacion": 0
          },
          "feedback": "Solución sólida y sin costo en tokens, pero arreglar selectores a mano cada vez que diseño ajusta la pantalla consume medio día del equipo."
        },
        {
          "label": "Correr el flujo crítico con Stagehand (IA + caché) y validar reglas con Playwright",
          "tools": [
            "Stagehand",
            "Action Caching",
            "Playwright"
          ],
          "text": "La IA absorbe los cambios visuales con caché y el veredicto de negocio sigue en código fijo.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 12,
            "velocidad": 10,
            "recursos": -6,
            "reputacion": 2
          },
          "feedback": "Equilibrio ideal ante cambios visuales: absorbe el rediseño rápido pagando solo un consumo acotado de tokens y sin perder validaciones exactas."
        },
        {
          "label": "Hacer una jornada de pruebas manuales enfocadas con todo el equipo de QA",
          "tools": [
            "QA Manual",
            "Exploratorio"
          ],
          "text": "Un ojo humano detecta fallos visuales y de flujo antes de sentarnos con el cliente.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 4,
            "velocidad": -18,
            "recursos": -2,
            "reputacion": 6
          },
          "feedback": "Sirve para pulir detalles visuales, pero frena duro la velocidad del equipo y si diseño vuelve a tocar algo hoy toca repetir todo desde cero."
        },
        {
          "label": "Apoyarnos en que el 92 % de pruebas unitarias pasan y validar la UI en el ensayo",
          "tools": [
            "xUnit",
            "Unitarias"
          ],
          "text": "Evitamos rehacer scripts hoy y llegamos con margen de tiempo al ensayo con el cliente.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -16,
            "velocidad": 12,
            "recursos": 6,
            "reputacion": -22
          },
          "feedback": "Las unitarias no ven botones rotos ni formularios desconectados: salir a una demo sin probar la pantalla real expone fallos frente al cliente."
        }
      ]
    },
    {
      "id": "r2",
      "tag": "Nivel 1 · Base · Unitarias con IA",
      "title": "35 pruebas generadas con IA listas para aprobar",
      "prompt": "Un compañero usó Qodo/IA para generar 35 pruebas unitarias nuevas de la lógica de reservas. Todas compilan, pasan en verde y suben la cobertura al 94 %. Nos piden aprobar el PR para avanzar. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Rechazar el PR y pedir pruebas escritas a mano + mutation testing con Stryker",
          "tools": [
            "Stryker.NET",
            "xUnit"
          ],
          "text": "Garantizamos que cada aserción esté diseñada y verificada desde cero por un humano.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 16,
            "velocidad": -20,
            "recursos": -12,
            "reputacion": 4
          },
          "feedback": "Da una cobertura muy sólida, pero tirar todo lo avanzado y correr mutación completa retrasa demasiado el sprint y genera fricción innecesaria."
        },
        {
          "label": "Aprobar el PR y complementar con pruebas exploratorias usando Playwright MCP",
          "tools": [
            "Qodo",
            "Playwright MCP"
          ],
          "text": "Aprovechamos la batería verde y revisamos la app desde el navegador para cubrir huecos.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 4,
            "velocidad": 8,
            "recursos": -8,
            "reputacion": 2
          },
          "feedback": "Mantiene buen ritmo y descubre fallos visibles rápido, pero deja sin auditar si las aserciones unitarias realmente validan las reglas de negocio."
        },
        {
          "label": "Conservar los tests de Qodo, pero revisar a mano los casos críticos de negocio",
          "tools": [
            "Qodo",
            "Revisión Humana",
            "xUnit"
          ],
          "text": "Mantenemos el ahorro de tiempo de la IA mientras aseguramos las reglas clave con criterio humano.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": 4,
            "recursos": -4,
            "reputacion": 6
          },
          "feedback": "Combina la rapidez de la IA en código repetitivo con criterio de ingeniería en los bordes críticos, evitando falsos verdes."
        },
        {
          "label": "Aprobar el PR directo: compila, pasa el CI y lleva la cobertura al 94 %",
          "tools": [
            "Qodo",
            "Coverlet"
          ],
          "text": "Destrabamos al equipo de inmediato y cumplimos la meta de cobertura del sprint.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Clásico problema del oráculo: cuando la IA genera pruebas leyendo código que ya tenía un bug, suele «aprobar» el mismo error e inflar la cobertura."
        }
      ]
    },
    {
      "id": "r3",
      "tag": "Nivel 2 · Medio · Pruebas de ChatBot IA",
      "title": "El ChatBot dijo «listo» cuando el sistema falló",
      "prompt": "Acortamos el prompt del ChatBot para ahorrar en la API. Las pruebas con mocks siguen pasando, pero probándolo vimos que a veces responde «reserva confirmada» cuando el sistema realmente la rechazó. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Montar evaluaciones reales (LiveEval) que verifiquen la base de datos y el API",
          "tools": [
            "LiveEval",
            "Oráculo real",
            "xUnit"
          ],
          "text": "Comprobamos con hechos reales que el bot ejecutó lo que prometió antes de aprobar cambios de prompt.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 18,
            "velocidad": -6,
            "recursos": -6,
            "reputacion": 14
          },
          "feedback": "Los mocks no detectan alucinaciones del LLM real: verificar el estado real en API/BD detecta reservas fantasma con gasto controlado."
        },
        {
          "label": "Revertir al prompt largo anterior que ya venía estable en pruebas",
          "tools": [
            "Rollback",
            "Prompt"
          ],
          "text": "Eliminamos el fallo hoy mismo usando una versión probada mientras planeamos el ajuste después.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 6,
            "velocidad": 10,
            "recursos": -18,
            "reputacion": 6
          },
          "feedback": "Apaga el incendio rápido y cuida al usuario hoy, pero vuelve a disparar la factura de tokens y sigue dejando al equipo sin evaluaciones reales."
        },
        {
          "label": "Configurar un segundo modelo (LLM-as-a-Judge) para evaluar 20 conversaciones",
          "tools": [
            "LLM-as-a-Judge",
            "Promptfoo"
          ],
          "text": "Automatizamos la revisión con otro modelo especializado en claridad y calidad de respuesta.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -4,
            "velocidad": 6,
            "recursos": -10,
            "reputacion": -6
          },
          "feedback": "Es útil para revisar tono o claridad, pero otro LLM evaluando solo texto no sabe si la reserva realmente se guardó en la base de datos."
        },
        {
          "label": "Mantener el prompt optimizado y añadir un aviso con botón de reintentar en la UI",
          "tools": [
            "Prompt corto",
            "UI Disclaimer"
          ],
          "text": "Conservamos el ahorro de tokens y le damos al usuario una salida rápida si el bot se equivoca.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": 10,
            "recursos": 6,
            "reputacion": -26
          },
          "feedback": "Un aviso no arregla que el bot mienta sobre una operación real: los usuarios llegan al laboratorio sin reserva y la confianza se desploma."
        }
      ]
    },
    {
      "id": "r4",
      "tag": "Nivel 2 · Medio · Costos CI/CD",
      "title": "La factura de pruebas con IA se triplicó en CI",
      "prompt": "El equipo sube cambios todo el día y las pruebas con Stagehand y LLM corren en cada subida. Finanzas avisa que a este ritmo nos quedamos sin presupuesto antes de cerrar el trimestre. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Montar Ollama en un servidor propio con GPU para correr todas las pruebas de IA localmente",
          "tools": [
            "Ollama",
            "GPU propia"
          ],
          "text": "Eliminamos el pago por token a terceros y mantenemos privacidad total de los datos.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -8,
            "velocidad": -16,
            "recursos": -2,
            "reputacion": 10
          },
          "feedback": "Aporta privacidad, pero mantener infraestructura GPU propia frena al equipo y los modelos livianos suelen fallar más en tareas complejas."
        },
        {
          "label": "Dejar lo rápido en cada PR (xUnit/Playwright) y mover toda la suite de IA a la noche (Nightly)",
          "tools": [
            "xUnit",
            "Playwright",
            "Nightly CI"
          ],
          "text": "Bajamos el gasto de inmediato y los builds vuelven a terminar en pocos minutos.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": -8,
            "velocidad": 6,
            "recursos": 12,
            "reputacion": -4
          },
          "feedback": "Recupera rápido el presupuesto y la agilidad de los PRs, asumiendo que los fallos en prompts o IA se detectan hasta el día siguiente."
        },
        {
          "label": "Mantener el pipeline completo en cada PR y defender el presupuesto ante gerencia",
          "tools": [
            "Stagehand",
            "LiveEval",
            "CI completo"
          ],
          "text": "Conservamos detección inmediata en cada commit sin perder visibilidad de calidad.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": 10,
            "velocidad": -20,
            "recursos": -26,
            "reputacion": 6
          },
          "feedback": "Correr agentes y LLMs en cada push con muchos commits diarios vuelve insostenible el presupuesto y deja a los devs esperando builds eternos."
        },
        {
          "label": "Congelar el caché de Stagehand en PRs y correr LiveEval solo si cambian prompts o en Nightly",
          "tools": [
            "Frozen Cache",
            "LiveEval Opt-in",
            "CI por capas"
          ],
          "text": "Mantenemos cobertura visual a 0 tokens en PRs y usamos el LLM real donde sí aporta valor.",
          "archetype": "Óptima",
          "effects": {
            "calidad": -2,
            "velocidad": 8,
            "recursos": 18,
            "reputacion": 0
          },
          "feedback": "Gobierno maduro de CI/CD: los PRs corren rápido y con 0 tokens gracias al caché congelado, y la IA real se activa solo cuando hace falta."
        }
      ]
    },
    {
      "id": "r5",
      "tag": "Nivel 3 · Alto · Seguridad & IA",
      "title": "Una prueba automática manda contraseñas a la IA",
      "prompt": "Revisando un PR vemos que una prueba con Stagehand envía el usuario y la contraseña dentro del prompt hacia un LLM en la nube. El autor dice que son cuentas exclusivas del ambiente de pruebas. ¿Qué hacemos?",
      "code": "// PR #84 · Prueba E2E de Login\nawait stagehand.act(`inicia sesión con ${USER} y clave ${PASS}`);",
      "timeLimit": 30,
      "options": [
        {
          "label": "Permitirlo temporalmente con cuentas desechables y abrir un ticket para refactorizarlo",
          "tools": [
            "Stagehand",
            "Deuda técnica"
          ],
          "text": "Evitamos frenar la entrega usando credenciales aisladas que no existen en producción.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -10,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -26
          },
          "feedback": "Normaliza enviar secretos a terceros (riesgo OWASP LLM): una vez que ese patrón entra al repositorio, alguien termina copiándolo con claves reales."
        },
        {
          "label": "Frenar el PR: localizar los campos con IA pero escribir la clave localmente con Playwright",
          "tools": [
            "Stagehand observe()",
            "Playwright fill()",
            "Seguridad"
          ],
          "text": "Conservamos la adaptabilidad de Stagehand sin que ningún secreto viaje al LLM.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": -6,
            "recursos": -2,
            "reputacion": 16
          },
          "feedback": "Patrón seguro recomendado: el LLM solo ubica el selector del formulario y las credenciales se inyectan localmente sin salir de tu máquina."
        },
        {
          "label": "Quitar la pantalla de login en E2E y cubrir autenticación únicamente con pruebas unitarias",
          "tools": [
            "xUnit",
            "Sin Login E2E"
          ],
          "text": "Eliminamos el riesgo de exponer claves y aceleramos las pruebas de interfaz a la vez.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -22,
            "velocidad": 8,
            "recursos": 6,
            "reputacion": -24
          },
          "feedback": "Saltarse el login real en E2E deja sin probar sesiones, cookies y menús por rol: un fallo de autorización puede llegar directo a producción."
        },
        {
          "label": "Frenar el sprint para ejecutar una auditoría completa con Promptfoo y Red Teaming",
          "tools": [
            "Promptfoo",
            "Red Teaming",
            "OWASP LLM"
          ],
          "text": "Aprovechamos el hallazgo para blindar todos los prompts con estándar de auditoría.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 18,
            "velocidad": -20,
            "recursos": -16,
            "reputacion": 20
          },
          "feedback": "Blindaje excelente para auditorías exigentes, pero desproporcionado en tiempo y costo cuando el problema puntual se resolvía en el PR."
        }
      ]
    },
    {
      "id": "r6",
      "tag": "Nivel 3 · Alto · Rendimiento",
      "title": "Con 500 registros reales la página principal tarda 4 segundos",
      "prompt": "En nuestras computadoras con pocos datos todo volaba, pero en pruebas con 500 registros la pantalla tarda 4 segundos por consultas repetidas a la base de datos. Ya casi salimos a producción. ¿Qué hacemos?",
      "code": "var labs = await db.Laboratorios.ToListAsync();\nforeach (var lab in labs) // N+1 consultas repetidas\n  lab.Reservas = await db.Reservas.Where(r => r.LabId == lab.Id).ToListAsync();",
      "timeLimit": 30,
      "options": [
        {
          "label": "Corregir la consulta y agregar un chequeo en CI que bloquee si suben las queries SQL",
          "tools": [
            "Performance Guard",
            "EF Core Include",
            "CI"
          ],
          "text": "Atacamos la causa raíz y protegemos el pipeline con una regla exacta que no depende del servidor.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 16,
            "velocidad": -6,
            "recursos": 10,
            "reputacion": 6
          },
          "feedback": "El conteo de consultas SQL es 100 % determinista e inmune al ruido de CPU en CI: arregla el cuello de botella y evita que vuelva a entrar."
        },
        {
          "label": "Correr una suite de carga completa con k6 / JMeter (2,000 usuarios) antes de tocar código",
          "tools": [
            "k6",
            "JMeter",
            "Pruebas de carga"
          ],
          "text": "Medimos percentiles p95 reales y ubicamos todos los cuellos de botella con datos exactos.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 14,
            "velocidad": -18,
            "recursos": -12,
            "reputacion": 18
          },
          "feedback": "Excelente evidencia formal de rendimiento, aunque consume demasiada tarde y presupuesto cuando el defecto N+1 ya estaba a la vista."
        },
        {
          "label": "Subir el plan de la base de datos en la nube (más CPU y RAM) para estabilizar tiempos ya",
          "tools": [
            "Escalado Cloud",
            "Infraestructura"
          ],
          "text": "Mejoramos el tiempo de respuesta en minutos sin tocar código sensible antes de salir.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -12,
            "velocidad": 14,
            "recursos": -26,
            "reputacion": 4
          },
          "feedback": "Esconde el síntoma hoy, pero multiplica la factura mensual y el problema N+1 volverá a explotar apenas crezca el número de usuarios."
        },
        {
          "label": "Poner un límite fijo de tiempo (< 50 ms) en los tests actuales para vigilar lentitud",
          "tools": [
            "Stopwatch",
            "xUnit"
          ],
          "text": "Cubrimos la regresión en 5 minutos sin tocar la arquitectura ni sumar herramientas.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": -16,
            "recursos": 8,
            "reputacion": -8
          },
          "feedback": "En runners compartidos de CI los milisegundos fluctúan todo el tiempo: crea tests inestables que fallan al azar y terminan siendo ignorados."
        }
      ]
    },
    {
      "id": "r7",
      "tag": "Nivel 4 · Crítico · Decisión de Lanzamiento",
      "title": "Fallo en el ChatBot a horas de producción",
      "prompt": "Faltan horas para producción. Todo el sistema principal está estable, pero el ChatBot a veces intenta crear reservas fuera de horario (el backend las rechaza al final) y el proveedor de IA dio error 502 en 1 de cada 5 pruebas. El cliente espera el lanzamiento hoy. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 30,
      "options": [
        {
          "label": "Lanzar hoy el sistema completo y monitorear para parchear el ChatBot al inicio de la semana",
          "tools": [
            "Defensa en backend",
            "Monitoreo"
          ],
          "text": "El backend protege los datos y cumplimos la fecha comprometida con el cliente sin retrasos.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -22,
            "velocidad": 14,
            "recursos": 4,
            "reputacion": -32
          },
          "feedback": "Aunque la base de datos no se corrompa, lanzar con un bot que promete reservas inválidas y devuelve errores 502 golpea fuerte la reputación el día uno."
        },
        {
          "label": "Posponer el lanzamiento unos días para reauditar la IA y agregar un proveedor de respaldo",
          "tools": [
            "No-Go",
            "Multi-LLM"
          ],
          "text": "Salimos únicamente cuando todo esté validado al 100 % y tolerante a caídas externas.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 14,
            "velocidad": -24,
            "recursos": -12,
            "reputacion": 2
          },
          "feedback": "Protege la calidad, pero rediseñar a otro proveedor por un 502 aislado sobrerreacciona e incumple la fecha comprometida con el negocio."
        },
        {
          "label": "Lanzar hoy el sistema principal, pero apagar el botón del ChatBot con un Feature Flag",
          "tools": [
            "Feature Flag",
            "Release gradual"
          ],
          "text": "Cumplimos la fecha con una app impecable y encendemos el asistente apenas pase validación.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 14,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Decisión madura de ingeniería que protege la estabilidad y cumple el plazo, aunque decepciona al cliente que esperaba ver la IA en el lanzamiento."
        },
        {
          "label": "Quedarnos unas horas corrigiendo la validación con prueba de regresión y manejo de 502",
          "tools": [
            "TDD",
            "LiveEval",
            "Retry/Fallback"
          ],
          "text": "Cerramos la causa raíz hoy mismo y entregamos completo con respaldo ante caídas de red.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 18,
            "velocidad": 8,
            "recursos": -8,
            "reputacion": 16
          },
          "feedback": "Cierra el bug en su origen con test determinista y separa fallos de red del proveedor: cuesta esfuerzo extra hoy, pero logra un lanzamiento impecable."
        }
      ]
    },
    {
      "id": "r8",
      "tag": "Nivel 1 · Base · Mantenimiento CI",
      "title": "Una prueba E2E falla 1 de cada 5 veces en CI",
      "prompt": "Ya en operación normal, una prueba automática del calendario falla al azar 1 de cada 5 corridas en el pipeline. Los desarrolladores ya le dan clic a «Re-run» por costumbre sin revisar qué pasó. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Subir los reintentos automáticos en CI a 3 intentos para que el pipeline no se detenga",
          "tools": [
            "CI Retries",
            "Playwright"
          ],
          "text": "Mantenemos el flujo ágil mientras la prueba pasa casi siempre en el segundo intento.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -12,
            "velocidad": 10,
            "recursos": -2,
            "reputacion": -6
          },
          "feedback": "Maquilla el síntoma: los reintentos consumen minutos extra de CI y terminan escondiendo condiciones de carrera reales que luego llegan al usuario."
        },
        {
          "label": "Aislar el fallo de sincronización (esperar estado real de la UI) y dejarla determinista",
          "tools": [
            "Playwright",
            "Sincronización UI"
          ],
          "text": "Toma unas horas depurarla hoy, pero devuelve la confianza total en el semáforo de CI.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": -4,
            "recursos": 2,
            "reputacion": 6
          },
          "feedback": "Invertir unas horas en eliminar el flaky test devuelve valor a todo el equipo: cuando el pipeline se pone en rojo, vuelve a significar un bug real."
        },
        {
          "label": "Mover esa prueba a una carpeta «no bloqueante» mientras cerramos el sprint actual",
          "tools": [
            "Cuarentena CI",
            "Backlog QA"
          ],
          "text": "Desbloqueamos los merges hoy sin borrar la prueba mientras agendamos su arreglo.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": -4,
            "velocidad": 10,
            "recursos": 4,
            "reputacion": -4
          },
          "feedback": "Práctico para no frenar al equipo hoy, pero si no se prioriza su arreglo rápido, la zona de cuarentena termina convirtiéndose en cementerio de pruebas."
        },
        {
          "label": "Comentar temporalmente la prueba en el repositorio hasta el próximo refactor",
          "tools": [
            "Skip Test",
            "CI"
          ],
          "text": "Limpiamos el ruido del pipeline en 2 minutos para que nadie pierda tiempo reintentando.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -16,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Las pruebas comentadas casi nunca se reactivan: pierdes cobertura justo en el calendario principal sin que nadie vuelva a notarlo."
        }
      ]
    },
    {
      "id": "r9",
      "tag": "Nivel 1 · Base · Estrategia de Pruebas",
      "title": "Llega un módulo nuevo de reportes: toca elegir estrategia",
      "prompt": "Para el siguiente sprint construiremos un módulo de reportes y exportación a PDF con reglas de cálculo y una pantalla nueva. Antes de empezar a programar, definimos cómo vamos a probarlo. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Invertir todo el esfuerzo en una batería grande de pruebas E2E con navegador",
          "tools": [
            "Playwright",
            "Stagehand",
            "E2E"
          ],
          "text": "Probamos exactamente lo que verá el usuario final de punta a punta en cada escenario.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 6,
            "velocidad": -14,
            "recursos": -10,
            "reputacion": 6
          },
          "feedback": "Cono de helado invertido: validar decenas de fórmulas de cálculo solo desde el navegador vuelve lentas, caras y frágiles las corridas diarias."
        },
        {
          "label": "Programar primero las pantallas y dejar pruebas manuales con checklist al cierre",
          "tools": [
            "QA Manual",
            "Checklist"
          ],
          "text": "Arrancamos entregando funcionalidad de inmediato y validamos el resultado real al final.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -14,
            "velocidad": 10,
            "recursos": 2,
            "reputacion": -18
          },
          "feedback": "Acelera los primeros días, pero cualquier ajuste futuro en fórmulas o filtros puede romper reportes en silencio sin pruebas automáticas."
        },
        {
          "label": "Pirámide balanceada: unitarias para cálculos, integración para API y 2 E2E clave en UI",
          "tools": [
            "xUnit",
            "Testcontainers",
            "Playwright"
          ],
          "text": "Cada capa prueba lo que mejor sabe hacer, manteniendo velocidad, costo bajo y alta confianza.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": -4,
            "recursos": 4,
            "reputacion": 4
          },
          "feedback": "Requiere planificar un poco al inicio, pero deja una base rápida, económica y sostenible donde cada defecto se atrapa en el nivel correcto."
        },
        {
          "label": "Automatizar unitarias y API con Testcontainers, y revisar la pantalla a mano al cerrar",
          "tools": [
            "xUnit",
            "Testcontainers",
            "QA Manual"
          ],
          "text": "Blindamos cálculos y base de datos a buen ritmo, dejando la parte visual para revisión humana.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 8,
            "velocidad": -6,
            "recursos": 4,
            "reputacion": 0
          },
          "feedback": "Muy buena cobertura de lógica y datos a bajo costo, aunque cada cambio futuro en el frontend requerirá tiempo manual de verificación."
        }
      ]
    }
  ]
};
