# Entrenador de formulación

Herramienta para practicar la formulación y la nomenclatura de compuestos binarios (3.º ESO), con las recomendaciones de la IUPAC de 2005. Sin cuentas: el progreso se guarda solo en el navegador.

## Fase 1: compuestos binarios

- **Familias:** óxidos, peróxidos, hidruros metálicos, hidrógeno con no metales, sales binarias y binarios de no metales (140 compuestos reales).
- **Modos:** Practicar (con pista, solución y repaso de lo fallado), Reto (10 preguntas cronometradas) y Clase (proyector, de 2 a 6 equipos, cuenta atrás de 30 s, respuesta tapada hasta destapar).
- **Corrección:** verde (correcto), ámbar (vale con la norma antigua: Cl₂O₇, «heptaóxido de dicloro», «fosfina»…; el profe puede pasarlo a verde en Ajustes) y rojo con un diagnóstico solo cuando es seguro.
- **Ver por qué:** piezas de carga (catión con salientes, anión con huecos) que encajan cuando las cargas suman cero, y lectura de los prefijos. Se abre solo al segundo fallo seguido.
- **Teclado propio** en pantallas táctiles, con los elementos de las familias marcadas y la tabla periódica entera.

## Enlaces con parámetros

- `?familias=oxidos,sales&sentido=formular|nombrar|ambos&antigua=1`
- `?modo=reto` o `?modo=clase`
- `?ej=Fe2O3&tipo=prefijos|stock` empieza por un compuesto concreto.

Familias: `oxidos`, `peroxidos`, `hidrurosM`, `hidrogenoNM`, `sales`, `noMetales`.

## Archivos

- `js/datos.js`: elementos, familias, compuestos y nombres especiales.
- `js/motor.js`: lee fórmulas y nombres, genera los nombres válidos y corrige.
- `js/piezas.js`: dibujo de las piezas de carga.
- `js/app.js`: interfaz.
- `herramientas/probar-motor.js`: comprueba que cada nombre generado vuelve a su fórmula (`node herramientas/probar-motor.js -v`).
- `herramientas/capturas.mjs`: prueba en escritorio y móvil con capturas (necesita un servidor local en el puerto 8765).

Letra Fredoka (SIL Open Font License).
