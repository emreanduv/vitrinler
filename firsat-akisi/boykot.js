// Boykot listeleri — üçüncü taraf kaynaklardan alınan marka adları (04.10.2026).
// Fırsat Akışı bu listelerin doğruluğunu doğrulamaz; yalnız “şu kaynakta şu adla yer alıyor” bilgisini gösterir.
// Eşleşme: mağaza adında her ad; kampanya başlığında yalnız 5+ harfli ve genel kelime olmayan adlar.
window.BOYKOT_KAYNAKLARI = [
  { id:'boykotco', name:'boykot.co', url:'https://www.boykot.co/', checked:'2026-10-04', brands:[
    // Giyim - Tekstil
    'Puma','Adidas','H&M','Skechers','Nike','New Balance','Mango','Lacoste','Zara','Madame Coco','Reebok','IMANNOOR','Vakko','Pierre Cardin Home','Asics','GS Store','Converse','Pull&Bear','Bershka','Tommy Hilfiger','The North Face','Fenerium','Taç','Levis','Gap','Victorias Secret','Victoria\'s Secret','Dior','Merrell','Massimo Dutti','Timberland','Nautica','Giorgio Armani','Hugo Boss','Fila','Chanel','Champion','Cacharel','Marks & Spencer','Ralph Lauren','Linens','Louis Vuitton','Tory Burch','Diesel','Colorado','Fendi','DKNY','Tiffany & Co.','American Eagle','Banana Republic',
    // Teknoloji
    'Philips','Apple','Samsung','Vestel','Bosch','Amazon','Spotify','Netflix','Temu','Siemens','Google','Instagram','WhatsApp','Profilo','LG','Duracell','Sony','HP','Microsoft','Grundig','Telegram','Regal','Uber','Nvidia','Dell','Intel','Twitter','Facebook','Meta','Zoom','Moovit','Linkedin','eBay','Windsor','Yahoo','Paramount','Cloudflare','Tripadvisor','Motorola','IBM','Oracle','Xerox','Cisco','Fiverr','Skype','Waze','Threads','Atlassian','Salesforce',
    // Kişisel bakım · kozmetik
    'Sensodyne','Colgate','Gratis','Hacı Şakir','Elidor','Parodontax','Braun','Rexona','Clear','Dove','Blendax','Neutrogena','Gliss','Garnier','Gillette','Axe','Calvin Klein','Palette','La Roche-Posay','Elseve','Loreal','L\'Oreal Paris','Derby','Koleston','Old Spice','Vichy','Le Petit Marseillais','Bebelac','Bepanthol','Schwarzkopf','MAC','Listerine','Vaseline','Maybelline','Prima','Clinique','Aveeno','Clean & Clear','Urban Decay','Permatik','OGX','Lancome','The Ordinary','Glade','Kiehl\'s','Estee Lauder','Canbebe','Diadermine','Johnson&Johnson','Kerastase','Igora Royal','Syoss','Bath & Body Works','Bobbi Brown','Nutricia','Tom Ford Beauty','Taft','Kylie Cosmetics','CloseUp','Sabon','Huggies','Max Factor','Givenchy','Pampers','Aquafresh','Epilady','Biotherm','Moroccanoil','Milupa','Aveda','Jo Malone','Tampax','Scholl','La Mer','Blend-a-med','Wash & Go','Piz Buin','Helena Rubinstein','Smashbox','Nivea','Yves Rocher','Head & Shoulders','Head and Shoulders','CeraVe','NYX','Sudocrem','Fenty Beauty','Benefit Cosmetics','Olay','Aesop',
    // Süpermarket
    'A101','Şok','Metro Grossmarket','Bim','Carrefour','Bizim','Trendyol Go','Lidl','Kaufland','Walmart',
    // İşletme
    'Trendyol','MNG Kargo','Disney','Cartoon Network','Amazon Prime','Caterpillar','Whiskas','Mattel','Royal Canin','Remax','HD İskender','DHL','National Geographic','Universal Music','Gourmet Gold','Cesar','Flora','Pro Plan','UPS','Purina','Sheba','Live Nation','Ceresit','Loctite','Catsan','Priceline','Cheapflights',
    // Finans
    'Yapı Kredi','Mastercard','Visa','Morgan Stanley','TEB','ING Bank','Binance','JPMorgan','BlackRock','Maestro','Masterpass','American Express','HSBC','BNP Paribas','Bank of America','Deutsche Bank','Goldman Sachs','Citibank',
    // Kahve · içecek
    'Kahve Dünyası','Jacobs','Tchibo','Cafe Crown','Starbucks','Coffy','Illy','Nespresso','Caribou','Lavazza','Dolce Gusto','Costa Coffee','Coffee Mate','Tassimo','Dost Süt','Sırma','Red Bull','Hayat Su','Erikli','Fuse Tea','Cappy','Caprisun','Monster','Akmina','Tropicana','Schweppes','7up','Sting','Volvic','Mirinda','Dr Pepper','Nestle Pure Life','Mountain Dew','Perrier','Aquarius',
    // Oyuncak · medya · enerji · otomotiv
    'Lego','Hot Wheels','Hello Kitty','Barbie','Hasbro','Fisher Price','Matchbox','YouTube','TV8','NOW TV','BluTV','HBO','CNN','Warner Bros','Fox TV','BabyTV','Xbox','Disney Junior','Nat Geo Wild',
    'Petrol Ofisi','Shell','Opet','Zorlu Holding','BP','Sunpet','Socar','ExxonMobil',
    'Hyundai','Volkswagen','BMW','Mercedes-Benz','Tesla','Volvo','Kia','Audi','SEAT','Aygaz','Porsche','Hidromek','JCB',
    // Gıda
    'Ülker','İçim','Popeyes','Algida','Komili','Dost Yoğurt','Çerezza','Pepsi','Lipton','Domino\'s','Superfresh','Yedigün','Birşah','Komagene','Nestle','Ferrero','Milka','Nescafe','Doritos','Coca Cola','Coca-Cola','Doğadan','Kinder','Lays','Lay\'s','Heinz','Vivident','Dardanel','Burger King','Fruko','Nutella','Magnum','Köfteci Yusuf','Sbarro','KFC','Danone','Fanta','Calve','Knorr','McDonald\'s','Mutlu Makarna','Ruffles','Olips','Namet','Cheetos','Snickers','McVities','Sprite','Aytaç','Unilever','Pringles','Activia','Yıldız Holding','Mentos','Carte Dor','Börgır','Alpella','Subway','Nesquik','Aptamil','7Days','Maraş Dövme','Tikveşli','Solgar','Pizza Hut','Damla','Godiva','Toblerone','Twix','Krispy Kreme','Oreo','PepsiCo','Mondelez','Becel','Bounty','Hellmann\'s','Powerade','M&M\'s','Papa John\'s','Alpro','Mövenpick','Evian','KitKat','Gerber','Cadbury','Skittles','Nestea','Belvita','Taco Bell','Quaker','Maltesers','Actimel','Gatorade','Halls'
  ]},
  { id:'boykoturunleri', name:'boykoturunleri.com.tr', url:'https://boykoturunleri.com.tr/', checked:'2026-10-04', brands:[
    'Disney','Pizza Hut','Oreo','Pepsi','Mondelez','Snickers','Lays','Sprite','Cappy','Doritos','Haribo','Nestle','Popeyes','Burger King','Domino\'s','L\'Oreal Paris','La Roche-Posay','MAC','Maybelline','Simple','Yves Saint Laurent','Nivea','Neutrogena','Ariel','Axe','CeraVe','Garnier','Procter & Gamble','Pril','Elidor','Dove','Omo','Perwoll',
    'Amazon','Fiverr','Nvidia','Intel','Dell','Google','Adidas','Puma','Skechers','Lacoste','Chanel','Louis Vuitton','Zara','Caterpillar','HSBC','Mastercard','Visa','Payoneer','Deutsche Bank','ING Bank','PayPal','Airbnb','Toyota','Mercedes-Benz','BMW'
  ]}
];
