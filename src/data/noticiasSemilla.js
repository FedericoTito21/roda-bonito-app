// Borradores de noticias escritos fuera de la app (por Claude, a partir de las actas).
// Al entrar el admin, SincronizarSemillas los sube a Firestore como borradores, una sola vez:
// si después se borran o se editan en la app, no se vuelven a crear ni se pisan.

export const NOTICIAS_SEMILLA = {
  "baixa-federico-tito-j6": {
    fecha: "2026-11-26T12:00:00+01:00",
    tipo: "actualitat",
    titulo: "Federico Tito, baixa contra Tecnocasa després d'un accident de moto",
    entradilla:
      "El defensa del Roda Bonito es perdrà el partit de dilluns a l'Annex 1, però arribarà a temps per a la Copa del 14 de desembre.",
    cuerpo: `Mala notícia en una setmana clau. Federico Tito no podrà jugar dilluns contra Tecnocasa - Delta Montajes després de patir un accident de moto. El defensa, habitual amb el 3 a l'esquena, es perdrà la sisena jornada de Lliga mentre es recupera.

La part positiva és que la baixa serà curta. Federico tornarà a estar disponible per al partit de Copa del 14 de desembre contra CE Nova Olivella Ferdolç, a l'Annex 4.

El Roda arriba al duel de dilluns amb una missió clara: estrenar el comptador de victòries a la Lliga. Després de cinc jornades, l'equip suma 1 punt, fruit d'un empat i quatre derrotes, dos menys que Tecnocasa. Un triomf a l'Annex 1 permetria superar-lo a la taula.

Des del vestidor, tot l'equip li desitja una recuperació ràpida. Força, Fede!`,
    equipos: [
      {
        nombre: "RODA BONITO FC",
        escudo: "https://cegarraf.gespic.com/images/thumbs/20x20/3/20261013132705853rodabonito-62b0d03a.jpg",
      },
    ],
    eventoId: "gptoBfnNWPYpdP7SUTTg",
    fotoURL: "/noticias/baixa-federico-tito.webp",
    fotoPath: "",
    fotoPie: "Federico Tito, a l'hospital després de l'accident.",
  },

  "cronica-j6-tecnocasa": {
    version: 2,
    estado: "publicada",
    tipo: "cronica",
    titulo: "El Roda Bonito ja sap què és guanyar a la Lliga",
    entradilla:
      "Nano Bueno i Carlos Parra signen l'1-2 contra Tecnocasa - Delta Montajes. Primera victòria a la Lliga, quatre punts i un rival directe superat a la taula.",
    cuerpo: `Per fi. Després de cinc jornades de patiment, amb quatre derrotes i un empat, el Roda Bonito FC va celebrar dilluns a la nit la seva primera victòria a la Lliga Comarcal. A l'Annex 1, i amb Gerard com a àrbitre, els vermell-i-negres van guanyar 1-2 a Tecnocasa - Delta Montajes en un duel directe per sortir de la part baixa de la classificació.

Els gols van tenir dos noms propis. Fernando "Nano" Bueno, amb el 99 a l'esquena, i Carlos Parra, amb el 21, van signar els dos gols del Roda. I Gerard Salgado va tornar a fer de director d'orquestra: una assistència més per a un jugador que ja en porta quatre aquesta temporada i que, de passada, també va veure una targeta groga.

Per part de Tecnocasa, el gol el va marcar Vicente Hurtado, i el seu company Vicenç Hurtado també va ser amonestat. Els locals van jugar amb set homes, sense canvis, mentre que el Roda va disposar d'onze jugadors. Només hi van faltar Alan Poveda i Federico Tito.

La victòria té premi immediat. El Roda arriba als 4 punts, puja a la sisena posició i deixa Tecnocasa per sota, setena amb 3. A més, l'equip encadena tres partits seguits sense perdre entre Lliga i Copa: el 3-2 contra Bar Dansaires & Niu Projectes, l'1-1 contra L'Autentico i ara aquest triomf.

La jornada també va deixar una sorpresa al capdamunt. El líder, Rayo de Vilanova, va perdre el seu primer partit de la temporada (3-5 contra FC Fisiolab), i Vilanova Saint Princes l'ha atrapat als 15 punts després de guanyar 3-1 L'Autentico. Inter de Puerto Alegre, per la seva banda, es va imposar a Elecmont Amigos de Zizou en un boig 5-4.

El calendari no dona treva. El 14 de desembre toca Copa contra CE Nova Olivella Ferdolç a l'Annex 4, i la Lliga tornarà l'11 de gener amb una visita de les grosses: el colíder, Vilanova Saint Princes, a l'Annex 1. Però aquest Roda ja sap què és guanyar.`,
    equipos: [
      {
        nombre: "TECNOCASA - DELTA MONTAJES",
        escudo: "https://cegarraf.gespic.com/images/thumbs/20x20/9/20261005170341853tecnocasadeltamontajes-30533cdb.jpg",
      },
      {
        nombre: "RODA BONITO FC",
        escudo: "https://cegarraf.gespic.com/images/thumbs/20x20/3/20261013132705853rodabonito-62b0d03a.jpg",
      },
    ],
    eventoId: "gptoBfnNWPYpdP7SUTTg",
    fotoURL: "/noticias/j6-tecnocasa-vestuari.jpg",
    fotoPath: "",
    fotoPie: "El vestidor del Roda Bonito celebra la primera victòria a la Lliga.",
    portada: {
      fecha: "Dimarts, 1 de desembre de 2026",
      numero: 1,
      marcador: { local: "TECNOCASA - DELTA MONTAJES", golesLocal: 1, visitante: "RODA BONITO FC", golesVisitante: 2 },
      antetitulo: "Primera victòria a la Lliga",
      titular: "PER FI!",
      subtitulo: "Nano Bueno i Carlos Parra tomben Tecnocasa i el Roda puja a la sisena plaça",
      destacados: ["Gerard Salgado ja suma quatre assistències", "Tres partits seguits sense perdre"],
      faldones: [
        { seccion: "Lliga · Jornada 6", titulo: "El Rayo cau per primer cop", texto: "3-5 contra Fisiolab. Saint Princes l'atrapa als 15 punts." },
        { seccion: "Classificació", titulo: "6è Roda Bonito, 4 punts", texto: "Tecnocasa queda per sota, setè amb 3." },
        { seccion: "Copa", titulo: "Pròxim repte: 14 de desembre", texto: "CE Nova Olivella Ferdolç - Roda Bonito, a l'Annex 4." },
      ],
    },
  },
};
