# CalculaNómina.es

Calculadora gratuita de salario neto en España para el ejercicio 2026: IRPF estatal y
autonómico, cotizaciones a la Seguridad Social, mínimos personales y familiares y
retribución en especie. Sitio estático, sin backend: el cálculo se ejecuta íntegramente
en el navegador del visitante.

---

## ⚠️ Antes de volver a solicitar la revisión de AdSense

Tres cosas dependen de datos que solo tú tienes. **Sin ellas la revisión puede volver a
ser rechazada.**

1. **Rellenar los datos identificativos del titular.** El artículo 10 de la LSSI-CE
   obliga a publicar nombre o razón social, NIF/CIF y domicilio. Están marcados como
   `[COMPLETAR: …]` en `aviso-legal.html` y `privacidad.html`:

   ```
   grep -rn "COMPLETAR" *.html
   ```

2. **Decidir qué hacer con la marca `.es`.** El dominio que sirve el sitio es
   `calculanomina.net` — así lo declara Netlify como `primarySiteUrl` del proyecto
   `calculanominaes`. Todas las URLs técnicas (canónicas, `og:url`, `sitemap.xml`,
   `robots.txt`) apuntan ya ahí. Lo que sigue diciendo `.es` es solo el **nombre de
   marca visible**: el logotipo, los títulos y el pie. No es un fallo técnico y no
   afecta al rastreo, pero un visitante (o un revisor de AdSense) ve un `.es` en la
   cabecera y un `.net` en la barra de direcciones. Decide si registras el `.es` y lo
   apuntas a Netlify, o si cambias la marca a `.net`.

   Si algún día el dominio principal pasa a ser otro, hay que actualizar cuatro sitios:
   `<link rel="canonical">`, `og:url`, `sitemap.xml` y la línea `Sitemap:` de
   `robots.txt`.

3. **Activar el mensaje de consentimiento del RGPD en AdSense.** Ver
   *Consentimiento* más abajo.

---

## Estructura

```
index.html                                 Calculadora + explicación de cómo funciona
guia-nomina-espana-2026.html               Guía de la nómina, concepto a concepto
irpf-tramos-2026.html                      Escala estatal, tipo marginal vs. efectivo
cotizaciones-seguridad-social-2026.html    Cuota obrera y cuota patronal
irpf-comunidades-autonomas-2026.html       Comparativa autonómica
retribucion-en-especie-2026.html           Exenciones y límites
sobre-nosotros.html · contacto.html        Identidad del sitio
aviso-legal.html · privacidad.html · cookies.html
404.html

assets/
  app.css      Estilos de la calculadora
  app.js       Lógica de cálculo (IRPF + Seguridad Social)
  site.css     Cabecera, pie, páginas de contenido, huecos de anuncio, banner
  ads.js       Consentimiento + carga condicional de AdSense
  fonts.css    @font-face
  fonts/       8 archivos .woff2 (DM Sans, Fraunces, Space Grotesk)
  favicon.svg

ads.txt        Autorización del vendedor para AdSense
robots.txt     Permite Mediapartners-Google y AdsBot-Google
sitemap.xml
netlify.toml   Publicación en la raíz, pretty_urls desactivado, cabeceras
```

No hay proceso de compilación: son archivos estáticos que se sirven tal cual. La
cabecera y el pie están duplicados en cada página; si cambias uno, cámbialos en todos
(`grep -l "site-footer-global" *.html`).

---

## Publicidad

### Cómo se cargan los anuncios

`assets/ads.js` es el único punto donde se toca AdSense. Hace tres cosas, en orden:

1. Declara el **modo de consentimiento de Google (Consent Mode v2)** con
   `ad_storage`, `ad_user_data`, `ad_personalization` y `analytics_storage` en
   `denied`.
2. Muestra el banner y guarda la decisión del visitante en `localStorage`.
3. **Solo si hay consentimiento**, inyecta `adsbygoogle.js` e inicializa las unidades.

