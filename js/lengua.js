// Gramática de cada idioma para los nombres de los compuestos: nombres de elementos, aniones y ácidos,
// y cómo se juntan («óxido de hierro(III)», «òxid d'alumini», «iron(III) oxide», «burdin(III) oxidoa»).
// Va después de datos.js y datos-ternarios.js y antes de los motores: cambia los nombres de DATOS
// al idioma activo (?lang=) y deja en LG las reglas que usan los motores.
(function (G) {
  'use strict';
  var D = G.DATOS;
  var lang = G.LANG_FORZADO || (G.i18n && G.i18n.lang) || 'es';
  function sinTildes(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  // Clase de terminación de cada oxoácido, sacada del nombre español (antes de traducirlo)
  D.ACIDOS.forEach(function (a) {
    a.suf = /^ácido hipo.*oso$/.test(a.n) ? 'hipo' : /oso$/.test(a.n) ? 'oso' : /^ácido per/.test(a.n) ? 'per' : 'ico';
  });

  // ---------- Diccionarios ----------
  // el: «Símbolo nombre/otra grafía»; an: nombre del anión monoatómico; ani: aniones de los ternarios
  // «clave nombre/otras ; sistemático ; antiguos (ámbar)»; ac: ácidos «fórmula nombre/otras ; antiguo».
  var LEX = {
    en: {
      el: 'H hydrogen|Li lithium|Na sodium|K potassium|Be beryllium|Mg magnesium|Ca calcium|Sr strontium|Ba barium|Al aluminium/aluminum|Zn zinc|Cd cadmium|Ag silver|Cu copper|Au gold|Fe iron|Co cobalt|Ni nickel|Pb lead|Sn tin|Hg mercury|Cr chromium|Mn manganese|Ti titanium|B boron|C carbon|Si silicon|N nitrogen|P phosphorus|As arsenic|O oxygen|S sulfur/sulphur|Se selenium|Te tellurium|F fluorine|Cl chlorine|Br bromine|I iodine',
      an: 'H hydride|B boride|C carbide|Si silicide|N nitride|P phosphide|As arsenide|O oxide|S sulfide/sulphide|Se selenide|Te telluride|F fluoride|Cl chloride|Br bromide|I iodide',
      per: 'peroxide',
      ani: 'OH hydroxide|S sulfide/sulphide|HS hydrogensulfide/hydrogen sulfide;;bisulfide|CO3 carbonate;trioxidocarbonate|HCO3 hydrogencarbonate/hydrogen carbonate;hydrogen(trioxidocarbonate);bicarbonate|NO2 nitrite;dioxidonitrate|NO3 nitrate;trioxidonitrate|SO3 sulfite/sulphite;trioxidosulfate|HSO3 hydrogensulfite/hydrogen sulfite;hydrogen(trioxidosulfate);bisulfite|SO4 sulfate/sulphate;tetraoxidosulfate|HSO4 hydrogensulfate/hydrogen sulfate;hydrogen(tetraoxidosulfate);bisulfate|PO4 phosphate;tetraoxidophosphate;orthophosphate|HPO4 hydrogenphosphate/hydrogen phosphate;hydrogen(tetraoxidophosphate);monohydrogen phosphate|H2PO4 dihydrogenphosphate/dihydrogen phosphate;dihydrogen(tetraoxidophosphate)|ClO hypochlorite;oxidochlorate|ClO2 chlorite;dioxidochlorate|ClO3 chlorate;trioxidochlorate|ClO4 perchlorate;tetraoxidochlorate|BrO hypobromite;oxidobromate|BrO2 bromite;dioxidobromate|BrO3 bromate;trioxidobromate|BrO4 perbromate;tetraoxidobromate|IO hypoiodite;oxidoiodate|IO2 iodite;dioxidoiodate|IO3 iodate;trioxidoiodate|IO4 periodate;tetraoxidoiodate',
      ac: 'H2CO3 carbonic acid|HNO2 nitrous acid|HNO3 nitric acid|H2SO3 sulfurous acid/sulphurous acid|H2SO4 sulfuric acid/sulphuric acid|H3PO4 phosphoric acid;orthophosphoric acid|HClO hypochlorous acid|HClO2 chlorous acid|HClO3 chloric acid|HClO4 perchloric acid|HBrO hypobromous acid|HBrO2 bromous acid|HBrO3 bromic acid|HBrO4 perbromic acid|HIO hypoiodous acid|HIO2 iodous acid|HIO3 iodic acid|HIO4 periodic acid',
      esp: 'H2O water;oxidane|NH3 ammonia;azane|PH3 ;phosphane|AsH3 ;arsane|CH4 methane|SiH4 ;silane|H2S ;sulfane|H2O2 hydrogen peroxide',
      viejo: 'PH3 phosphine|AsH3 arsine',
      aq: 'HF hydrofluoric acid|HCl hydrochloric acid|HBr hydrobromic acid|HI hydroiodic acid/hydriodic acid|H2S hydrosulfuric acid',
      hid: 'hydrogen', anh: 'anhydride', trad: /(ous|ic)$/, uro: '-ide',
      suf: { hipo: 'hypo…ous', oso: '…ous', ico: '…ic', per: 'per…ic' }, ato: '-ic → -ate · -ous → -ite'
    },
    ca: {
      el: "H hidrogen|Li liti|Na sodi|K potassi|Be beril·li/berili|Mg magnesi|Ca calci|Sr estronci|Ba bari|Al alumini|Zn zinc|Cd cadmi|Ag argent/plata|Cu coure|Au or|Fe ferro|Co cobalt|Ni níquel|Pb plom|Sn estany|Hg mercuri|Cr crom|Mn manganès|Ti titani|B bor|C carboni|Si silici|N nitrogen|P fòsfor|As arsènic|O oxigen|S sofre|Se seleni|Te tel·luri/teluri|F fluor|Cl clor|Br brom|I iode",
      an: 'H hidrur|B borur|C carbur|Si siliciur|N nitrur|P fosfur|As arseniur|O òxid|S sulfur|Se seleniur|Te tel·lurur/telurur|F fluorur|Cl clorur|Br bromur|I iodur',
      per: 'peròxid',
      ani: "OH hidròxid|S sulfur|HS hidrogensulfur;;bisulfur/sulfur àcid|CO3 carbonat;trioxidocarbonat|HCO3 hidrogencarbonat;hidrogen(trioxidocarbonat);bicarbonat/carbonat àcid|NO2 nitrit;dioxidonitrat|NO3 nitrat;trioxidonitrat|SO3 sulfit;trioxidosulfat|HSO3 hidrogensulfit;hidrogen(trioxidosulfat);bisulfit/sulfit àcid|SO4 sulfat;tetraoxidosulfat|HSO4 hidrogensulfat;hidrogen(tetraoxidosulfat);bisulfat/sulfat àcid|PO4 fosfat;tetraoxidofosfat;ortofosfat|HPO4 hidrogenfosfat;hidrogen(tetraoxidofosfat);fosfat monoàcid/fosfat àcid|H2PO4 dihidrogenfosfat;dihidrogen(tetraoxidofosfat);fosfat diàcid|ClO hipoclorit;oxidoclorat|ClO2 clorit;dioxidoclorat|ClO3 clorat;trioxidoclorat|ClO4 perclorat;tetraoxidoclorat|BrO hipobromit;oxidobromat|BrO2 bromit;dioxidobromat|BrO3 bromat;trioxidobromat|BrO4 perbromat;tetraoxidobromat|IO hipoiodit;oxidoiodat|IO2 iodit;dioxidoiodat|IO3 iodat;trioxidoiodat|IO4 periodat;tetraoxidoiodat",
      ac: 'H2CO3 àcid carbònic|HNO2 àcid nitrós|HNO3 àcid nítric|H2SO3 àcid sulfurós|H2SO4 àcid sulfúric|H3PO4 àcid fosfòric;àcid ortofosfòric|HClO àcid hipoclorós|HClO2 àcid clorós|HClO3 àcid clòric|HClO4 àcid perclòric|HBrO àcid hipobromós|HBrO2 àcid bromós|HBrO3 àcid bròmic|HBrO4 àcid perbròmic|HIO àcid hipoiodós|HIO2 àcid iodós|HIO3 àcid iòdic|HIO4 àcid periòdic',
      esp: 'H2O aigua;oxidà|NH3 amoníac;azà|PH3 ;fosfà|AsH3 ;arsà|CH4 metà|SiH4 ;silà|H2S ;sulfà|H2O2 aigua oxigenada',
      viejo: 'PH3 fosfina|AsH3 arsina',
      aq: 'HF àcid fluorhídric|HCl àcid clorhídric|HBr àcid bromhídric|HI àcid iodhídric|H2S àcid sulfhídric',
      hid: 'hidrogen', anh: 'anhidrid', trad: /(os|ic)$/, uro: '-ur',
      suf: { hipo: 'hipo…ós', oso: '…ós', ico: '…ic', per: 'per…ic' }, ato: '-ic → -at · -ós → -it'
    },
    gl: {
      el: 'H hidróxeno|Li litio|Na sodio|K potasio|Be berilio|Mg magnesio|Ca calcio|Sr estroncio|Ba bario|Al aluminio|Zn cinc/zinc|Cd cadmio|Ag prata|Cu cobre|Au ouro|Fe ferro|Co cobalto|Ni níquel|Pb chumbo|Sn estaño|Hg mercurio|Cr cromo|Mn manganeso|Ti titanio|B boro|C carbono|Si silicio|N nitróxeno|P fósforo|As arsénico|O osíxeno|S xofre|Se selenio|Te telurio|F flúor|Cl cloro|Br bromo|I iodo',
      an: 'H hidruro|B boruro|C carburo|Si siliciuro|N nitruro|P fosfuro|As arseniuro|O óxido|S sulfuro|Se seleniuro|Te telururo|F fluoruro|Cl cloruro|Br bromuro|I ioduro',
      per: 'peróxido',
      ani: 'OH hidróxido|S sulfuro|HS hidroxenosulfuro;;bisulfuro/sulfuro ácido|CO3 carbonato;trioxidocarbonato|HCO3 hidroxenocarbonato;hidroxeno(trioxidocarbonato);bicarbonato/carbonato ácido|NO2 nitrito;dioxidonitrato|NO3 nitrato;trioxidonitrato|SO3 sulfito;trioxidosulfato|HSO3 hidroxenosulfito;hidroxeno(trioxidosulfato);bisulfito/sulfito ácido|SO4 sulfato;tetraoxidosulfato|HSO4 hidroxenosulfato;hidroxeno(tetraoxidosulfato);bisulfato/sulfato ácido|PO4 fosfato;tetraoxidofosfato;ortofosfato|HPO4 hidroxenofosfato;hidroxeno(tetraoxidofosfato);fosfato monoácido/fosfato ácido|H2PO4 dihidroxenofosfato;dihidroxeno(tetraoxidofosfato);fosfato diácido|ClO hipoclorito;oxidoclorato|ClO2 clorito;dioxidoclorato|ClO3 clorato;trioxidoclorato|ClO4 perclorato;tetraoxidoclorato|BrO hipobromito;oxidobromato|BrO2 bromito;dioxidobromato|BrO3 bromato;trioxidobromato|BrO4 perbromato;tetraoxidobromato|IO hipoiodito;oxidoiodato|IO2 iodito;dioxidoiodato|IO3 iodato;trioxidoiodato|IO4 periodato;tetraoxidoiodato',
      ac: 'H2CO3 ácido carbónico|HNO2 ácido nitroso|HNO3 ácido nítrico|H2SO3 ácido sulfuroso|H2SO4 ácido sulfúrico|H3PO4 ácido fosfórico;ácido ortofosfórico|HClO ácido hipocloroso|HClO2 ácido cloroso|HClO3 ácido clórico|HClO4 ácido perclórico|HBrO ácido hipobromoso|HBrO2 ácido bromoso|HBrO3 ácido brómico|HBrO4 ácido perbrómico|HIO ácido hipoiodoso|HIO2 ácido iodoso|HIO3 ácido iódico|HIO4 ácido periódico',
      esp: 'H2O auga;oxidano|NH3 amoníaco/amoniaco;azano|PH3 ;fosfano|AsH3 ;arsano|CH4 metano|SiH4 ;silano|H2S ;sulfano|H2O2 auga osixenada',
      viejo: 'PH3 fosfina|AsH3 arsina',
      aq: 'HF ácido fluorhídrico|HCl ácido clorhídrico|HBr ácido bromhídrico|HI ácido iodhídrico|H2S ácido sulfhídrico',
      hid: 'hidroxeno', anh: 'anhidrido', trad: /(oso|ico)$/, uro: '-uro',
      suf: { hipo: 'hipo…oso', oso: '…oso', ico: '…ico', per: 'per…ico' }, ato: '-ico → -ato · -oso → -ito'
    },
    pt: {
      el: 'H hidrogênio/hidrogénio|Li lítio|Na sódio|K potássio|Be berílio|Mg magnésio|Ca cálcio|Sr estrôncio|Ba bário|Al alumínio|Zn zinco|Cd cádmio|Ag prata|Cu cobre|Au ouro|Fe ferro|Co cobalto|Ni níquel|Pb chumbo|Sn estanho|Hg mercúrio|Cr cromo|Mn manganês|Ti titânio|B boro|C carbono|Si silício|N nitrogênio/nitrogénio|P fósforo|As arsênio/arsénio|O oxigênio/oxigénio|S enxofre|Se selênio/selénio|Te telúrio|F flúor|Cl cloro|Br bromo|I iodo',
      an: 'H hidreto|B boreto|C carbeto/carboneto|Si siliceto|N nitreto|P fosfeto|As arseneto|O óxido|S sulfeto|Se seleneto|Te telureto|F fluoreto|Cl cloreto|Br brometo|I iodeto',
      per: 'peróxido',
      ani: 'OH hidróxido|S sulfeto|HS hidrogenossulfeto/hidrogenosulfeto;;bissulfeto/sulfeto ácido|CO3 carbonato;trioxidocarbonato|HCO3 hidrogenocarbonato;hidrogeno(trioxidocarbonato);bicarbonato/carbonato ácido|NO2 nitrito;dioxidonitrato|NO3 nitrato;trioxidonitrato|SO3 sulfito;trioxidossulfato/trioxidosulfato|HSO3 hidrogenossulfito/hidrogenosulfito;hidrogeno(trioxidossulfato);bissulfito/sulfito ácido|SO4 sulfato;tetraoxidossulfato/tetraoxidosulfato|HSO4 hidrogenossulfato/hidrogenosulfato;hidrogeno(tetraoxidossulfato);bissulfato/sulfato ácido|PO4 fosfato;tetraoxidofosfato;ortofosfato|HPO4 hidrogenofosfato;hidrogeno(tetraoxidofosfato);fosfato monoácido/fosfato ácido|H2PO4 di-hidrogenofosfato/dihidrogenofosfato;di-hidrogeno(tetraoxidofosfato);fosfato diácido|ClO hipoclorito;oxidoclorato|ClO2 clorito;dioxidoclorato|ClO3 clorato;trioxidoclorato|ClO4 perclorato;tetraoxidoclorato|BrO hipobromito;oxidobromato|BrO2 bromito;dioxidobromato|BrO3 bromato;trioxidobromato|BrO4 perbromato;tetraoxidobromato|IO hipoiodito;oxidoiodato|IO2 iodito;dioxidoiodato|IO3 iodato;trioxidoiodato|IO4 periodato;tetraoxidoiodato',
      ac: 'H2CO3 ácido carbônico/ácido carbónico|HNO2 ácido nitroso|HNO3 ácido nítrico|H2SO3 ácido sulfuroso|H2SO4 ácido sulfúrico|H3PO4 ácido fosfórico;ácido ortofosfórico|HClO ácido hipocloroso|HClO2 ácido cloroso|HClO3 ácido clórico|HClO4 ácido perclórico|HBrO ácido hipobromoso|HBrO2 ácido bromoso|HBrO3 ácido brômico/ácido brómico|HBrO4 ácido perbrômico/ácido perbrómico|HIO ácido hipoiodoso|HIO2 ácido iodoso|HIO3 ácido iódico|HIO4 ácido periódico',
      esp: 'H2O água;oxidano|NH3 amônia/amoníaco/amoníaco;azano|PH3 ;fosfano|AsH3 ;arsano|CH4 metano|SiH4 ;silano|H2S ;sulfano|H2O2 água oxigenada',
      viejo: 'PH3 fosfina|AsH3 arsina',
      aq: 'HF ácido fluorídrico|HCl ácido clorídrico|HBr ácido bromídrico|HI ácido iodídrico|H2S ácido sulfídrico',
      hid: 'hidrogeno', anh: 'anidrido', trad: /(oso|ico)$/, uro: '-eto',
      suf: { hipo: 'hipo…oso', oso: '…oso', ico: '…ico', per: 'per…ico' }, ato: '-ico → -ato · -oso → -ito'
    },
    eu: {
      // Forma de los nombres compuestos (sin el artículo -a): «burdin(III) oxidoa», «zilar nitratoa»
      el: 'H hidrogeno|Li litio|Na sodio|K potasio|Be berilio|Mg magnesio|Ca kaltzio|Sr estrontzio|Ba bario|Al aluminio|Zn zink/zinka|Cd kadmio|Ag zilar/zilarra|Cu kobre/kobrea|Au urre/urrea|Fe burdin/burdina|Co kobalto|Ni nikel/nikela|Pb berun/beruna|Sn eztainu/eztainua|Hg merkurio|Cr kromo|Mn manganeso|Ti titanio|B boro|C karbono|Si silizio|N nitrogeno|P fosforo|As artseniko|O oxigeno|S sufre/sufrea|Se selenio|Te teluro/telurio|F fluor|Cl kloro|Br bromo|I iodo',
      an: 'H hidruro|B boruro|C karburo|Si siliziuro|N nitruro|P fosfuro|As artseniuro|O oxido|S sulfuro|Se seleniuro|Te telururo|F fluoruro|Cl kloruro|Br bromuro|I ioduro',
      per: 'peroxido',
      ani: 'OH hidroxido|S sulfuro|HS hidrogenosulfuro;;bisulfuro|CO3 karbonato;trioxidokarbonato|HCO3 hidrogenokarbonato;hidrogeno(trioxidokarbonato);bikarbonato|NO2 nitrito;dioxidonitrato|NO3 nitrato;trioxidonitrato|SO3 sulfito;trioxidosulfato|HSO3 hidrogenosulfito;hidrogeno(trioxidosulfato);bisulfito|SO4 sulfato;tetraoxidosulfato|HSO4 hidrogenosulfato;hidrogeno(tetraoxidosulfato);bisulfato|PO4 fosfato;tetraoxidofosfato;ortofosfato|HPO4 hidrogenofosfato;hidrogeno(tetraoxidofosfato)|H2PO4 dihidrogenofosfato;dihidrogeno(tetraoxidofosfato)|ClO hipoklorito;oxidoklorato|ClO2 klorito;dioxidoklorato|ClO3 klorato;trioxidoklorato|ClO4 perklorato;tetraoxidoklorato|BrO hipobromito;oxidobromato|BrO2 bromito;dioxidobromato|BrO3 bromato;trioxidobromato|BrO4 perbromato;tetraoxidobromato|IO hipoiodito;oxidoiodato|IO2 iodito;dioxidoiodato|IO3 iodato;trioxidoiodato|IO4 periodato;tetraoxidoiodato',
      ac: 'H2CO3 azido karbonikoa|HNO2 azido nitrosoa|HNO3 azido nitrikoa|H2SO3 azido sulfurosoa|H2SO4 azido sulfurikoa|H3PO4 azido fosforikoa;azido ortofosforikoa|HClO azido hipoklorosoa|HClO2 azido klorosoa|HClO3 azido klorikoa|HClO4 azido perklorikoa|HBrO azido hipobromosoa|HBrO2 azido bromosoa|HBrO3 azido bromikoa|HBrO4 azido perbromikoa|HIO azido hipoiodosoa|HIO2 azido iodosoa|HIO3 azido iodikoa|HIO4 azido periodikoa',
      esp: 'H2O ura;oxidanoa|NH3 amoniakoa;azanoa|PH3 ;fosfanoa|AsH3 ;arsanoa|CH4 metanoa|SiH4 ;silanoa|H2S ;sulfanoa|H2O2 ur oxigenatua',
      viejo: 'PH3 fosfina|AsH3 arsina',
      aq: 'HF azido fluorhidrikoa|HCl azido klorhidrikoa|HBr azido bromhidrikoa|HI azido iodhidrikoa|H2S azido sulfhidrikoa',
      hid: 'hidrogeno', anh: 'anhidrido', trad: /(oso|iko)a?$/, uro: '-uro',
      suf: { hipo: 'hipo…oso', oso: '…oso', ico: '…iko', per: 'per…iko' }, ato: '-iko → -ato · -oso → -ito'
    }
  };
  LEX.va = JSON.parse(JSON.stringify(LEX.ca, function (k, v) { return v instanceof RegExp ? '__re' : v; }));
  LEX.va.trad = LEX.ca.trad;
  LEX.va.el = LEX.ca.el.replace('Mn manganès', 'Mn manganés/manganès');

  // ---------- Reglas comunes ----------
  var PREF = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
  // Une un prefijo numérico con la palabra: «monóxido» (se pierde la o), «di-hidreto» (portugués, guion ante h)
  function unir(pref, palabra) {
    if (!pref) return palabra;
    if (pref === 'mono' && /^[oóò]/.test(palabra)) return 'mon' + palabra;
    if (lang === 'pt' && /^h/.test(palabra)) return pref + '-' + palabra;
    return pref + palabra;
  }
  // Ante vocal se apostrofa («d'alumini», «l'òxid»), pero no ante i, u semiconsonantes («de iode», «el iode»)
  var VOCAL = /^(h?[aeoàèéíòóú]|h?[iu](?![aeiouàèéíòóú]))/i;
  var R = {
    es: {
      sal: function (an, cat) { return an + ' de ' + cat; },
      // Parte un nombre (en minúsculas y sin tildes) en anión y catión; null si no tiene esa forma
      partir: function (s) { var k = s.lastIndexOf(' de '); return k < 0 ? null : { pa: s.slice(0, k), pc: s.slice(k + 4) }; },
      esAcido: /^acido /, hid: 'hidrogeno', anh: 'anhidrido', trad: /(oso|ico)$/, uro: '-uro', de: 'de',
      suf: { hipo: 'hipo…oso', oso: '…oso', ico: '…ico', per: 'per…ico' }, ato: '-ico → -ato · -oso → -ito'
    },
    ca: {
      sal: function (an, cat) { return an + (VOCAL.test(cat) ? " d'" : ' de ') + cat; },
      partir: function (s) {
        var m = /^(.*) d(?:e |')(\S+)$/.exec(s);
        return m ? { pa: m[1], pc: m[2], apos: / d'/.test(s.slice(m[1].length, m[1].length + 3)) } : null;
      },
      esAcido: /^acid /, de: 'de'
    },
    gl: { esAcido: /^acido /, de: 'de' },
    pt: { esAcido: /^acido /, de: 'de' },
    en: {
      sal: function (an, cat) { return cat + ' ' + an; },
      partir: function (s) { var k = s.indexOf(' '); return k < 0 ? null : { pa: s.slice(k + 1), pc: s.slice(0, k) }; },
      esAcido: / acid$/, de: ''
    },
    eu: {
      // El artículo -a va al final de la palabra, dentro del paréntesis si lo hay: «zilar nitratoa», «kaltzio bis(kloratoa)»
      sal: function (an, cat) { return cat + ' ' + an.replace(/([^)\]])([)\]]*)$/, '$1a$2'); },
      partir: function (s) {
        var k = s.indexOf(' '); if (k < 0) return null;
        var pa = s.slice(k + 1);
        var mp = /oa([)\]]+)$/.exec(pa);
        if (mp) return { pa: pa.slice(0, -mp[0].length) + 'o' + mp[1], pc: s.slice(0, k) };
        var sinA = /oa$/.test(pa) || /\)a$/.test(pa);
        return { pa: sinA ? pa.slice(0, -1) : pa, pc: s.slice(0, k), sinArticulo: !sinA };
      },
      esAcido: /^azido /, de: ''
    }
  };
  R.va = R.ca;
  ['gl', 'pt'].forEach(function (l) { R[l].sal = R.es.sal; R[l].partir = R.es.partir; });

  var LG = { lang: lang, PREF: PREF, unir: unir, sinTildes: sinTildes };
  // Ligandos de la nomenclatura de adición: «dihidroxidodioxidoazufre», «dihydroxidodioxidosulfur»
  LG.hidroxido = lang === 'en' ? 'hydroxido' : 'hidroxido';
  LG.oxido = 'oxido';
  // En euskera el nombre de una sustancia lleva el artículo -a al final: «dihidroxidodioxidosufrea»
  LG.articulo = lang === 'eu' ? 'a' : '';
  var regla = R[lang] || R.es;
  LG.sal = regla.sal || R.es.sal;
  LG.partir = regla.partir || R.es.partir;
  LG.esAcido = regla.esAcido;
  var lx = LEX[lang];
  ['hid', 'anh', 'trad', 'uro', 'suf', 'ato'].forEach(function (k) { LG[k] = lx ? lx[k] : R.es[k]; });
  // Las piezas de «Ver por qué» en el orden en que se leen: anión primero en español, catión primero en inglés y euskera
  LG.leeOrden = function (an, cat) {
    if (lang === 'en' || lang === 'eu') return [cat, lang === 'eu' ? an + 'a' : an];
    var d = lang === 'ca' || lang === 'va' ? (VOCAL.test(cat.t) ? "d'" : 'de ') : 'de ';
    return [an, { t: d + cat.t, sig: cat.sig }];
  };
  // Textos en el idioma activo; en gallego, portugués y catalán se contraen «de o», «de el»…
  var CONTRAE = {
    ca: [[/\b([Ee])l (<b>)?(?=h?[aeoàèéíòóú]|h?[iu](?![aeiouàèéíòóú]))/g, function (m, e, b) { return (e === 'E' ? "L'" : "l'") + (b || ''); }],
      [/\b([Dd])e el /g, '$1el '], [/\b([Aa]) el /g, '$1l '], [/\b([Pp])er el /g, '$1el '],
      [/\b([Dd])e (<b>)?(?=h?[aeoàèéíòóú]|h?[iu](?![aeiouàèéíòóú]))/g, function (m, d, b) { return d + "'" + (b || ''); }]],
    gl: [[/\b([Oo]) prata\b/g, function (m, o) { return o === 'O' ? 'A prata' : 'a prata'; }], [/\b([Dd])e o /g, '$1o '], [/\b([Dd])e a /g, '$1a '], [/\b([Ee])n o /g, function (m, e) { return e === 'E' ? 'No ' : 'no '; }], [/\b([Ee])n a /g, function (m, e) { return e === 'E' ? 'Na ' : 'na '; }], [/\b([Aa]) o /g, '$1o '], [/\b([Cc])on o /g, '$1o '], [/\b([Cc])on a /g, '$1oa '], [/\b([Pp])or o /g, '$1olo '], [/\b([Pp])or a /g, '$1ola ']],
    pt: [[/\b([Oo]) prata\b/g, function (m, o) { return o === 'O' ? 'A prata' : 'a prata'; }], [/\b([Dd])e o /g, '$1o '], [/\b([Dd])e a /g, '$1a '], [/\b([Ee])m o /g, function (m, e) { return e === 'E' ? 'No ' : 'no '; }], [/\b([Ee])m a /g, function (m, e) { return e === 'E' ? 'Na ' : 'na '; }], [/\b([Aa]) o /g, '$1o '], [/\b([Pp])or o /g, '$1elo '], [/\b([Pp])or a /g, '$1ela ']]
  };
  CONTRAE.va = CONTRAE.ca;
  function rellenar(s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : String(s); }
  LG.t = function (clave, v) {
    var s = G.i18n && G.i18n.t ? G.i18n.t(clave, v) : rellenar(clave, v);
    (CONTRAE[lang] || []).forEach(function (r) { s = s.replace(r[0], r[1]); });
    // Si la frase española empieza en mayúscula, la traducida también («gold(III) is…» → «Gold(III) is…»)
    if (lang !== 'es' && /^[A-ZÁÉÍÓÚÑ¿¡]/.test(clave)) s = s.replace(/^((?:<[^>]+>|[«“"¿¡(])*)([a-zàèéíòóúç])/, function (m, a, b) { return a + b.toUpperCase(); });
    return s;
  };
  // Nombre de un anión escrito solo, como rótulo («sulfato»; en euskera con artículo: «sulfatoa»)
  LG.solo = function (an) { return lang === 'eu' ? an + 'a' : an; };
  // Artículo + nombre del elemento, para las frases de los otros idiomas
  var FEM = { gl: { Ag: 1 }, pt: { Ag: 1 } };
  LG.art = function (sim) {
    var n = D.ELEMENTOS[sim] ? D.ELEMENTOS[sim].n : sim;
    if (lang === 'ca' || lang === 'va') return (VOCAL.test(n) ? "l'" : 'el ') + n;
    if (lang === 'gl' || lang === 'pt') return (FEM[lang][sim] ? 'a ' : 'o ') + n;
    if (lang === 'es') return 'el ' + n;
    return n;
  };
  // Variables de un elemento para las plantillas: nombre, con artículo y símbolo
  LG.v = function (sim, extra) {
    var o = { el: D.ELEMENTOS[sim] ? D.ELEMENTOS[sim].n : sim, lel: LG.art(sim), s: sim };
    o.Lel = o.lel.charAt(0).toUpperCase() + o.lel.slice(1);
    for (var k in extra) o[k] = extra[k];
    return o;
  };
  LG.msg = function (x) {
    if (x.viejo) return LG.t('Es el nombre antiguo. Ahora se llama <b>{n}</b>.', { n: x.viejo });
    if (x.aq) {
      var f = x.f, an = f.replace(/^H\d?/, '');
      return LG.t('Ese es el nombre de su disolución en agua, {f}(aq). El gas es el <b>{n}</b>.', { f: f.replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }), n: LG.sal(D.ELEMENTOS[an].an, D.ELEMENTOS.H.n) });
    }
    return x.msg || '';
  };
  // Los nombres especiales y los ácidos antiguos del español se marcan igual que los de los otros idiomas
  D.NOMBRES_ESPECIALES.forEach(function (e) {
    if (/antiguo/.test(e.msg || '')) e.viejo = /<b>(.*)<\/b>/.exec(e.msg)[1];
    if (/disolución/.test(e.msg || '')) e.aq = 1;
  });
  D.ACIDOS.forEach(function (a) { (a.amb || []).forEach(function (x) { if (/antiguo/.test(x.msg || '')) x.viejo = /<b>(.*)<\/b>/.exec(x.msg)[1]; }); });
  G.LG = LG;
  if (!lx) return;

  // ---------- Pasar DATOS al idioma ----------
  function lista(txt) { return txt.split('|').map(function (x) { var k = x.indexOf(' '); return [x.slice(0, k), x.slice(k + 1)]; }); }
  function grafias(t) { return t.split('/').map(function (x) { return x.trim(); }).filter(Boolean); }
  var E = D.ELEMENTOS;
  lista(lx.el).forEach(function (p) { var g = grafias(p[1]); if (E[p[0]]) { E[p[0]].n = g[0]; E[p[0]].alt = g.slice(1); } });
  lista(lx.an).forEach(function (p) { var g = grafias(p[1]); if (E[p[0]]) { E[p[0]].an = g[0]; E[p[0]].anAlt = g.slice(1); } });
  LG.peroxido = lx.per;

  lista(lx.ani).forEach(function (p) {
    var a = D.ANIONES[p[0]]; if (!a) return;
    var c = p[1].split(';'), g = grafias(c[0]);
    a.n = g[0]; a.alt = g.slice(1);
    if (c[1]) { var s = grafias(c[1]); a.sis = s[0]; a.sisAlt = s.slice(1); } else delete a.sis;
    a.amb = c[2] ? grafias(c[2]) : [];
  });
  var acidos = {}; lista(lx.ac).forEach(function (p) { acidos[p[0]] = p[1].split(';'); });
  D.ACIDOS.forEach(function (a) {
    var c = acidos[a.f]; if (!c) return;
    var g = grafias(c[0]); a.n = g[0]; a.alt = g.slice(1);
    a.amb = c[1] ? grafias(c[1]).map(function (n) { return { n: n, viejo: a.n }; }) : null;
    if (!a.amb) delete a.amb;
  });

  // Nombres especiales: comunes, de hidruro progenitor, antiguos y de disoluciones
  var ESP = [];
  lista(lx.esp).forEach(function (p) {
    var c = p[1].split(';');
    if (c[0]) { var g = grafias(c[0]); ESP.push({ nom: g[0], alt: g.slice(1), f: p[0], e: 'ok', tipo: 'común' }); }
    if (c[1]) grafias(c[1]).forEach(function (n) { ESP.push({ nom: n, f: p[0], e: 'ok', tipo: 'progenitor' }); });
  });
  var prog = {}; ESP.forEach(function (x) { if (x.tipo === 'progenitor') prog[x.f] = x.nom; });
  lista(lx.viejo).forEach(function (p) { ESP.push({ nom: p[1], f: p[0], e: 'amb', viejo: prog[p[0]] }); });
  lista(lx.aq).forEach(function (p) {
    var g = grafias(p[1]);
    ESP.push({ nom: g[0], alt: g.slice(1), f: p[0], e: 'amb', aq: 1 });
  });
  D.NOMBRES_ESPECIALES = ESP;
})(typeof window !== 'undefined' ? window : globalThis);
