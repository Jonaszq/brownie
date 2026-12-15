// WSZYSTKIE TEKSTY GRY W JEDNYM MIEJSCU.
// Śmiało edytuj. {pies} zamienia się na imię jamnika nadane przez Tosię.
// Dialog to lista par: ['Kto mówi', 'Co mówi']. '{pies}' jako mówiący = jamnik.

export const TEKSTY = {
  // ekran „obróć telefon” (gdy telefon jest w pionie)
  obroc: { tytul: 'Obróć telefon!', podpis: 'Ktoś tu lubi szeroki ekran' },

  // ekran tytułowy
  tytul: { nazwa: 'Brownie', start: 'dotknij, aby zacząć' },

  // kłódka z datą
  haslo: {
    pytanie: 'Kiedy to się zaczęło?',
    podpowiedzPola: 'dd.mm.rrrr',
    przycisk: 'Otwórz',
    ktoMowi: '??? (zza kadru)',
    zlaData: ['serio? zapomniałaś?', 'no weź… pomyśl o tańcu', 'podpowiedź: koniec wakacji, osiemnastka Mateusza'],
  },

  // jamnik bez imienia
  imie: {
    przywitanie: [
      ['???', 'Cześć! Będę cię prowadził przez tę historię.'],
      ['???', 'Tylko… nikt mi jeszcze nie dał imienia.'],
    ],
    pytanie: 'Jak chciałabyś nazwać jamnika?',
    podpowiedzPola: 'imię…',
    przycisk: '[ gotowe ]',
    // gdy wpisze Brownie (albo podobnie)
    brownie: [
      ['{pies}', '{PIES}?! Wiedziałem!'],
      ['{pies}', 'Jonasz to przewidział. Napisał to na kartce, zanim w ogóle zaczęłaś grać.'],
      ['{pies}', 'Serio, poszukaj.'],
    ],
    // każde inne imię
    inne: [
      ['{pies}', '{pies}! Wiedziałem! Jonasz mówił, że dokładnie tak mnie nazwiesz.'],
      ['{pies}', 'Mówił, że to dobre imię. Skąd on to wiedział?!'],
    ],
    koniec: [['{pies}', 'Dobra. Chodź, opowiem ci pewną historię. Zaczęło się od deszczu…']],
  },

  // scena 1 — osiemnastka
  osiemnastka: {
    card: ['28 sierpnia 2026', 'osiemnastka Mateusza'],
  
    intro: [
      ['{pies}', 'Pada. No oczywiście, że pada.'],
      ['{pies}', 'Dobra, impreza się kręci. Gospodarz pewnie gdzieś tu jest.'],
    ],
    hintGreet: 'Przywitaj się z Mateuszem',
  
    mateusz: [
      ['Mateusz', 'Kuzynka! W końcu jesteś!'],
      ['Tosia', 'Wszystkiego najlepszego! Osiemnastka, stary.'],
      ['Mateusz', 'Częstuj się, jedzenie jest na stołach. I zrób sobie fotkę na ściance!'],
      ['{pies}', 'Słyszałaś. Jedzenie. Priorytet numer jeden.'],
    ],
    hintTasks: 'Zjedz coś · Zrób fotkę na ściance',
  
    food: [
      ['Tosia', 'Mmm, pizza.'],
      ['{pies}', 'Podzielisz się?'],
      ['{pies}', '…Nie? Okej. Zapamiętam to sobie.'],
    ],
    photo: [
      ['{pies}', 'Uśmiech! I mnie też weź do kadru.'],
    ],
    photoCaption: '28.08.2026',
    photoAgain: [['{pies}', 'Jeszcze jedna? Dobra, ale bez flesza.']],
  foodAgain: [['{pies}', 'Już jadłaś. Ja nie, tak przy okazji.']],
  photoAfter: [['{pies}', 'Wyszłem świetnie. Ty też, w sumie.']],
  
    hintSit: 'Usiądź przy stole i odpocznij',
    sit: [
      ['Tosia', 'Uff. Nogi bolą.'],
      ['{pies}', 'Siedź, siedź. Popatrzymy sobie na ludzi.'],
    ],
  
    typ1: [
      ['Typ', 'Ej… a ty skąd jesteś?'],
      ['Tosia', 'Z Gorzowa.'],
      ['Typ', 'O, ja też! Mały ten świat, nie?'],
      ['Tosia', '…Gorzów ma sto tysięcy ludzi.'],
      ['Typ', 'No. Dużo. Fajnie. To… ja pójdę.'],
      ['{pies}', '0/10. Nawet nie zapytał, jak masz na imię.'],
    ],
    typ2: [
      ['Drugi typ', 'Często tu bywasz?'],
      ['Tosia', 'To osiemnastka mojego kuzyna.'],
      ['Drugi typ', 'Aha. No to… często?'],
      ['Tosia', 'Osiemnaście kończy się raz w życiu.'],
      ['Drugi typ', 'Głęboko. Dobra, idę po colę.'],
      ['{pies}', '-3/10. I nadepnął mi na ogon.'],
    ],
  
    mama: [
      ['{pies}', 'Psst. Widzisz panią w zielonym swetrze?'],
      ['{pies}', 'To twoja mama. I nauczycielka. W jego technikum.'],
      ['Tosia', 'W czyim technikum?'],
      ['{pies}', 'Zaraz zobaczysz. I nie przepada za nim. Powodzenia, kolego.'],
    ],
  
    jonaszEnters: [['{pies}', 'O. Ktoś wszedł.']],
    jonaszHand: [['{pies}', '…dobra, to było mocne.']],
    askDance: 'Zatańczysz belgijkę?',
    answers: ['Tak', 'No dobra'],
  
    // co mówią ludzie po tapnięciu
    flavor: {
      mateusz: [['Mateusz', 'Bawcie się! DJ gra do rana.']],
      typ1: [['Typ', '…']],
      typ2: [['Drugi typ', 'Może jednak tu nie bywam.']],
      mama: [['{pies}', 'Lepiej nie. Jeszcze nie teraz.']],
      dj: [['DJ', 'Zamówienia? Tylko jeśli to nie disco polo.'], ['{pies}', 'Szkoda.']],
      gosc1: [['Gość', 'Ale DJ dziś gra! Nie mogę przestać tańczyć!']],
      gosc2: [['Gość', 'Mateusz mówił, że będzie belgijka. Kto w ogóle tańczy belgijkę?']],
      gosc3: [['Gość', 'Widziałaś tort? Ja już trzeci kawałek.']],
      gosc4: [['Gość', 'Chodź na parkiet! …nie? No dobra.']],
      gosc5: [['Gość', 'Ładna sukienka! Czarna do złotego, idealnie.']],
    },
  },

  // mini-gra — belgijka
  belgijka: {
    card: ['Belgijka', 'tapnij, kiedy złote kółko dojdzie do serca'],
    tutorial: [['{pies}', 'Tapnij, kiedy kółko dojdzie do serduszka. Nie da się przegrać. Chyba.']],
    midComment: ['{pies}', 'Czekaj… on serio umie tańczyć?!'],
    hits: ['Super!', 'Ładnie!', 'Tak jest!', 'Pięknie!'],
    misses: ['Ups!', 'Prawie!', 'Ojej!'],
    after1: [['{pies}', 'Dobra, przyznaję. Było nieźle.']],
    ask: ['Zatańczysz jeszcze raz?', 'To może jeszcze jeden taniec?', 'Ostatni, obiecuję. Zatańczysz?'],
    yes: [['Tak'], ['Jasne'], ['No dobra']],
    montage: ['Drugi taniec', 'Trzeci taniec'],
    no: ['Za dużo.'],
    rejected: [
      ['Jonasz', '…okej.'],
      ['{pies}', 'HAHAHA. Przepraszam. Nie, nie przepraszam.'],
    ],
    mama: [
      ['Mama', 'Ładnie tańczysz.'],
      ['Jonasz', '…dziękuję?'],
      ['{pies}', 'CZY ONA GO WŁAŚNIE POCHWALIŁA?! Zapisuję datę. To się już nie powtórzy.'],
    ],
    wynikTosia: 'Tosia',
    wynikJonasz: 'Jonasz',
    jonaszPasek: 'Jonasz: perfekcyjnie ×',
    noJasne: '(no jasne)',
    ending: ['Nie zagadał.', 'Po prostu poprosił do tańca.', 'Cztery razy.'],
  },

  // scena 2 — następny ranek, telefon (aplikacja w grze nazywa się „fotki”)
  telefon: {
    card: ['29 sierpnia 2026', 'następny ranek'],
    appName: 'fotki',
    szukajPlaceholder: 'Szukaj',
    jonasz: { nick: 'jonasz', imie: 'Jonasz', opis: 'tańczę belgijkę lepiej niż ty', posty: 12, obserwujacy: 340, obserwowani: 280 },
    falszywy: { nick: 'jonasz_od_kotow', imie: 'Jonasz (nie ten)' },
    obserwuj: 'Obserwuj',
    obserwujesz: 'Obserwujesz ✓',
    post: { autor: 'mateusz', opis: 'dzięki że byliście! 18 ✨' },
    // podpowiedzi jamnika (w dymku obok telefonu)
    start: '{pies}: Dzień dobry! Wczoraj ktoś tu tańczył cztery razy… Znajdź go. Lupka na dole.',
    lupkaZnowu: '{pies}: Lupka! Ta z kółkiem i rączką. Na dole.',
    wpisz: '{pies}: Wpisz: jonasz',
    wpiszZnowu: '{pies}: J-O-N-A-S-Z. Dasz radę.',
    wybierz: '{pies}: To on! Kliknij w niego.',
    zlyProfil: '{pies}: Nie ten! Szukaj tego od belgijki.',
    profil: '{pies}: No i? Na co czekasz?',
    klikaj: ['{pies}: KLIKAJ.', '{pies}: No klikaj.', '{pies}: KLIKAJ!!!'],
    radosc: '{pies}: TAK! Zrobione! Nie ma odwrotu!',
    koniec: ['Następnego ranka', 'dodała go na Instagramie.'],
  },

  // scena 3a — szare Megane, leśne drogi, błądzenie
  droga: {
    card: ['Dwa tygodnie później', 'pierwsza randka'],
    intro: [
      ['Jonasz', 'Znam drogę. Jezioro w lesie, będzie pięknie.'],
      ['{pies}', 'Siedzę z tyłu. Nikt mnie nie zapiął. Notuję.'],
    ],
    pytanie: 'Którędy?',
    kierunki: ['W lewo', 'Prosto', 'W prawo'],
    jonaszPewny: [
      [['Jonasz', 'To tędy. Na sto procent.']],
      [['Jonasz', 'Teraz to już na pewno tędy.']],
      [['Jonasz', '…tędy?']],
    ],
    pieniek: [
      [['{pies}', 'O, ładny pieniek.']],
      [['{pies}', 'Mijamy ten pieniek drugi raz.']],
      [['{pies}', 'Mijamy ten pieniek trzeci raz. Zaczynam go lubić.']],
    ],
    woda: [
      ['{pies}', 'WODA! Tam, między drzewami!'],
      ['Jonasz', 'Mówiłem, że znam drogę.'],
      ['{pies}', 'Mówiłeś. Trzy razy.'],
    ],
  },

  // scena 3b — jezioro, cypelek, koc, uno
  jezioro: {
    parking: [['Jonasz', 'Dalej pieszo. Na cypelek.']],
    hintIdz: 'Idź ścieżką na cypelek',
    // krótkie rozmowy w drodze na cypelek (każda to osobny dialog)
    rozmowy: [
      [['Jonasz', 'Ładnie tu, nie?'], ['Tosia', 'Ładnie. Jak już dojechaliśmy.']],
      [['Jonasz', 'Często bywasz nad jeziorem?'], ['Tosia', 'Rzadko. Ale chyba zacznę.']],
      [['Tosia', 'Wziąłeś koc?'], ['Jonasz', 'Wziąłem koc. I coś jeszcze.']],
    ],
    hintKoc: 'Usiądźcie na kocu',
    koc: [
      ['Jonasz', 'Przywiozłem uno.'],
      ['Tosia', 'Serio? Uno?'],
      ['Jonasz', 'Przegrany… no, przegrywa.'],
    ],
    // mini-gra uno
    unoPodpowiedz: 'Połóż kartę w tym samym kolorze albo z tą samą liczbą',
    unoDobierz: [['{pies}', 'Nic nie pasuje? Dobierz… o, pasuje!']],
    unoPies: [
      ['{pies}', 'Psst. On ma dwie czerwone.'],
      ['{pies}', 'Jonasz, ona ma czwórkę. Mówię tylko.'],
      ['{pies}', 'Ja nic nie widziałem.'],
    ],
    // kto wygrywa partię uno: 'Tosia' albo 'Jonasz'
    zwyciezca: 'Tosia',
    wygranaTosia: [['Tosia', 'UNO! Wygrałam!'], ['Jonasz', 'Dałem ci wygrać.'], ['{pies}', 'Nie dał.']],
    wygranaJonasz: [['Jonasz', 'UNO. Sorry.'], ['{pies}', 'Oszukiwał. Widziałem. Ja też oszukiwałem, ale on bardziej.']],
    // zdjęcie, którego nie ma
    polaroidPodpis: 'nad jeziorem',
    polaroidNapis: ['Nie mamy zdjęcia z tego dnia.', 'Więc je dla ciebie narysowałem.'],
    pies: [['{pies}', 'Zobaczę, jaka woda…'], ['{pies}', 'ZIMNA. Obrażam się na to jezioro.']],
    koniec: ['A wieczorem…', 'kino.'],
  },

  // scena 4 — kino, horror „Naznaczony”. Na ekranie własny potwór (nie postacie z filmu).
  kino: {
    card: ['Wieczorem', 'kino · „Naznaczony”'],
    przed: [
      ['Jonasz', 'Horrory? Mnie to nie rusza.'],
      ['Tosia', 'Zobaczymy.'],
      ['{pies}', 'Mam popcorn. Jestem gotowy.'],
    ],
    hint: 'Tapnij, żeby się z niego śmiać!',
    pasek: 'Beka z Jonasza',
    jonaszKrzyk: ['AAA!', 'O MATKO!', 'NIE NIE NIE!', 'AAAAAAAAA!!!'],
    tosiaSmiech: ['HAHA', 'hahaha', 'HAHAHA!', 'HAHAHAHA!!'],
    // dymki jamnika w trakcie seansu (siedzi spokojnie z popcornem)
    piesDymki: [
      '{pies}: To tylko film, ludzie.',
      '{pies}: Duży chłop, a boi się drzwi, które same się otwierają.',
      '{pies}: Popcorn ktoś chce? Nie? Więcej dla mnie.',
      '{pies}: Cała sala na niego patrzy.',
    ],
    wynik: 'Beka z Jonasza: 100%',
    wyjscie: [
      ['Jonasz', 'Ja się nie bałem. To było… napięcie.'],
      ['{pies}', 'Mhm.'],
      ['Tosia', 'Mhm.'],
    ],
    koniec: ['Jonasz do dziś twierdzi,', 'że się nie bał.'],
  },

  // przerywnik — zrywany kalendarz, „kilka randek później”, potem auto
  randki: {
    // kolejne dni kalendarza (rrrr-mm-dd) od dnia po jeziorze i kinie; ostatnia kartka = dzień auta.
    // Serduszko jest tylko na ostatniej kartce.
    daty: ['2026-09-12', '2026-09-13', '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18'],
    card: ['Kilka randek później', ''],
    pies: [
      ['{pies}', 'Przestałem liczyć.'],
      ['{pies}', '…dobra, nie przestałem. Ale nie powiem.'],
      ['{pies}', 'Chodź. Ten wieczór w aucie musisz zobaczyć.'],
    ],
  },

  // scena 5 — szare Megane pod latarnią naprzeciwko liceum, wieczór, deszcz
  auto: {
    card: ['18 września 2026', 'auto naprzeciwko liceum'],
    szyld: 'LICEUM', // tabliczka nad drzwiami szkoły
    zegarStart: '20:00', // godzina na zegarze na początku rozmowy
    intro: [
      ['{pies}', 'Silnik zgaszony. Nikt nigdzie nie jedzie. Ciekawe.'],
      ['{pies}', 'Ja z tyłu. Jak zwykle. Nikt mnie nie zapiął. Jak zwykle.'],
    ],
    // rozmowa: dymki nad nimi na zmianę, zegar na desce przesuwa się o tyle minut za każdym razem
    napisRozmowy: 'Gadaliście godzinami.',
    przerwy: [45, 50, 40],
    // jamnik wtrąca się między kolejnymi kawałkami rozmowy
    piesKomentarze: [
      ['{pies}', 'Szyby parują. To nie ja. Ja tylko oddycham.'],
      ['{pies}', 'Wycieraczki nawet nie drgną. Wy też nie. Siedzicie tu wieki.'],
      ['{pies}', 'Ktoś ma coś do jedzenia? Nie? Dobra, gadajcie dalej.'],
    ],
    przedPytaniem: [['{pies}', 'Dobra. Ja już nic nie mówię. Udaję, że śpię.']],
    pytanieJonasza: 'Będziesz moją dziewczyną?',
    odpowiedzi: ['Tak', 'Nie'],
    zaPozno: 'Za późno, głupolu.',
    // pierwszy raz, kiedy jamnik nie żartuje
    piesPowaznie: [
      ['{pies}', '…'],
      ['{pies}', 'Dobra. Tym razem bez żartów.'],
      ['{pies}', 'Cieszę się. Naprawdę.'],
    ],
    data: '18.09.2026',
    dataPodpis: 'od tego wieczoru — razem',
    koniec: ['Potem przyszła odległość.', 'Gorzów – Poznań.'],
  },

  // scena 6 — odległość: pokój w Poznaniu → pociąg z Gorzowa → peron. Pętla 3 razy.
  poznan: {
    card: ['Poznań', 'widywaliście się co tydzień albo dwa'],
    // napis na kalendarzu w pokoju przy kolejnych pętlach
    miesiace: ['październik', 'listopad', 'grudzień'],
    dni: [6, 12, 7], // ile dni do skreślenia do przyjazdu (tydzień, dwa tygodnie, tydzień)
    hintPokoj: 'Tapnij, żeby dni leciały szybciej',
    ileJeszcze: ['{pies}: ile jeszcze?', '{pies}: ile jeszcze…?', '{pies}: ILE JESZCZE?!'],
    trasa: 'Gorzów Wlkp. → Poznań',
    // mijane stacyjki (po jednej na przejazd)
    stacje: ['Krzyż', 'Wronki', 'Szamotuły'],
    peron: 'Poznań Główny',
    tablica: { skad: 'z: Gorzów Wlkp.', za: 'za {n} min', wjezdza: 'wjeżdża', opoznienie: 'opóźnienie +20 min' },
    czekanie: [8, 24, 10], // minuty na tablicy przy kolejnych przyjazdach
    hintPeron: 'Tapnij, żeby szybciej czekać',
    opozniony: 1, // który przyjazd (0, 1, 2) jest spóźniony
    deszczNaPeronie: 2, // przy którym pada na peronie
    piesOpoznienie: '{pies}: Opóźnienie. No pewnie.',
    piesDeszcz: '{pies}: Pada na peron. Parasola nikt nie wziął.',
    piesObrazony: '{pies}: A ja? Ja nie dostanę przytulasa?',
    piesPodniesiony: ['{pies}: No. I tak ma być.', '{pies}: Mokro, ale mogę tak zostać.'],
    koniec: ['Aż przyszły święta.'],
  },

  // scena 7 — finał: święta
  final: {
    card: ['Święta', '2026'],
    // pogoda w finale: 'snieg', 'deszcz' albo 'nic'
    pogoda: 'snieg',
    intro: [
      ['{pies}', 'Ostatnia scena. Założyłem najlepszą obrożę.'],
      ['{pies}', 'Żartuję. Mam tylko jedną.'],
    ],
    hintIdz: 'Podejdź do choinki',
    prezent: [['{pies}', 'Pod choinką coś leży. Chyba dla ciebie.']],
    hintOtworz: 'Otwórz prezent',
    albumNapis: [
      ['{pies}', 'Czekaj… to album.'],
      ['{pies}', 'Ten sam, który trzymasz teraz w rękach.'],
    ],
    album: {
      // ZDJĘCIA: wrzuć je do folderu src/assets/album/ — gra sama je znajdzie
      // (kolejność = nazwy plików, np. 01.jpg, 02.jpg…; plik okladka.jpg = okładka albumu).
      // Piosenka do pokazu zdjęć: plik w public/assets/music/. Pokaz trwa tyle, co piosenka.
      piosenka: 'Ed Sheeran Perfect.mp3',
      glosnosc: 0.9,
      tytulOkladki: 'Brownie', // napis na okładce, gdy nie ma pliku okladka.jpg
      // opcjonalne podpisy pod zdjęciami: { '05.jpg': 'nad jeziorem' }
      podpisy: {},
      brakZdjec: '(tu będą zdjęcia — wrzuć je do src/assets/album/)',
    },
    // drugi i ostatni raz, kiedy jamnik nie żartuje
    piesPowaznie: [
      ['{pies}', '…'],
      ['{pies}', 'Dobra. Ostatni raz bez żartów.'],
      ['{pies}', 'Wesołych świąt, Tosia.'],
    ],
    // na sam koniec jamnik śpi w legowisku i mruczy przez sen swoje imię
    przezSen: ['zzz…', '…{pies}…', 'mmm… dobre imię… zzz'],
    koniec: 'Koniec',
  },

  // zaślepki scen, które jeszcze powstają
  zaslepki: {
    wBudowie: 'w budowie',
    ciagDalszy: 'Ciąg dalszy',
    ranek: ['Następny ranek', 'scena z telefonem — w budowie'],
    jezioro: ['Dwa tygodnie później', 'jezioro — w budowie'],
    kino: ['Kino', 'Naznaczony — w budowie'],
    auto: ['Wieczór w aucie', 'w budowie'],
    poznan: ['Odległość: Poznań', 'w budowie'],
    swieta: ['Święta', 'w budowie'],
  },
};

export const PARTY = TEKSTY.osiemnastka;
export const BELGIJKA = TEKSTY.belgijka;