Mientras el visitante no acepte, el script de Google ni siquiera se descarga. Es lo que
exigen la política de consentimiento de usuarios de la UE de Google y el artículo 22.2
de la LSSI-CE.

### Configurar los bloques de anuncio

En `assets/ads.js`:

```js
var SLOTS = {
  'articulo-1': '',   // ← pega aquí el ID del bloque de AdSense
  'articulo-2': '',
  'resultado':  ''
};
```

Crea los bloques en **AdSense → Anuncios → Por unidad de anuncio**, copia el
`data-ad-slot` de cada uno y pégalo en la constante. Un hueco con la cadena vacía
**no se renderiza y no envía ninguna petición a Google**: no hay riesgo de dejar
espacios en blanco ni de generar peticiones inválidas mientras configuras.

Los anuncios automáticos (Auto ads) funcionan sin configurar nada más, en cuanto se
activen desde el panel de AdSense.

### Dónde están los huecos

Un hueco por página de contenido, insertado entre dos secciones de texto y con
`margin: 40px` alrededor. **Deliberadamente no hay ningún anuncio dentro del
asistente ni junto a los botones** de la calculadora: la proximidad a elementos
interactivos es una de las causas más habituales de clics accidentales y de tráfico
invalidado. Las páginas legales tampoco llevan anuncios.

### Consentimiento

`assets/ads.js` incluye un banner propio, activo por defecto:

```js
var CN_CONSENT_MODE = 'builtin';
```

Para servir anuncios en el EEE y Reino Unido, Google exige un **CMP certificado**
integrado con el TCF. El de Google (*AdSense → Privacidad y mensajes → RGPD*) es
gratuito y cumple ese requisito. **Si lo activas, cambia la constante a
`'google-cmp'`** para que no aparezcan dos avisos superpuestos:

```js
var CN_CONSENT_MODE = 'google-cmp';
```

---

## Datos fiscales

Las constantes de cálculo están al principio de `assets/app.js`: escala estatal
(`TRAMOS_ESTATAL`), escalas autonómicas (`TRAMOS_CCAA`), tipos de cotización, SMI y
topes. La tabla comparativa de `irpf-comunidades-autonomas-2026.html` se generó a
partir de esas mismas constantes, así que si actualizas una escala hay que regenerar
o corregir también esa tabla.

Cuota obrera implementada: 4,70 % contingencias comunes + 1,55 % desempleo (1,60 % en
temporal) + 0,10 % formación profesional + 0,13 % MEI = **6,48 %** con contrato
indefinido.

---

## Despliegue (Netlify)

Proyecto `calculanominaes`, dominio principal **`https://calculanomina.net`**.
`netlify.toml` publica la raíz del repositorio tal cual, sin compilación.

Desactiva **pretty URLs**, el postprocesado que redirige `/pagina.html` a
`/pagina` con un 301. Todas las canónicas, las `og:url` y el `sitemap.xml`
apuntan a la forma con `.html`; con pretty URLs activo, cada URL de contenido
redirigiría fuera de su propia canónica, que es justo la señal contradictoria
que conviene evitar de cara al rastreador de AdSense.

Si en algún momento prefieres URLs sin extensión, hay que cambiar las tres
cosas a la vez: los enlaces internos, las canónicas y el sitemap. No basta con
activar la opción en Netlify.

Las cabeceras del archivo son deliberadamente conservadoras: **sin CSP y sin
`X-Frame-Options`**, porque cualquiera de las dos puede impedir que se
rendericen los anuncios o que las herramientas de revisión de Google carguen
el sitio.

`404.html` lo sirve Netlify automáticamente desde la raíz; no hace falta
ninguna regla de redirección.

## Desarrollo local

```bash
python3 -m http.server 8000
```

Y abre `http://localhost:8000`. Los enlaces internos son absolutos (`/privacidad.html`),
así que hace falta un servidor: abrir `index.html` con `file://` rompe la navegación.

---

## Aviso

Los resultados son estimaciones orientativas basadas en la normativa vigente para el
ejercicio 2026 y no constituyen asesoramiento fiscal, laboral ni jurídico.
