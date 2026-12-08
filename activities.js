(function (root) {
  const common = [
    { text: 'Birinci kenarımızı çizdin!', audio: 'kenar-1' },
    { text: 'Harika gidiyorsun! İkinci kenar da tamam.', audio: 'kenar-2' }
  ];
  root.SHAPE_ACTIVITIES = [
    {
      id: 'dikdortgen', name: 'Dikdörtgen', title: 'Bu bir dikdörtgen!', stop: 14.5, resume: 14.94,
      image: 'assets/dikdortgen-duz.jpg', alt: 'Dikdörtgen biçimindeki mavi defter kapağı', type: 'polygon',
      source: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      target: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      points: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      clip: 'inset(15.2% 17.5% 15.2% 17.5% round 8px)', knowledgeScale: .58,
      feedback: [...common, {text:'Haydi, az kaldı! Üçüncü kenarı da çizdin.',audio:'kenar-3'}, {text:'Dikdörtgenimizi tamamladın!',audio:'tamamlandi'}],
      facts: ['<strong>Dört düz kenarı</strong> ve <strong>dört köşesi</strong> vardır.','<strong>Karşılıklı kenarları</strong> aynı uzunluktadır.','Bu kapakta <strong>iki uzun kenar</strong> ve <strong>iki kısa kenar</strong> görüyoruz.'],
      speech: 'Bu bir dikdörtgen. Dört düz kenarı ve dört köşesi vardır. Karşılıklı kenarları aynı uzunluktadır. Bu kapakta iki uzun kenar ve iki kısa kenar görüyoruz.', factsAudio: 'bilgiler'
    },
    {
      id: 'kare', name: 'Kare', title: 'Bu bir kare!', stop: 29.5, resume: 29.98,
      instruction: 'Bu hangi şekle benziyor? Haydi, çizimi tamamla ve şeklimizi bul.', instructionAudio: 'kare-yonerge',
      image: 'assets/kare-yeni-kare.jpg', alt: 'Atık kutusunun üzerindeki kare levha', type: 'polygon',
      source: [{x:649,y:281},{x:1268,y:270},{x:1268,y:902},{x:650,y:888}],
      target: [{x:560,y:140},{x:1360,y:140},{x:1360,y:940},{x:560,y:940}],
      points: [{x:560,y:140},{x:1360,y:140},{x:1360,y:940},{x:560,y:940}],
      clip: 'inset(11.8% 28.5% 11.8% 28.5% round 6px)', knowledgeScale: .72,
      feedback: [{text:'Birinci kenarı çizdin!',audio:'kare-kenar-1'}, {text:'Harika gidiyorsun! İkinci kenar da tamam.',audio:'kare-kenar-2'}, {text:'Haydi, az kaldı!',audio:'kare-kenar-3'}, {text:'Karemizi tamamladın!',audio:'kare-tamamlandi'}],
      facts: ['Karenin <strong>dört düz kenarı</strong> ve <strong>dört köşesi</strong> vardır.','<strong>Bütün kenarları</strong> aynı uzunluktadır.','Kareyi çevirsek de <strong>kare olarak kalır.</strong>'],
      speech: 'Bu bir kare. Karenin dört düz kenarı ve dört köşesi vardır. Bütün kenarları aynı uzunluktadır. Kareyi çevirsek de kare olarak kalır.', factsAudio: 'kare-bilgiler'
    },
    {
      id: 'ucgen', name: 'Üçgen', title: 'Bu bir üçgen!', stop: 39.5, resume: 40.06,
      instruction: 'Bu hangi şekle benziyor? Haydi, kenarları takip et ve çizimi tamamla.', instructionAudio: 'ucgen-yonerge',
      image: 'assets/ucgen-kare.jpg', alt: 'Yerde duran üçgen gövdeli sarı uçurtma', type: 'polygon',
      source: [{x:239,y:76},{x:1643,y:76},{x:1643,y:828},{x:239,y:828}],
      target: [{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}],
      points: [{x:966,y:180},{x:1560,y:900},{x:360,y:900}],
      clip: 'polygon(50.3% 15.5%,82% 84.5%,18% 84.5%)', knowledgeScale: .58,
      feedback: [{text:'Birinci kenarı çizdin!',audio:'ucgen-kenar-1'}, {text:'İkinci kenar da tamam. Şimdi son kenarı çiz!',audio:'ucgen-kenar-2'}, {text:'Harika, şeklimizi buldun! Bu bir üçgen!',audio:'ucgen-tamamlandi'}],
      facts: ['Üçgenin <strong>üç düz kenarı</strong> ve <strong>üç köşesi</strong> vardır.','Üç kenarı birleşip <strong>kapalı bir şekil</strong> oluşturur.','Bu uçurtmanın gövdesi <strong>üçgen biçimindedir.</strong>'],
      speech: 'Üçgenin üç düz kenarı ve üç köşesi vardır. Üç kenarı birleşip kapalı bir şekil oluşturur. Bu uçurtmanın gövdesi üçgen biçimindedir.', factsAudio: 'ucgen-bilgiler'
    },
    {
      id: 'daire', name: 'Daire', title: 'Bu bir daire!', stop: 54.5, resume: 55.04,
      instruction: 'Bu hangi şekle benziyor? Haydi, saatin yüzünün etrafındaki çizgiyi takip et.', instructionAudio: 'daire-yonerge',
      image: 'assets/daire-kare.jpg', alt: 'Kaan’ın bileğindeki saatin daire biçimindeki yüzü', type: 'circle',
      source: [{x:698,y:285},{x:1191,y:285},{x:1191,y:786},{x:698,y:786}],
      target: [{x:640,y:220},{x:1280,y:220},{x:1280,y:860},{x:640,y:860}],
      center: {x:960,y:540}, radius: 320, points: [],
      clip: 'ellipse(17.2% 30.6% at 50% 50%)', knowledgeScale: .95,
      feedback: [
        {text:'Yuvarlak çizgiyi takip etmeye devam et.',audio:null},
        {text:'Harika gidiyorsun! Dairenin etrafında ilerliyorsun.',audio:null},
        {text:'Az kaldı! Çizgiyi başladığın noktaya kadar sürdür.',audio:'daire-son'},
        {text:'Harika, şeklimizi buldun! Bu bir daire!',audio:'daire-tamamlandi'}
      ],
      facts: ['Daire <strong>yuvarlak bir şekildir.</strong>','<strong>Köşesi</strong> ve <strong>düz kenarı yoktur.</strong>','Saatin yüzü <strong>daire biçimindedir.</strong>'],
      speech: 'Daire yuvarlak bir şekildir. Köşesi ve düz kenarı yoktur. Saatin yüzü daire biçimindedir.', factsAudio: 'daire-bilgiler'
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SHAPE_ACTIVITIES;
})(typeof window === 'undefined' ? globalThis : window);
