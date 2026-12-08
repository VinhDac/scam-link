/* =============================================================
   Mọi chữ trong game nằm ở đây, mỗi thứ tiếng một khối: vi (Việt) và en (Anh).
   Muốn sửa lời thì chỉ sửa file này, nhớ sửa cả hai khối cho khớp.
   Chỗ nào có hai dòng [điện thoại, máy tính] là chữ hướng dẫn
   cho màn hình cảm ứng và cho chuột/bàn phím.
   ============================================================= */
window.CONFIG = {
  vi: {
    title: 'Chuyện của Cục Tạ',
    langLabel: 'Đổi sang tiếng Anh',
    start: ['Chạm để bắt đầu', 'Bấm để bắt đầu'],
    startNote: ['nhớ bật âm thanh nhé', 'nhớ bật loa nhé · chuột hoặc phím cách'],
    loading: 'Đang vớt hình lên…',
    next: ['chạm để tiếp', 'bấm để tiếp'],

    // Cảnh 1 · rơi xuống sông
    s1: ['Ngày xửa ngày xưa, có một cục tạ nặng trăm cân…', '…rơi tõm xuống sông.'],

    // Cảnh 2 · lưỡi câu trái tim
    s2: ['Dưới đáy sông yên tĩnh lắm. Cục Tạ ngồi chờ, chờ mãi…', 'Rồi một hôm, có lưỡi câu thả xuống. Mồi là… một trái tim.'],
    heartHint: ['Chạm vào trái tim', 'Bấm vào trái tim'],
    hooked: 'Mắc câu rồi!',

    // Cảnh 3 · kéo lên
    s3: 'Nhưng mà… nặng tận 100 cân.',
    reelHint: ['Chạm liên tục để kéo lên!', 'Bấm liên tục để kéo lên!'],
    reelSub: ['', 'chuột hoặc phím cách'],
    reelLines: ['Hự… nặng quá…', 'Cố lên…!', 'Sắp được rồi!'],
    pout: 'Hứ!',

    // Cảnh 4 · trên bờ (lời của anh)
    bank: [
      'Hộc… hộc… nặng thật đấy.',
      'Nhưng mà câu được rồi nhé.',
      'Thứ Hai này anh tốt nghiệp.',
      'Mũ có rồi, áo có rồi, bằng cũng có rồi.',
      'Chỉ còn thiếu mỗi cục tạ của anh thôi.',
    ],

    // Thiệp mời
    card: {
      banner: 'Thư mời',
      lead: 'Lễ tốt nghiệp của anh',
      day: 'Thứ Hai, 14.12.2026',
      time: '15:00',
      venue: 'Royal Holloway, University of London',
      note: 'Quầy vé cho khách mở lúc 13:30, hai đứa mình đi sớm nhé.',
      question: 'Em đi cùng anh nhé?',
      yes: ['Có', 'Có luôn'],
      no: 'Không',
      noGone: 'Ơ… “Không” chìm xuống sông rồi.',
    },

    // Màn cuối
    end: {
      top: 'Hẹn em',
      day: 'Thứ Hai 14.12 · 15:00',
      venue: 'Royal Holloway',
      note: 'Chụp màn hình này gửi anh làm bằng chứng nhé.',
      again: 'Chơi lại',
    },
  },

  en: {
    title: 'The Tale of Cục Tạ',
    langLabel: 'Switch to Vietnamese',
    start: ['Tap to start', 'Click to start'],
    startNote: ['turn your sound on', 'turn your sound on · mouse or space bar'],
    loading: 'Fishing up the pictures…',
    next: ['tap to continue', 'click to continue'],

    s1: ['Once upon a time, there was a hundred-kilo weight…', '…that went plop! into the river.'],

    s2: ['The riverbed was very quiet. Cục Tạ sat and waited, and waited…', 'Then one day, a fishing hook came down. The bait was… a heart.'],
    heartHint: ['Tap the heart', 'Click the heart'],
    hooked: 'Hooked!',

    s3: 'But… that’s a whole hundred kilos.',
    reelHint: ['Keep tapping to reel in!', 'Keep clicking to reel in!'],
    reelSub: ['', 'mouse or space bar'],
    reelLines: ['Oof… so heavy…', 'Come on…!', 'Almost there!'],
    pout: 'Hmph!',

    bank: [
      'Huff… puff… you really are heavy.',
      'But hey, I caught you.',
      'I’m graduating this Monday.',
      'Got the cap, got the gown, got the degree.',
      'All that’s missing is my Cục Tạ.',
    ],

    card: {
      banner: 'Invitation',
      lead: 'My graduation ceremony',
      day: 'Monday, 14 Dec 2026',
      time: '3:00 pm',
      venue: 'Royal Holloway, University of London',
      note: 'The guest ticket desk opens at 1:30 pm, so let’s go early.',
      question: 'Will you come with me?',
      yes: ['Yes', 'Of course!'],
      no: 'No',
      noGone: 'Oops… “No” sank into the river.',
    },

    end: {
      top: 'It’s a date',
      day: 'Mon 14 Dec · 3 pm',
      venue: 'Royal Holloway',
      note: 'Screenshot this and send it to me as proof.',
      again: 'Play again',
    },
  },
};
