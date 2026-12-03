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
      "tag": "Nivel 1 · Self-healing",
      "title": "Cambió el diseño y se rompieron las pruebas",
      "prompt": "Diseño cambió botones y estilos de la pantalla de reservas. Mañana hay demo y las pruebas de Playwright ya no encuentran los elementos. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Arreglar los selectores de Playwright uno por uno",
          "tools": [
            "Playwright"
          ],
          "text": "Pruebas 100 % deterministas y sin gastar tokens.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 12,
            "velocidad": -12,
            "recursos": 8,
            "reputacion": 0
          },
          "feedback": "Funciona y no gasta tokens, pero se pierde medio día cada vez que diseño cambia la pantalla."
        },
        {
          "label": "Usar Stagehand para encontrar los elementos y dejar el veredicto en Playwright",
          "tools": [
            "Stagehand",
            "Playwright"
          ],
          "text": "La IA se adapta al diseño nuevo y el código decide si pasó.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 12,
            "velocidad": 10,
            "recursos": -6,
            "reputacion": 2
          },
          "feedback": "Self-healing: la IA encuentra los botones por su intención aunque cambien, y el resultado lo sigue decidiendo el código."
        },
        {
          "label": "Probar todo a mano antes de la demo",
          "tools": [
            "Prueba manual"
          ],
          "text": "Un ojo humano revisa la pantalla antes del cliente.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 4,
            "velocidad": -18,
            "recursos": -2,
            "reputacion": 6
          },
          "feedback": "Sirve para pulir detalles, pero frena al equipo y hay que repetirlo con cada cambio de diseño."
        },
        {
          "label": "Confiar en que las pruebas unitarias pasan",
          "tools": [
            "xUnit"
          ],
          "text": "No tocamos nada y llegamos con tiempo a la demo.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -16,
            "velocidad": 12,
            "recursos": 6,
            "reputacion": -22
          },
          "feedback": "Las unitarias no ven botones rotos: llegar a la demo sin probar la pantalla real es jugársela."
        }
      ]
    },
    {
      "id": "r2",
      "tag": "Nivel 1 · IA que genera pruebas",
      "title": "Qodo generó 35 pruebas y todas pasan",
      "prompt": "Qodo generó 35 pruebas unitarias para la lógica de reservas. Todas pasan en verde y la cobertura subió a 94 %. Piden aprobar el PR. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Rechazarlas todas y escribirlas a mano",
          "tools": [
            "xUnit"
          ],
          "text": "Cada prueba la diseña una persona desde cero.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 16,
            "velocidad": -20,
            "recursos": -12,
            "reputacion": 4
          },
          "feedback": "Muy seguro, pero tira a la basura el trabajo de la IA y retrasa el sprint."
        },
        {
          "label": "Aprobar y revisar después con pruebas de Playwright",
          "tools": [
            "Qodo",
            "Playwright"
          ],
          "text": "Avanzamos ya y cubrimos huecos desde la pantalla.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 4,
            "velocidad": 8,
            "recursos": -8,
            "reputacion": 2
          },
          "feedback": "Mantiene el ritmo, pero nadie confirma que las pruebas de Qodo validen las reglas de negocio."
        },
        {
          "label": "Conservarlas, pero revisar a mano las reglas críticas",
          "tools": [
            "Qodo",
            "Revisión humana"
          ],
          "text": "La IA ahorra tiempo y una persona revisa lo importante.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": 4,
            "recursos": -4,
            "reputacion": 6
          },
          "feedback": "Human-in-the-loop: la IA escribe lo repetitivo y el equipo confirma horarios, traslapes y roles."
        },
        {
          "label": "Aprobar directo: pasan y la cobertura es alta",
          "tools": [
            "Qodo"
          ],
          "text": "Verde y 94 %: el PR queda listo hoy.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Si la IA leyó código con un bug, sus pruebas «aprueban» ese bug. Verde no siempre significa correcto."
        }
      ]
    },
    {
      "id": "r3",
      "tag": "Nivel 1 · Pruebas estables",
      "title": "Una prueba falla 1 de cada 5 veces",
      "prompt": "Una prueba de Playwright del calendario falla al azar 1 de cada 5 corridas. El equipo ya le da «Re-run» sin mirar qué pasó. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Configurar 3 reintentos automáticos en CI",
          "tools": [
            "CI"
          ],
          "text": "El pipeline deja de detenerse por esa prueba.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -12,
            "velocidad": 10,
            "recursos": -2,
            "reputacion": -6
          },
          "feedback": "Esconde el problema: la prueba sigue siendo inestable y un fallo real puede pasar desapercibido."
        },
        {
          "label": "Esperar a que Blazor esté listo antes de que la prueba actúe",
          "tools": [
            "Playwright",
            "Blazor"
          ],
          "text": "La prueba espera la conexión real en vez de adivinar.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": -4,
            "recursos": 2,
            "reputacion": 6
          },
          "feedback": "La causa era de sincronización: esperando a que Blazor (SignalR) conecte, la prueba se vuelve determinista."
        },
        {
          "label": "Marcarla como «no bloqueante» por ahora",
          "tools": [
            "CI"
          ],
          "text": "Sigue corriendo, pero ya no frena a nadie.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": -4,
            "velocidad": 10,
            "recursos": 4,
            "reputacion": -4
          },
          "feedback": "Desbloquea al equipo hoy, pero si nadie la arregla, la prueba deja de proteger el calendario."
        },
        {
          "label": "Desactivar la prueba hasta el próximo refactor",
          "tools": [
            "CI"
          ],
          "text": "Problema resuelto… por ahora.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -16,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Una prueba apagada no protege nada: el calendario queda sin cobertura E2E."
        }
      ]
    },
    {
      "id": "r4",
      "tag": "Nivel 2 · Oráculo determinista",
      "title": "La IA dijo «todo bien», pero la reserva estaba mal",
      "prompt": "Una prueba con Stagehand hace una reserva y al final le pregunta a la IA: «¿se ve bien?». La IA dice que sí, pero la reserva quedó con la hora equivocada. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Que la IA haga los pasos y un Assert en código revise hora y estado",
          "tools": [
            "Stagehand",
            "Assert"
          ],
          "text": "La IA interactúa; el código da el veredicto.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 18,
            "velocidad": -6,
            "recursos": -6,
            "reputacion": 14
          },
          "feedback": "Oráculo determinista: el Assert compara datos exactos, así que no hay falsos verdes."
        },
        {
          "label": "Volver a Playwright puro para esta prueba",
          "tools": [
            "Playwright"
          ],
          "text": "Todo en código fijo, sin IA.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 6,
            "velocidad": 10,
            "recursos": -18,
            "reputacion": 6
          },
          "feedback": "Es confiable, pero se pierde la ventaja de que la prueba aguante cambios de diseño."
        },
        {
          "label": "Pedirle a la IA que revise dos veces antes de responder",
          "tools": [
            "Stagehand"
          ],
          "text": "Más cuidado de la IA, mismo enfoque.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -4,
            "velocidad": 6,
            "recursos": -10,
            "reputacion": -6
          },
          "feedback": "Gasta más tokens y la IA puede volver a equivocarse: la prueba sigue sin un oráculo fijo."
        },
        {
          "label": "Aceptar el resultado: la IA dijo que estaba bien",
          "tools": [
            "Stagehand"
          ],
          "text": "La prueba pasó, seguimos.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": 10,
            "recursos": 6,
            "reputacion": -26
          },
          "feedback": "Es un falso verde: la prueba pasa aunque el sistema falló. Nunca dejes que la IA sea el juez."
        }
      ]
    },
    {
      "id": "r5",
      "tag": "Nivel 2 · Capa opt-in",
      "title": "La factura de tokens se triplicó",
      "prompt": "Las pruebas con Stagehand y la IA corren en cada PR. La factura de tokens se triplicó y finanzas pide bajarla ya. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 25,
      "options": [
        {
          "label": "Quitar todas las pruebas con IA del proyecto",
          "tools": [
            "Playwright"
          ],
          "text": "Cero tokens desde hoy.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -12,
            "velocidad": 8,
            "recursos": 14,
            "reputacion": -6
          },
          "feedback": "Ahorra, pero perdemos las pruebas que aguantan cambios de diseño y las que revisan al ChatBot."
        },
        {
          "label": "Correr las pruebas con IA solo de noche (Nightly)",
          "tools": [
            "Nightly"
          ],
          "text": "En cada PR, solo lo rápido; la IA, una vez al día.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": -8,
            "velocidad": 6,
            "recursos": 12,
            "reputacion": -4
          },
          "feedback": "Baja el costo, pero un PR puede romper algo y nos enteramos hasta el día siguiente."
        },
        {
          "label": "Dejar todo igual y pedir más presupuesto",
          "tools": [
            "CI"
          ],
          "text": "Máxima cobertura en cada PR.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": 10,
            "velocidad": -20,
            "recursos": -26,
            "reputacion": 6
          },
          "feedback": "Las pruebas con IA en cada PR son lentas y caras: el presupuesto se acaba antes de fin de mes."
        },
        {
          "label": "En cada PR usar el caché de Stagehand y llamar a la IA solo al activarla",
          "tools": [
            "Action Caching",
            "Opt-in"
          ],
          "text": "0 tokens en el PR; IA real cuando se activa.",
          "archetype": "Óptima",
          "effects": {
            "calidad": -2,
            "velocidad": 8,
            "recursos": 18,
            "reputacion": 0
          },
          "feedback": "Con el caché, Stagehand repite los pasos sin llamar a la IA. Lo que gasta tokens corre solo con RUN_STAGEHAND=1."
        }
      ]
    },
    {
      "id": "r6",
      "tag": "Nivel 3 · Evals del ChatBot",
      "title": "El ChatBot dice «reservado» cuando no lo está",
      "prompt": "Las pruebas del ChatBot usan mocks y pasan en verde. Pero con el modelo real, a veces responde «reserva confirmada» cuando el sistema la rechazó. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 30,
      "options": [
        {
          "label": "Crear evals con LiveEval que revisen la base de datos real",
          "tools": [
            "LiveEval"
          ],
          "text": "Probamos el modelo real contra el estado real.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 18,
            "velocidad": -6,
            "recursos": -6,
            "reputacion": 14
          },
          "feedback": "LiveEval prueba al modelo real y compara su respuesta con la base de datos: detecta cuando el ChatBot miente."
        },
        {
          "label": "Agregar más mocks con esa respuesta",
          "tools": [
            "xUnit",
            "Mocks"
          ],
          "text": "Cubrimos ese caso exacto en las unitarias.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 6,
            "velocidad": 10,
            "recursos": -4,
            "reputacion": -6
          },
          "feedback": "Cubre ese caso, pero los mocks responden lo que les programamos: nunca prueban al modelo real."
        },
        {
          "label": "Revisar a mano 20 conversaciones antes de cada entrega",
          "tools": [
            "Revisión humana"
          ],
          "text": "Una persona lee lo que responde el ChatBot.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 6,
            "velocidad": -18,
            "recursos": -8,
            "reputacion": 4
          },
          "feedback": "Encuentra el problema, pero es lento, cansado y no se repite solo en cada cambio."
        },
        {
          "label": "Dejarlo así: las pruebas pasan",
          "tools": [
            "Mocks"
          ],
          "text": "69 pruebas en verde, seguimos.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": 10,
            "recursos": 6,
            "reputacion": -26
          },
          "feedback": "El usuario cree que reservó y no es cierto. Las pruebas con mocks no ven al modelo real."
        }
      ]
    },
    {
      "id": "r7",
      "tag": "Nivel 3 · Secretos y la IA",
      "title": "Una prueba manda la contraseña a la IA",
      "prompt": "Una prueba con Stagehand escribe el usuario y la contraseña dentro del prompt que va a la IA en la nube. El autor dice que son cuentas de prueba. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 30,
      "options": [
        {
          "label": "Aceptarlo por ahora y arreglarlo después",
          "tools": [
            "Stagehand"
          ],
          "text": "Son cuentas de prueba, no pasa nada… ¿o sí?",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -10,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -26
          },
          "feedback": "Las claves quedan en los registros del proveedor de IA. Una cuenta de prueba filtrada sigue siendo una filtración."
        },
        {
          "label": "La IA encuentra el campo; la clave la escribe Playwright desde .env",
          "tools": [
            "Stagehand",
            "Playwright"
          ],
          "text": "La contraseña nunca sale hacia la IA.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 14,
            "velocidad": -6,
            "recursos": -2,
            "reputacion": 16
          },
          "feedback": "La IA solo ubica el campo. La clave se lee de .env o user-secrets y se escribe localmente, sin pasar por el prompt."
        },
        {
          "label": "Quitar el login de las pruebas E2E",
          "tools": [
            "Playwright"
          ],
          "text": "Sin login, no hay contraseña que filtrar.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -22,
            "velocidad": 8,
            "recursos": 6,
            "reputacion": -24
          },
          "feedback": "Elimina el riesgo, pero también la prueba de uno de los flujos más importantes del sistema."
        },
        {
          "label": "Detener el sprint y revisar todas las pruebas con IA",
          "tools": [
            "Revisión humana"
          ],
          "text": "Auditoría completa antes de seguir.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 18,
            "velocidad": -20,
            "recursos": -16,
            "reputacion": 20
          },
          "feedback": "Muy seguro, pero frena a todo el equipo por un problema que se arregla en una línea."
        }
      ]
    },
    {
      "id": "r8",
      "tag": "Nivel 3 · Performance Guards",
      "title": "Con 500 reservas la página tarda 4 segundos",
      "prompt": "Con pocos datos todo volaba, pero con 500 reservas la página tarda 4 segundos porque repite consultas a la base de datos. Ya casi salimos a producción. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 30,
      "options": [
        {
          "label": "Corregir la consulta y agregar un Performance Guard que cuente consultas en cada PR",
          "tools": [
            "Performance Guard"
          ],
          "text": "Arreglamos y evitamos que vuelva.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 16,
            "velocidad": -6,
            "recursos": 10,
            "reputacion": 6
          },
          "feedback": "Contar consultas SQL es determinista: si el problema vuelve, el PR se bloquea sin fallos al azar."
        },
        {
          "label": "Medir p50 y p95 con un Performance Measure antes de tocar nada",
          "tools": [
            "Performance Measure"
          ],
          "text": "Primero datos, luego cambios.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 14,
            "velocidad": -18,
            "recursos": -12,
            "reputacion": 18
          },
          "feedback": "Da buena evidencia, pero medir no arregla nada y retrasa la salida."
        },
        {
          "label": "Pagar un servidor más potente",
          "tools": [
            "Nube"
          ],
          "text": "Más CPU y RAM, problema resuelto hoy.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": -12,
            "velocidad": 14,
            "recursos": -26,
            "reputacion": 4
          },
          "feedback": "Esconde el problema y cuesta más cada mes. Con más datos, vuelve."
        },
        {
          "label": "Poner un límite de 50 ms en las pruebas de cada PR",
          "tools": [
            "CI"
          ],
          "text": "Si tarda más, la prueba falla.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -18,
            "velocidad": -16,
            "recursos": 8,
            "reputacion": -8
          },
          "feedback": "Los milisegundos cambian según la máquina: la prueba fallará al azar. Eso se mide aparte, no en cada PR."
        }
      ]
    },
    {
      "id": "r9",
      "tag": "Nivel 4 · Decisión de lanzamiento",
      "title": "Fallo en el ChatBot a horas de salir",
      "prompt": "Faltan horas para producción. Todo funciona, pero el ChatBot a veces intenta reservar fuera de horario (07:00 a 20:00). El backend lo rechaza al final. El cliente espera el lanzamiento hoy. ¿Qué hacemos?",
      "code": null,
      "timeLimit": 30,
      "options": [
        {
          "label": "Lanzar todo hoy y arreglar el ChatBot la próxima semana",
          "tools": [
            "Producción"
          ],
          "text": "Cumplimos la fecha.",
          "archetype": "Alto riesgo",
          "effects": {
            "calidad": -22,
            "velocidad": 14,
            "recursos": 4,
            "reputacion": -32
          },
          "feedback": "Los usuarios verán al ChatBot ofrecer reservas imposibles desde el primer día."
        },
        {
          "label": "Posponer el lanzamiento varios días",
          "tools": [
            "Revisión humana"
          ],
          "text": "Salimos cuando todo esté perfecto.",
          "archetype": "Riesgosa",
          "effects": {
            "calidad": 14,
            "velocidad": -24,
            "recursos": -12,
            "reputacion": 2
          },
          "feedback": "Más seguro, pero el cliente pierde días por un fallo que se puede corregir hoy."
        },
        {
          "label": "Lanzar hoy, pero con el ChatBot apagado",
          "tools": [
            "Producción"
          ],
          "text": "El sistema sale; el ChatBot espera.",
          "archetype": "Aceptable",
          "effects": {
            "calidad": 14,
            "velocidad": 12,
            "recursos": 4,
            "reputacion": -20
          },
          "feedback": "Salimos a tiempo, pero el cliente esperaba el ChatBot y se va con una mala impresión."
        },
        {
          "label": "Corregir la validación hoy y agregar un eval en LiveEval para ese caso",
          "tools": [
            "LiveEval",
            "Assert"
          ],
          "text": "Arreglamos y dejamos una prueba que lo vigile.",
          "archetype": "Óptima",
          "effects": {
            "calidad": 18,
            "velocidad": 8,
            "recursos": -8,
            "reputacion": 16
          },
          "feedback": "La regla 07:00–20:00 queda validada en código y LiveEval revisa que el ChatBot no la vuelva a romper."
        }
      ]
    }
  ]
};
