/**
 * Centralized Store Configuration
 * Edit values here to rebrand or customize prices, FAQs, reels, and chat answers.
 */
window.STORE_CONFIG = {
  brandFirst: 'Bujji',
  brandSecond: 'Explains',
  productTitle: 'Telugu Reel Kit',
  supportEmail: 'hello@bujjiexplains.example',
  creatorName: 'Bujji Explains Team',
  creatorLocation: 'Hyderabad, Telangana',
  price: 499,
  originalPrice: 2999,
  currency: '₹',
  // Supabase public connection settings (safe to expose in browser; never put secret keys here)
  supabase: {
    url: 'https://vlphcgbqboimrbdgibnl.supabase.co',
    publishableKey: 'sb_publishable_lIaDNI8Rcg9S514Vu_syBg_PnYd1pHz'
  },
  // Set offer duration in seconds from first page load (e.g. 18h 25m 28s = 66328)
  offerSecondsRemaining: 18 * 3600 + 25 * 60 + 28,
  reels: [
    {
      id: 'kodi-guddu',
      title: 'Kodi mundha? Guddu mundha? Science cheppina nijam!',
      category: '3D · Science',
      badge: 'Made with this kit',
      caption: 'Made with this kit.',
      subtitle: '',
      image: 'assets/kodi-guddu-poster.jpg',
      video: 'assets/kodi-guddu.mp4',
      accent: true,
      note: 'Real 3D Telugu explainer reel with word-by-word captions and voiceover.'
    },
    {
      id: 'elephant-rope',
      title: 'Intha pedda enuguni oka sannani thaadu ela aapindi?',
      category: '3D · Story',
      badge: 'Made with this kit',
      caption: 'Made with this kit.',
      subtitle: '',
      image: 'assets/elephant-rope-poster.jpg',
      video: 'assets/elephant-rope.mp4',
      accent: true,
      note: 'Real 3D Telugu explainer reel telling the elephant and the thin rope story.'
    },
    {
      id: 'delivery-boy',
      title: 'Aa navvu venuka unna noppi — Respect Delivery Boys',
      category: '3D · Story',
      badge: 'Made with this kit',
      caption: 'Made with this kit.',
      subtitle: '',
      image: 'assets/delivery-boy-poster.jpg',
      video: 'assets/delivery-boy.mp4',
      accent: true,
      note: 'Real 3D Telugu emotional explainer reel with voiceover and word-by-word captions.'
    }
  ],
  faqs: [
    {
      q: 'Do I need editing or coding skills?',
      a: 'No. You type what you want in plain words and your AI app does the work.'
    },
    {
      q: 'What do I need?',
      a: 'On a computer: Mac or Windows, Google Chrome, and an AI app that can work with files and run commands, such as Claude Code or Codex. Only a phone: the Claude app with a Pro plan, or Google Antigravity, which has a free plan with a daily limit. The AI apps have their own plans. An ElevenLabs voice needs its own account.'
    },
    {
      q: 'How does the Instagram and YouTube automation work?',
      a: 'You set it up one time. Then your AI app makes a reel each day, posts it at the time you choose and replies to simple comments. At first, every reel waits for your OK. Comments about money, complaints or anything sensitive are left for you.'
    },
    {
      q: 'What does the automation need?',
      a: 'A computer. It does not work with only a phone. You also need a paid AI plan that can run tasks at set times, such as Claude. An AI voice account, such as ElevenLabs. A YouTube channel, a professional Instagram account, or both. Your computer must be on, awake and online with the AI app open. You sign in to Google and Meta yourself. Keep about an hour for the first setup.'
    },
    {
      q: 'How do I get the kit after paying?',
      a: 'The download page opens right after payment. There is no sign-in. You get one ZIP with the computer kit and the mobile kit. On a phone, you can also download only the files for your app.'
    },
    {
      q: 'I already bought the kit. How do I download it again?',
      a: 'Do not pay again. Press Download again on this website. Enter your payment ID and the email you used, then press Download the kit again. The phone files and your phone code are on the same page. Your licence code stays the same.'
    },
    {
      q: 'I paid on my phone. How do I get it on my computer?',
      a: 'Your download page has a button that copies its link. Open that link on your computer and download there. If you have only a phone, use the files under "Only have a phone?" on the same page.'
    },
    {
      q: 'I lost my licence code. What do I do?',
      a: 'Press Download again on this website. Enter your payment ID and the email you used, and you will see the same code again.'
    },
    {
      q: 'Will my reels get the same views?',
      a: 'Nobody can promise views. They depend on your topic, your page and your viewers.'
    },
    {
      q: 'Can I use it for client work?',
      a: 'Yes. One purchase is for one person, for your own work and for clients. You may not resell or share the files.'
    },
    {
      q: 'Can I use it on two computers?',
      a: 'No. Your licence code works on one computer. On a phone, it works in one Claude account. For Google Antigravity you get a phone code that works on one phone. If you change your computer, phone or Claude account, send us your payment ID and we will move it. You need the internet when you enter the code.'
    }
  ]
};
