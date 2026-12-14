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

## Orgánica (`organica.html`)

Pieza aparte, con el mismo aspecto y un selector en la cabecera para pasar de una a otra. Nomenclatura según las recomendaciones de la IUPAC de 2013.

- **Familias:** alcanos, alquenos, alquinos, alcoholes, aldehídos, cetonas, ácidos, halogenuros, éteres, ésteres, aminas, amidas, nitrilos, ciclos (del ciclopropano al ciclohexano, con ramas, –OH, =O o un doble enlace), bencenos y compuestos con dos grupos funcionales. No hay cursos: cada familia tiene su casilla, con atajos «Básicas» y «Todas», y se pueden quitar las ramificaciones. 677 moléculas revisadas.
- **Formular:** un constructor de piezas («Modelo para contar enlaces»). Los H se ponen solos, las ramas son carbonos de verdad, hay piezas de puente (–O–, –NH–) y de ciclo (de 3 a 6 carbonos y benceno) y la fórmula semidesarrollada se escribe en vivo. Un átomo con enlaces de más se marca en rojo al momento, sin esperar a comprobar y sin quitar racha.
- **Nombrar:** estructura semidesarrollada (con «Fórmulas esquemáticas al nombrar» alterna con la esquemática), a veces dibujada con la cadena principal doblada.
- **Corrección:** se comparan moléculas, no textos. Verde (también los nombres tradicionales que la IUPAC admite: acetona, tolueno…), ámbar (norma antigua: «3-metil-2-butanol», «butanona»; el profe puede pasarlo a verde en Ajustes) y rojo con diagnóstico cuando es seguro (cadena principal, numeración, orden alfabético, otra molécula).
- **Ver por qué:** dos montajes (lo tuyo en rojo, la cadena principal en dorado y numerada), tres pasos y tres vistas: semidesarrollada, esquemática y 3D que se puede girar.
- **No salen** moléculas en las que la regla de cadena de 2013 y la antigua dan nombres distintos.
- **Modos:** Practicar, Reto y Clase, como en la parte de inorgánica.
- **Hoja:** hoja A4 para imprimir o guardar en PDF, en blanco y negro, con las familias marcadas. De 10 a 30 ejercicios (mitad formular, mitad nombrar), modelos A y B con las mismas familias en el mismo orden y moléculas distintas, soluciones aparte (con otras formas válidas y la norma antigua) y un código de 4 letras que reproduce la hoja.

Enlaces: `?familias=alcoholes,cetonas` (o `familias=todas`) `&sentido=formular|nombrar|ambos&esq=1&antigua=1&h=0&ramas=0`, `?modo=reto|clase`, `?modo=hoja&codigo=K7M2&n=20&ab=0&sol=0&otras=0`, `?ej=3-metilbutan-2-ol` (nombre exacto del banco), `&vista=esq`, `&trampa=1`.

Familias: `alcanos`, `alquenos`, `alquinos`, `alcoholes`, `aldehidos`, `cetonas`, `acidos`, `halogenuros`, `eteres`, `esteres`, `aminas`, `amidas`, `nitrilos`, `ciclos`, `bencenos`, `dos`.

Archivos:

- `js/org-quimica.js`: moléculas como grafos; pone nombre a una molécula, lee un nombre y lo convierte en molécula, compara y corrige.
- `js/org-datos.js`: el banco, generado con `herramientas/gen-organica.js` (lista revisada a mano; cada nombre se lee y se vuelve a nombrar) y `herramientas/geo3d.py` (forma 3D con RDKit).
- `js/org-dibujo.js`: constructor, estructuras semidesarrollada y esquemática y visor 3D.
- `js/org-app.js`: interfaz. `js/org-hoja.js`: hoja imprimible. `js/rama.js`: selector Inorgánica / Orgánica.
- `herramientas/probar-organica.js`: pruebas del motor (`node herramientas/probar-organica.js`).
- `herramientas/capturas-organica.mjs`: prueba en escritorio y móvil con capturas.

Letra Fredoka (SIL Open Font License).
