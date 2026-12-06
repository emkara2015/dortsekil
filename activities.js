(function (root) {
  const common = [
    { text: 'Birinci kenarımızı çizdin!', audio: 'kenar-1' },
    { text: 'Harika gidiyorsun! İkinci kenar da tamam.', audio: 'kenar-2' }
  ];
  root.SHAPE_ACTIVITIES = [
    {
      id: 'dikdortgen', name: 'Dikdörtgen', title: 'Bu bir dikdörtgen!', stop: 14.5, resume: 14.94,
      image: 'assets/dikdortgen-kare.jpg', alt: 'Dikdörtgen biçimindeki mavi defter kapağı', type: 'polygon',
      source: [{x:377,y:153},{x:1595,y:187},{x:1561,y:970},{x:358,y:932}],
      target: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      points: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      clip: 'inset(15.2% 17.5% 15.2% 17.5% round 8px)', knowledgeScale: .58,
      feedback: [...common, {text:'Haydi, az kaldı! Üçüncü kenarı da çizdin.',audio:'kenar-3'}, {text:'Dikdörtgenimizi tamamladın!',audio:'tamamlandi'}],
      facts: ['<strong>4 düz kenarı</strong> vardır.','<strong>4 köşesi</strong> vardır.','<strong>Karşılıklı kenarları</strong> aynı uzunluktadır.','Bu kapakta <strong>2 uzun, 2 kısa kenar</strong> görüyoruz.'],
      speech: 'Bu bir dikdörtgen. Dikdörtgenin dört düz kenarı ve dört köşesi vardır. Karşılıklı kenarları aynı uzunluktadır. Bu defterin kapağında iki uzun ve iki kısa kenar görüyoruz.', factsAudio: 'bilgiler'
    },
    {
      id: 'kare', name: 'Kare', title: 'Bu bir kare!', stop: 29.4, resume: 29.88,
      image: 'assets/kare-kare.jpg', alt: 'Atık kutusunun üzerindeki kare levha', type: 'polygon',
      source: [{x:457,y:165},{x:1435,y:150},{x:1440,y:1016},{x:458,y:1009}],
      target: [{x:560,y:140},{x:1360,y:140},{x:1360,y:940},{x:560,y:940}],
      points: [{x:560,y:140},{x:1360,y:140},{x:1360,y:940},{x:560,y:940}],
      clip: 'inset(11.8% 28.5% 11.8% 28.5% round 6px)', knowledgeScale: .72,
      feedback: [...common, {text:'Haydi, az kaldı! Üçüncü kenarı da çizdin.',audio:'kenar-3'}, {text:'Karemizi tamamladın!',audio:'kare-tamamlandi'}],
      facts: ['<strong>4 düz kenarı</strong> vardır.','<strong>4 köşesi</strong> vardır.','<strong>Bütün kenarları</strong> aynı uzunluktadır.','Çevirsek de <strong>kare olarak kalır.</strong>'],
      speech: 'Bu bir kare. Karenin dört düz kenarı ve dört köşesi vardır. Bütün kenarları aynı uzunluktadır. Kareyi çevirsek de kare olarak kalır.', factsAudio: 'kare-bilgiler'
    },
    {
      id: 'ucgen', name: 'Üçgen', title: 'Bu bir üçgen!', stop: 39.4, resume: 39.96,
      image: 'assets/ucgen-kare.jpg', alt: 'Yerde duran üçgen gövdeli sarı uçurtma', type: 'polygon',
      source: [{x:239,y:76},{x:1643,y:76},{x:1643,y:828},{x:239,y:828}],
      target: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      points: [{x:966,y:180},{x:1560,y:900},{x:360,y:900}],
      clip: 'polygon(50.3% 15.5%,82% 84.5%,18% 84.5%)', knowledgeScale: .58,
      feedback: [...common, {text:'Üçgenimizi tamamladın!',audio:'ucgen-tamamlandi'}],
      facts: ['<strong>3 düz kenarı</strong> vardır.','<strong>3 köşesi</strong> vardır.','Üç kenarı birleşip <strong>kapalı bir şekil</strong> oluşturur.','Bu uçurtmanın gövdesi <strong>üçgen biçimindedir.</strong>'],
      speech: 'Bu bir üçgen. Üçgenin üç düz kenarı ve üç köşesi vardır. Üç kenarı birleşerek kapalı bir şekil oluşturur. Bu uçurtmanın gövdesi üçgen biçimindedir.', factsAudio: 'ucgen-bilgiler'
    },
    {
      id: 'daire', name: 'Daire', title: 'Bu bir daire!', stop: 54.4, resume: 54.8,
      image: 'assets/daire-kare.jpg', alt: 'Kaan’ın bileğindeki saatin daire biçimindeki yüzü', type: 'circle',
      source: [{x:698,y:285},{x:1191,y:285},{x:1191,y:786},{x:698,y:786}],
      target: [{x:640,y:220},{x:1280,y:220},{x:1280,y:860},{x:640,y:860}],
      center: {x:960,y:540}, radius: 320, points: [],
      clip: 'ellipse(17.2% 30.6% at 50% 50%)', knowledgeScale: .95,
      feedback: [
        {text:'Yuvarlak çizgiyi takip etmeye devam et.',audio:'daire-ilk'},
        {text:'Harika gidiyorsun! Dairenin etrafında ilerliyorsun.',audio:'daire-orta'},
        {text:'Haydi, az kaldı! Başladığın yere doğru ilerle.',audio:'daire-son'},
        {text:'Dairemizi tamamladın!',audio:'daire-tamamlandi'}
      ],
      facts: ['<strong>Köşesi yoktur.</strong>','<strong>Düz kenarı yoktur.</strong>','<strong>Yuvarlak</strong> bir şekildir.','Saatin yüzü <strong>daire biçimindedir.</strong>'],
      speech: 'Bu bir daire. Dairenin köşesi ve düz kenarı yoktur. Yuvarlak bir şekildir. Saatin yüzü daire biçimindedir.', factsAudio: 'daire-bilgiler'
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SHAPE_ACTIVITIES;
})(typeof window === 'undefined' ? globalThis : window);
