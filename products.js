// Sparklework ürün kataloğu: sitedeki katalog bu listeden çizilir.
// Yeni ürün = yeni satır. status: live (mağazada, store linki açık) | review (Garmin incelemesinde) | soon (yakında)
// kind: face (kadran) | app (uygulama). img: site/img altında şeffaf 682×900 webp (tools/gorsel ile).
window.SW_DEV = 'https://apps.garmin.com/developer/19528163-87b2-444c-870e-ef300c1f6ff7/apps';
window.SW_PRODUCTS = [
  { id: 'salah', name: 'Salah', kind: 'face', status: 'review', price: 'free', accent: '#FF8A3D',
    cat: { en: 'Sky & faith', tr: 'Gökyüzü & maneviyat' },
    desc: { en: 'Prayer times on a 24-hour ring', tr: '24 saatlik halkada namaz vakitleri' },
    img: 'img/w-salah.webp', page: '#salah',
    store: 'https://apps.garmin.com/apps/ff1b03f3-715d-4984-bbad-44c561aea42d' },
  { id: 'qibla', name: 'Salah Qibla', kind: 'app', status: 'review', price: 'free', accent: '#5CD68A',
    cat: { en: 'Sky & faith', tr: 'Gökyüzü & maneviyat' },
    desc: { en: 'Live qibla compass', tr: 'Canlı kıble pusulası' },
    img: 'img/w-qibla.webp', page: '#qibla',
    store: 'https://apps.garmin.com/apps/c0674b58-0412-42dc-8c85-4c69055eb230' },
  { id: 'midnight', name: 'Midnight', kind: 'face', status: 'review', price: 'free', accent: '#F2C14E',
    cat: { en: 'Seasonal', tr: 'Dönemsel' },
    desc: { en: 'Count down to the new year, every second', tr: 'Yeni yıla saniye saniye geri sayım' },
    img: 'img/w-midnight.webp',
    store: 'https://apps.garmin.com/apps/2482e735-ebf1-47ea-a6af-a1f288f44e6e' },
  { id: 'siyam', name: 'Siyâm', kind: 'face', status: 'review', price: 'free', accent: '#35C9A0',
    cat: { en: 'Seasonal', tr: 'Dönemsel' },
    desc: { en: 'Ramadan fasting times on a 24-hour ring', tr: '24 saatlik halkada Ramazan oruç vakitleri' },
    img: 'img/w-siyam.webp',
    store: 'https://apps.garmin.com/apps/2ded598b-beb9-4c0a-a81d-e15da0f45a3d' },
];
