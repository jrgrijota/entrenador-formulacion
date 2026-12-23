# Entrenador de formulación

Herramienta para practicar la formulación y la nomenclatura inorgánica de 3.º y 4.º ESO, con las recomendaciones de la IUPAC de 2005. Sin cuentas: el progreso se guarda solo en el navegador.

## Fase 1: compuestos binarios

- **Familias:** óxidos, peróxidos, hidruros metálicos, hidrógeno con no metales, sales binarias y binarios de no metales (140 compuestos reales).
- **Modos:** Practicar (con pista, solución y repaso de lo fallado), Reto (10 preguntas cronometradas) y Clase (proyector, de 2 a 6 equipos, cuenta atrás de 30 s, respuesta tapada hasta destapar).
- **Corrección:** verde (correcto), ámbar (vale con la norma antigua: Cl₂O₇, «heptaóxido de dicloro», «fosfina»…; el profe puede pasarlo a verde en Ajustes) y rojo con un diagnóstico solo cuando es seguro.
- **Ver por qué:** piezas de carga (catión con salientes, anión con huecos) que encajan cuando las cargas suman cero, y lectura de los prefijos. Se abre solo al segundo fallo seguido.
- **Teclado propio** en pantallas táctiles, con los elementos de las familias marcadas y la tabla periódica entera.

## Fase 2: compuestos ternarios (4.º ESO)

- **Familias:** hidróxidos (20), oxoácidos de lista cerrada (16: C, N, S, P, Cl, Br, I), oxisales (104) y sales ácidas (20, con NaHS). 160 compuestos reales.
- **Nombres:** tradicional admitida y nomenclatura de hidrógeno en los oxoácidos; Stock y prefijos (bis-, tris-) en las sales. En las sales la nomenclatura de hidrógeno se acepta. En ámbar: «bicarbonato», «sulfato ácido», «ácido ortofosfórico», la sistemática antigua («tetraoxosulfato(VI) de hidrógeno») y paréntesis que sobran, como K(OH).
- **Diagnósticos:** faltan paréntesis (CaOH₂), grupo repartido (CaH₂C₂O₆), anión equivocado (-ito/-ato, H que quedan), otro número de oxidación, la fórmula del ácido en lugar de la sal, otro oxoácido.
- **Ver por qué:** escalera del ácido al anión (cada H⁺ que sale deja una carga −), piezas poliatómicas con borde discontinuo y paréntesis con su número; en los oxoácidos, la escalera de números de oxidación del no metal.
- **Elementos que pueden salir:** tabla periódica en Ajustes (H y O siempre), con recuento por familia, aviso si una familia se queda corta y aniones resultantes.
- **Hoja imprimible:** 10-30 ejercicios (20 por defecto), modelos A y B emparejados por familia y anión, soluciones aparte con otras formas y la antigua, código de 4 letras que la reproduce.

## Enlaces con parámetros

- `?familias=oxidos,sales&sentido=formular|nombrar|ambos&antigua=1`
- `?modo=reto`, `?modo=clase` o `?modo=hoja&codigo=K7M2&n=20` (también `ab=0`, `sol=0`, `otras=0`)
- `?el=Na,K,Ca,Fe,Cu,C,N,S,P,Cl` limita los elementos (H y O van siempre)
- `?ej=Fe2O3&tipo=prefijos|stock` empieza por un compuesto concreto.

Familias: `hidroxidos`, `oxoacidos`, `oxisales`, `salesAcidas`, `oxidos`, `peroxidos`, `hidrurosM`, `hidrogenoNM`, `sales`, `noMetales`.

## Archivos

- `js/datos.js`: elementos, familias, compuestos y nombres especiales.
- `js/motor.js`: lee fórmulas y nombres, genera los nombres válidos y corrige.
- `js/datos-ternarios.js` y `js/motor-ternarios.js`: aniones, oxoácidos, ternarios y su motor (fórmulas con paréntesis).
- `js/piezas.js`: dibujo de las piezas de carga (también iones de varios átomos).
- `js/app.js`: interfaz. `js/hoja.js`: hoja imprimible.
- `herramientas/probar-motor.js`: comprueba que cada nombre generado vuelve a su fórmula (`node herramientas/probar-motor.js -v`).
- `herramientas/probar-ternarios.js`: lo mismo para los ternarios, con casos de diagnóstico.
- `herramientas/capturas-fase2.mjs`: prueba de la fase 2 en escritorio y móvil.
- `herramientas/capturas.mjs`: prueba en escritorio y móvil con capturas (necesita un servidor local en el puerto 8765).

Letra Fredoka (SIL Open Font License).

## Formato de SimulaCiencia

- `css/simulaciencia.css` y `js/simulaciencia.js`: lo común con SimulaCiencia (cuatro temas en Ajustes, cabecera, ayuda «?», enlace para clase 🔗, sello en vertical). Son iguales en los dos entrenadores (inorgánica y orgánica): si se cambian, se copian a los dos. Estadísticas sin cookies (GoatCounter) cargadas del almacén común (`simulacion-comun/v1/estadisticas.js`), igual que en las simulaciones.
- `app/` y `sw.js`: el entrenador se puede instalar como aplicación. Un manifiesto por idioma (`app/manifiesto-<lang>.webmanifest`, el `index.html` elige el de `?lang=`) y los iconos. `sw.js` guarda una copia para usarlo sin conexión (primero la red, luego la copia): si se añade o se quita un archivo, se cambia su lista `ARCHIVOS` y se sube la versión de `CACHE`. «Instalar en este dispositivo» aparece en Ajustes (código en `js/simulaciencia.js`).

Tema por enlace: `?tema=oscuro|claro|simulaciencia|contraste`. Licencias: código MIT (`LICENSE`), contenido CC BY-SA 4.0 (`LICENSE-CONTENT.md`).

## Idiomas

Español (por defecto), inglés, catalán, valenciano, euskera, gallego y portugués de Brasil, con `?lang=en|ca|va|eu|gl|pt` (lo mismo que las simulaciones de SimulaCiencia).

- `i18n.js`: el de las simulaciones, cargado del almacén común (`https://simulaciencia.es/simulacion-comun/v1/i18n.js`). Los textos de la interfaz se escriben en español y `js/i18n-xx.js` da su traducción (clave = texto en español).
- `js/lengua.js`: la gramática de cada idioma para los nombres de los compuestos: nombres de elementos, aniones y ácidos, orden de las palabras («óxido de hierro(III)», «iron(III) oxide», «burdina(III) oxidoa»), artículos y contracciones («òxid de plom», «d'alumini»). El motor sigue trabajando por dentro como en español: los nombres que escribe el alumnado se leen en su idioma y también se aceptan las otras grafías válidas.
- Prueba: `node herramientas/probar-motor.js` y `node herramientas/probar-ternarios.js` (español). Los 482 nombres del banco se generan y se vuelven a leer bien en los siete idiomas.
