/*
 * What this site remembers: the one list of everything wilsonslawnmaintenance.github.io keeps on a visitor's
 * device: how the visitor likes the yard drawn, and, once asked not to, that answer. The lawn page keeps a chosen
 * month only in the address. The cookie in the corner of every page shows the list. The pattern, and the two rules:
 * my-template patterns/the-cookie/README.md.
 *
 * Before this site keeps anything more, the name goes here first, and python3 -I cookie/check-remembers.py . must
 * still print ok.
 */
window.REMEMBERS = {
  prefix: "wilsonslawn-",
  address: "wilsonslawnmaintenance.github.io",

  items: [
    {
      key: "wilsonslawn-look",
      name: "How the yard is drawn",
      text: "Real or Blocks, the one you last pressed under the yard on the front page. Kept only once you press one.",
      shown: true,
    },
  ],
  answer: {
    key: "wilsonslawn-remember",
    name: "Your answer",
    text: "Kept only if you ask this site not to remember: the one word “no”.",
    shown: true,
  },

  /* The business's reading room is served at this same address, under its own path. */
  beside: [
    {
      title: "Kept by the record of changes",
      lead: "The record of changes (the AstroLog) is a separate set of pages at this same address, so what it keeps sits in the same storage. It wears the welcome kit, and keeps these three only once you make a choice there.",
      items: [
        {
          key: "wilsonslawn-astrolog",
          name: "How those pages look",
          text: "The scheme, motion and contrast you chose there, and that you have seen its welcome.",
          shown: false,
        },
        {
          key: "wilsonslawn-astrolog:visits",
          name: "The last visit there",
          text: "When those pages were last opened on this device, so they can show what is new since.",
          shown: false,
        },
        {
          key: "wilsonslawn-astrolog:remember",
          name: "The answer given there",
          text: "Kept only if you ask those pages not to remember: the one word “no”.",
          shown: true,
        },
      ],
      caveat: "The button below is for this site's own list. The record of changes has a cookie of its own, with its own button.",
    },
    {
      title: "Other pages at this address",
      lead: "The reading room is served at this same address, under its own path. It keeps nothing on your device either.",
    },
  ],

  /* Only the cookie itself touches the browser's storage; the yard asks it (window.Remember). */
  writers: {},

  /* Every file these pages need comes from this address. */
  loadsFrom: [],

  /* The Spanish pages (/es/). Translated by an AI helper, not yet reviewed by a person. */
  i18n: {
    es: {
      words: {
        lead: "Lo que este sitio guarda se queda en este dispositivo, en el almacenamiento propio de este navegador, con los nombres de abajo. No hay cookies, y el mes que elija en la página del césped vive solo en la dirección de la página.",
        sent: "Nada se envía a ningún lado. Todos los archivos de estas páginas vienen de esta dirección: no hay rastreadores ni cookies, y nada de lo que elija en la página de trabajos sale de ella. La galleta del rincón es un dibujo.",
      },
      items: {
        "wilsonslawn-look": { name: "Cómo se dibuja el patio", text: "Real o Bloques, el último que presionó bajo el patio de la portada. Se guarda solo cuando presiona uno." },
        "wilsonslawn-remember": { name: "Su respuesta", text: "Se guarda solo si le pide a este sitio que no recuerde: la palabra “no”." },
        "wilsonslawn-astrolog": { name: "Cómo se ven esas páginas", text: "El esquema, el movimiento y el contraste que eligió allí, y que ya vio su bienvenida." },
        "wilsonslawn-astrolog:visits": { name: "La última visita allí", text: "Cuándo se abrieron esas páginas por última vez en este dispositivo, para mostrar qué hay de nuevo." },
        "wilsonslawn-astrolog:remember": { name: "La respuesta dada allí", text: "Se guarda solo si les pide a esas páginas que no recuerden: la palabra “no”." },
      },
      beside: [
        {
          title: "Lo que guarda el registro de cambios",
          lead: "El registro de cambios (el AstroLog, en inglés) es un grupo de páginas aparte en esta misma dirección, así que lo que guarda está en el mismo almacenamiento. Guarda estas tres cosas solo cuando usted elige algo allí.",
          items: [
            {
              key: "wilsonslawn-astrolog",
              name: "How those pages look",
              text: "The scheme, motion and contrast you chose there, and that you have seen its welcome.",
              shown: false,
            },
            {
              key: "wilsonslawn-astrolog:visits",
              name: "The last visit there",
              text: "When those pages were last opened on this device, so they can show what is new since.",
              shown: false,
            },
            {
              key: "wilsonslawn-astrolog:remember",
              name: "The answer given there",
              text: "Kept only if you ask those pages not to remember: the one word “no”.",
              shown: true,
            },
          ],
          caveat: "El botón de abajo es para la lista propia de este sitio. El registro de cambios tiene su propia galleta, con su propio botón.",
        },
        {
          title: "Otras páginas en esta dirección",
          lead: "La sala de lectura está en esta misma dirección, bajo su propia ruta. Tampoco guarda nada en su dispositivo.",
        },
      ],
    },
  },

  words: {
    label: "What this site remembers",
    title: "What this site remembers",
    lead: "What this site keeps stays on this device, in this browser's own storage, under the names below. There are no cookies, and a month you pick on the lawn page lives only in the page's address.",
    sent: "Nothing is sent anywhere. Every file these pages need comes from this address: there are no trackers and no cookies, and nothing you pick on the work page leaves it. The cookie in the corner is a drawing.",
  },
};
