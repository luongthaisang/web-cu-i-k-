"use strict";
const FILM_IMAGE_PLACEHOLDER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><rect width="600" height="900" fill="#071b3d"/><rect x="38" y="38" width="524" height="824" rx="24" fill="#0d2c5c" stroke="#27c5e8" stroke-width="4"/><circle cx="300" cy="350" r="100" fill="#0878d1"/><path d="M263 287v126l108-63z" fill="#ffffff"/><text x="300" y="530" fill="#ffffff" font-family="system-ui, sans-serif" font-size="32" text-anchor="middle">ẢNH PHIM</text><text x="300" y="580" fill="#27c5e8" font-family="system-ui, sans-serif" font-size="22" text-anchor="middle">MINH HỌA</text></svg>',
)}`;
const filmImageFallbackElements = new WeakSet();
const posterThemeVariants = {
  suspense: [
    { start: "#64214f", end: "#10132f", accent: "#ff665c", secondary: "#ffd078" },
    { start: "#47234d", end: "#091b34", accent: "#ff8a5b", secondary: "#caa6ff" },
    { start: "#713b32", end: "#111a34", accent: "#f2b554", secondary: "#ff827a" },
  ],
  mystery: [
    { start: "#185d61", end: "#0a1930", accent: "#e9c46a", secondary: "#7ce0d2" },
    { start: "#245c78", end: "#10182f", accent: "#ffb454", secondary: "#91e8db" },
  ],
  romance: [
    { start: "#762b62", end: "#211039", accent: "#ff91b5", secondary: "#ffd98e" },
    { start: "#85384f", end: "#24112f", accent: "#ffbd69", secondary: "#ffa7ce" },
  ],
  animation: [
    { start: "#168c86", end: "#08344d", accent: "#ffe066", secondary: "#9af2bf" },
    { start: "#2876a0", end: "#073845", accent: "#ffb84d", secondary: "#a8f0c6" },
  ],
  family: [
    { start: "#a95128", end: "#172b52", accent: "#ffd166", secondary: "#70dfc0" },
    { start: "#74501d", end: "#102d4d", accent: "#ffdf70", secondary: "#8bd7ff" },
  ],
  scienceFiction: [
    { start: "#164f9b", end: "#091634", accent: "#5ce1ff", secondary: "#b4a0ff" },
    { start: "#214f89", end: "#101332", accent: "#85f0e2", secondary: "#ffc45e" },
  ],
  fantasy: [
    { start: "#593c91", end: "#151139", accent: "#72e0d5", secondary: "#ffc857" },
    { start: "#354a95", end: "#11152f", accent: "#ffd166", secondary: "#ff8c73" },
  ],
  adventure: [
    { start: "#a14b22", end: "#14284b", accent: "#ffbc70", secondary: "#80e1d3" },
    { start: "#89502a", end: "#162345", accent: "#ffe16d", secondary: "#9ce4d2" },
  ],
};

function stablePosterHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 3266489909);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function normalizePosterGenre(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

function getPosterThemeKey(genre) {
  const normalizedGenre = normalizePosterGenre(genre);
  if (/kinh di|giat gan/.test(normalizedGenre)) return "suspense";
  if (/bi an|tam ly/.test(normalizedGenre)) return "mystery";
  if (/tinh cam|am nhac/.test(normalizedGenre)) return "romance";
  if (/hoat hinh/.test(normalizedGenre)) return "animation";
  if (/gia dinh/.test(normalizedGenre)) return "family";
  if (/khoa hoc vien tuong/.test(normalizedGenre)) return "scienceFiction";
  if (/gia tuong/.test(normalizedGenre)) return "fantasy";
  if (/phieu luu|hanh dong/.test(normalizedGenre)) return "adventure";
  return "fantasy";
}

function escapePosterText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapPosterTitle(title, maximumCharacters = 16) {
  const lines = [];
  let line = "";
  String(title).split(/\s+/).forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && candidate.length > maximumCharacters) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function createPosterArtworkShapes(seed, theme) {
  const centerX = 110 + seed % 380;
  const centerY = 95 + (seed >>> 8) % 290;
  const radius = 105 + (seed >>> 16) % 115;
  const style = seed % 5;

  if (style === 0) {
    return `<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="none" stroke="${theme.accent}" stroke-width="3" opacity=".78"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.68)}" fill="none" stroke="${theme.secondary}" stroke-width="2" opacity=".72"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.34)}" fill="${theme.accent}" opacity=".23"/><path d="M0 ${centerY + 120} Q300 ${centerY - 90} 600 ${centerY + 85}" fill="none" stroke="${theme.secondary}" stroke-width="5" opacity=".5"/>`;
  }

  if (style === 1) {
    const stripes = Array.from({ length: 9 }, (_, index) => {
      const x = -180 + index * 105 + (seed % 37);
      return `<path d="M${x} 475 L${x + 330} 0" fill="none" stroke="${index % 2 ? theme.secondary : theme.accent}" stroke-width="${index % 3 === 0 ? 13 : 5}" opacity="${index % 2 ? ".36" : ".62"}"/>`;
    }).join("");
    return `${stripes}<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${theme.secondary}" opacity=".14"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.72)}" fill="none" stroke="${theme.accent}" stroke-width="3" opacity=".8"/>`;
  }

  if (style === 2) {
    const rays = Array.from({ length: 18 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 18;
      const x = centerX + Math.cos(angle) * 390;
      const y = centerY + Math.sin(angle) * 390;
      return `<path d="M${centerX} ${centerY} L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${index % 2 ? theme.accent : theme.secondary}" stroke-width="${index % 3 === 0 ? 7 : 3}" opacity="${index % 2 ? ".38" : ".58"}"/>`;
    }).join("");
    return `${rays}<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${theme.start}" stroke="${theme.accent}" stroke-width="5"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.63)}" fill="${theme.secondary}" opacity=".28"/>`;
  }

  if (style === 3) {
    const rotation = seed % 70 - 35;
    return `<ellipse cx="${centerX}" cy="${centerY}" rx="${radius + 45}" ry="${Math.round(radius * 0.53)}" transform="rotate(${rotation} ${centerX} ${centerY})" fill="none" stroke="${theme.accent}" stroke-width="4" opacity=".8"/><ellipse cx="${centerX}" cy="${centerY}" rx="${radius + 5}" ry="${Math.round(radius * 0.3)}" transform="rotate(${-rotation} ${centerX} ${centerY})" fill="none" stroke="${theme.secondary}" stroke-width="3" opacity=".75"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.42)}" fill="${theme.accent}" opacity=".42"/><circle cx="${centerX + radius + 20}" cy="${centerY - 35}" r="15" fill="${theme.secondary}"/>`;
  }

  return `<path d="M0 ${centerY - 70} Q${centerX - 90} ${centerY - 210} 600 ${centerY - 35} L600 ${centerY + 95} Q${centerX + 35} ${centerY + 220} 0 ${centerY + 70}Z" fill="${theme.accent}" opacity=".24"/><path d="M${centerX} ${centerY - radius} L${centerX + radius} ${centerY} L${centerX} ${centerY + radius} L${centerX - radius} ${centerY}Z" fill="none" stroke="${theme.secondary}" stroke-width="5" opacity=".8"/><circle cx="${centerX}" cy="${centerY}" r="${Math.round(radius * 0.46)}" fill="${theme.accent}" opacity=".48"/>`;
}

function createFilmPosterPlaceholder(film, variantIndex) {
  const themeKey = getPosterThemeKey(film.genre);
  const variants = posterThemeVariants[themeKey] ?? posterThemeVariants.fantasy;
  const theme = variants[variantIndex % variants.length];
  const seed = stablePosterHash(`${film.id}|${themeKey}|${variantIndex}`);
  const titleLines = wrapPosterTitle(film.title);
  const titleStartY = 558 - (titleLines.length - 1) * 58;
  const titleMarkup = titleLines.map((line, index) => (
    `<tspan x="300" dy="${index === 0 ? 0 : 58}">${escapePosterText(line)}</tspan>`
  )).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" role="img" aria-label="Poster minh họa ${escapePosterText(film.title)}"><defs><linearGradient id="bg-${seed}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${theme.start}"/><stop offset="1" stop-color="${theme.end}"/></linearGradient><linearGradient id="veil-${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06152f" stop-opacity=".12"/><stop offset="1" stop-color="#06152f" stop-opacity=".9"/></linearGradient><pattern id="dots-${seed}" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="${theme.secondary}" opacity=".35"/></pattern></defs><rect width="600" height="900" fill="url(#bg-${seed})"/><rect width="600" height="505" fill="url(#dots-${seed})" opacity=".52"/><circle cx="${80 + seed % 440}" cy="${70 + (seed >>> 7) % 330}" r="${120 + (seed >>> 15) % 120}" fill="${theme.accent}" opacity=".18"/><path d="M0 0H600V490Q300 630 0 485Z" fill="${theme.secondary}" opacity=".08"/>${createPosterArtworkShapes(seed, theme)}<rect y="390" width="600" height="510" fill="url(#veil-${seed})"/><rect x="30" y="405" width="540" height="390" rx="28" fill="#06152f" opacity=".88" stroke="${theme.secondary}" stroke-width="2" stroke-opacity=".65"/><text x="300" y="${titleStartY}" fill="#ffffff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif" font-size="48" font-weight="850" text-anchor="middle" letter-spacing=".2">${titleMarkup}</text><text x="300" y="650" fill="#eff6ff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif" font-size="23" font-weight="650" text-anchor="middle">${escapePosterText(film.genre)}</text><text x="300" y="692" fill="#eff6ff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif" font-size="23" font-weight="650" text-anchor="middle">${film.durationMinutes} PHÚT</text><path d="M185 738H415" stroke="${theme.accent}" stroke-width="3" stroke-linecap="round" opacity=".9"/><text x="300" y="862" fill="#eff6ff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif" font-size="20" font-weight="800" text-anchor="middle" letter-spacing="2">ẢNH PHIM — MINH HỌA</text><rect x="18" y="18" width="564" height="864" rx="26" fill="none" stroke="#ffffff" stroke-opacity=".3" stroke-width="2"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const films = [
  {
    id: "trai-buon-nguoi",
    title: "Trại Buôn Người",
    genre: "Tâm lý, giật gân",
    durationMinutes: 124,
    synopsis: "Một nhóm người cùng tìm cách thoát khỏi đường dây buôn người và giành lại tự do.",
    status: "đang chiếu",
    image: "assets/trại buôn người Poster.jpg",
    videoSrc: "assets/Trailer -Trại buôn người- - dán nhãn 18+, ra rạp từ ngày 25-9.mp4",
  },
  {
    id: "shaun-the-sheep-quai-la-ghe-nha",
    title: 'Shaun The Sheep: "Quái Lạ" Ghé Nhà',
    genre: "Hoạt hình, hài hước, phiêu lưu",
    durationMinutes: 108,
    synopsis: "Shaun và đàn cừu đối mặt với một vị khách lạ trong chuyến phiêu lưu hài hước tại trang trại.",
    status: "đang chiếu",
    image: "assets/poster-shaun-the-sheep-quai-la-ghe-nha.jpg",
    videoSrc: "assets/SHAUN THE SHEEP- -QUÁI LẠ- GHÉ NHÀ - OFFICIAL TRAILER - KCTR- 16.10.2026.mp4",
  },
  {
    id: "quy-an-tang-4-ho-tinh",
    title: "Quỷ Ăn Tạng 4: Hổ Tinh",
    genre: "Kinh dị",
    durationMinutes: 96,
    synopsis: "Cuộc đối đầu với hổ tinh mở ra nỗi kinh hoàng ẩn trong bóng tối.",
    status: "đang chiếu",
    image: "assets/poster-quy-an-tang-4-ho-tinh.jpg",
    videoSrc: "assets/QUỶ ĂN TẠNG 4- HỔ TINH - TEASER TRAILER - Dự kiến khởi chiếu- 09.10.2026.mp4",
  },
  {
    id: "an-mang-xem-hoan-hao",
    title: "Án Mạng Xém Hoàn Hảo",
    genre: "Tâm lý, tình cảm",
    durationMinutes: 119,
    synopsis: "Một vụ án mạng tưởng đã sáng tỏ dần hé lộ những tình tiết bất ngờ.",
    status: "đang chiếu",
    image: "assets/poster-an-mang-xem-hoan-hao.jpg",
    videoSrc: "assets/ÁN MẠNG XÉM HOÀN HẢO trailer - KC- 09.10.2026.mp4",
  },
  {
    id: "doi-ban-hanh-tinh",
    title: "Người Nhện Khởi Đầu Mới",
    genre: "Hành động, phiêu lưu",
    durationMinutes: 101,
    synopsis: "Người Nhện đối mặt với thử thách mới và bảo vệ thành phố trước những mối đe dọa bất ngờ.",
    status: "đang chiếu",
    image: "assets/người nhện khởi đầu mới.jpg",
    videoSrc: "assets/NGƯỜI NHỆN- KHỞI ĐẦU MỚI - TRAILER - Khởi chiếu ngày 31.07.2026.mp4",
  },
  {
    id: "vuon-may-bay",
    title: "Avengers: Ngày Tận Thế",
    genre: "Hành động, khoa học viễn tưởng",
    durationMinutes: 103,
    synopsis: "Các siêu anh hùng hợp sức trước mối đe dọa có thể thay đổi vận mệnh thế giới.",
    status: "sắp chiếu",
    image: "assets/avengers ngày tận thế.jpg",
    videoSrc: "assets/Avengers- Doomsday - Trailer 2 - Dự Kiến Khởi Chiếu 18.12.2026.mp4",
  },
  {
    id: "mat-ma-thuy-trieu",
    title: "Doraemon: Lâu Đài Dưới Biển",
    genre: "Hoạt hình, phiêu lưu",
    durationMinutes: 132,
    synopsis: "Doraemon và những người bạn bước vào chuyến phiêu lưu kỳ thú dưới đáy biển.",
    status: "sắp chiếu",
    image: "assets/doraemon lâu dài dưới biển.jpg",
    videoSrc: "assets/[Trailer] Doraemon Movie 2026- Nobita Và Lâu Đài Dưới Đáy Biển Khởi Chiếu 22.05.2026.mp4",
  },
  {
    id: "nguoi-giu-anh-sang",
    title: "Avatar 3",
    genre: "Khoa học viễn tưởng, phiêu lưu",
    durationMinutes: 116,
    synopsis: "Cuộc hành trình trên Pandora mở ra những thử thách và xung đột mới.",
    status: "sắp chiếu",
    image: "assets/avatar 3.jpg",
    videoSrc: "assets/Trailer chính thức của Avatar- Fire and Ash (Avatar 3).mp4",
  },
  {
    id: "chuyen-tau-khong-gio",
    title: "Meitantei Conan Movie 29: Highway no Datenshi",
    genre: "Hoạt hình, trinh thám, hành động",
    durationMinutes: 110,
    synopsis: "Conan lần theo manh mối của một vụ án bí ẩn xảy ra trên đường cao tốc.",
    status: "sắp chiếu",
    image: "assets/Meitantei Conan Movie 29 Highway no Datenshi.jpg",
    videoSrc: "assets/Conan Movie 29 Highway no Datenshi.mp4",
  },
  {
    id: "hanh-trinh-qua-dai-ngan-ha",
    title: "Án Mạng Karaoke",
    genre: "Trinh thám, kinh dị",
    durationMinutes: 118,
    synopsis: "Một vụ án xảy ra quanh phòng karaoke dần hé lộ những bí mật chết người.",
    status: "sắp chiếu",
    image: "assets/án mạng karaike.jpg",
    videoSrc: "assets/ÁN MẠNG KARAOKE - MAIN TRAILER - DỰ KIẾN KHỞI CHIẾU 02.10.2026.mp4",
  },
];

const watchPreviewFilms = [
  {
    id: "thanh-pho-tren-may",
    title: "Chàng Mèo Mang Mũ",
    genre: "Gia đình, hài hước, phiêu lưu",
    durationMinutes: 105,
    synopsis: "Một chú mèo tinh nghịch mang đến những trò vui bất ngờ cho hai anh em.",
    status: "sắp chiếu",
    image: "assets/chàng mèo mang mũ.jpg",
    videoSrc: "assets/CHÀNG MÈO MANG MŨ - Trailer chính thức - Dự kiến khởi chiếu 06.11.2026.mp4",
  },
  {
    id: "cuoc-dua-den-mat-trang",
    title: "Oán Linh Đòi Mạng",
    genre: "Kinh dị, bí ẩn",
    durationMinutes: 98,
    synopsis: "Một linh hồn báo oán gieo nỗi kinh hoàng cho những người liên quan đến bí mật năm xưa.",
    status: "sắp chiếu",
    image: "assets/oán linh đòi mạng.jpg",
    videoSrc: "assets/PERUMAHAN LADDALAND - Oán Linh Đòi Mạng - OFFICIAL TRAILER - KCTR- 23.10.2026.mp4",
  },
  {
    id: "bi-mat-ngoi-nha-co",
    title: "Godzilla Trừ Không",
    genre: "Khoa học viễn tưởng, hành động",
    durationMinutes: 112,
    synopsis: "Godzilla trỗi dậy và đẩy con người vào cuộc chiến sinh tồn đầy khốc liệt.",
    status: "sắp chiếu",
    image: "assets/godzilla trừ không.jpg",
    videoSrc: "assets/GODZILLA TRỪ KHÔNG trailer - KC- 06.11.2026.mp4",
  },
  {
    id: "ban-nhac-mua-he",
    title: "Cõi Nguyền",
    genre: "Kinh dị, bí ẩn",
    durationMinutes: 101,
    synopsis: "Một lời nguyền cổ xưa thức tỉnh, kéo những người trong cuộc vào chuỗi sự kiện kinh hoàng.",
    status: "sắp chiếu",
    image: "assets/cõi nguyền.jpg",
    videoSrc: "assets/CÕI NGUYỀN trailer - KC- 23.10.2026.mp4",
  },
];

const posterVariantCounts = new Map();
[...films, ...watchPreviewFilms].forEach((film) => {
  const themeKey = getPosterThemeKey(film.genre);
  const variantIndex = posterVariantCounts.get(themeKey) ?? 0;
  posterVariantCounts.set(themeKey, variantIndex + 1);
  film.placeholderImage = createFilmPosterPlaceholder(film, variantIndex);
  if (film.image === FILM_IMAGE_PLACEHOLDER) film.image = film.placeholderImage;
});

const cinemas = [
  {
    id: "rap-mau-quan-1",
    name: "Rạp Mẫu Quận 1",
    city: "TP. Hồ Chí Minh",
    address: "123 Đường Mẫu, Quận 1, TP. Hồ Chí Minh (địa chỉ minh họa)",
    screeningRooms: 6,
    amenities: ["Ghế VIP", "Phòng chiếu lớn", "Bãi giữ xe", "Quầy bắp nước"],
  },
  {
    id: "rap-mau-thu-duc",
    name: "Rạp Mẫu Thủ Đức",
    city: "TP. Hồ Chí Minh",
    address: "45 Đường Minh Họa, TP. Thủ Đức, TP. Hồ Chí Minh (địa chỉ minh họa)",
    screeningRooms: 5,
    amenities: ["Ghế VIP", "Bãi giữ xe", "Quầy bắp nước"],
  },
  {
    id: "rap-mau-cau-giay",
    name: "Rạp Mẫu Cầu Giấy",
    city: "Hà Nội",
    address: "88 Phố Ví Dụ, Quận Cầu Giấy, Hà Nội (địa chỉ minh họa)",
    screeningRooms: 7,
    amenities: ["Ghế VIP", "Phòng chiếu lớn", "Quầy bắp nước"],
  },
  {
    id: "rap-mau-hai-chau",
    name: "Rạp Mẫu Hải Châu",
    city: "Đà Nẵng",
    address: "24 Đường Mô Phỏng, Quận Hải Châu, Đà Nẵng (địa chỉ minh họa)",
    screeningRooms: 4,
    amenities: ["Ghế VIP", "Bãi giữ xe", "Quầy bắp nước"],
  },
];

function formatLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function stableScheduleHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function formatShowtime(minutes) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  const remainingMinutes = String(minutes % 60).padStart(2, "0");
  return `${hours}:${remainingMinutes}`;
}

const dailyShowtimeSlots = [600, 870, 1140, 1290];

let localScheduleToday;
let currentLocalMinutes;
let screeningDates = [];
let cinemaScheduleShowtimes = [];
let filmShowtimes = [];

function refreshScheduleData(now = new Date()) {
  const nextNow = new Date(now.getTime());
  const nextToday = formatLocalDateKey(new Date(
    nextNow.getFullYear(),
    nextNow.getMonth(),
    nextNow.getDate(),
  ));
  const nextMinutes = nextNow.getHours() * 60 + nextNow.getMinutes();
  if (localScheduleToday === nextToday && currentLocalMinutes === nextMinutes) return false;

  localScheduleToday = nextToday;
  currentLocalMinutes = nextMinutes;
  screeningDates = Array.from({ length: 7 }, (_, dayOffset) => formatLocalDateKey(new Date(
    nextNow.getFullYear(),
    nextNow.getMonth(),
    nextNow.getDate() + dayOffset,
  )));
  cinemaScheduleShowtimes = films.flatMap((film) => {
    const excludedCinemaIndex = stableScheduleHash(film.id) % cinemas.length;
    const selectedCinemas = cinemas.filter((_, index) => index !== excludedCinemaIndex);

    return screeningDates.flatMap((date) => selectedCinemas.flatMap((cinema) => {
      const scheduleKey = `${film.id}|${cinema.id}|${date}`;
      const scheduleHash = stableScheduleHash(scheduleKey);
      const showtimeCount = 3 + scheduleHash % 2;
      const omittedSlot = showtimeCount === 3
        ? stableScheduleHash(`${scheduleKey}|omitted-slot`) % dailyShowtimeSlots.length
        : -1;
      const timeOffset = (stableScheduleHash(`${film.id}|${cinema.id}`) % 5 - 2) * 5;
      const times = dailyShowtimeSlots
        .filter((_, index) => index !== omittedSlot)
        .map((minutes) => formatShowtime(minutes + timeOffset))
        .map((time) => ({
          id: `${film.id}|${cinema.id}|${date}|${time}`,
          time,
        }));

      if (times.length === 0) return [];
      return [{ filmId: film.id, cinemaId: cinema.id, date, times }];
    }));
  });
  filmShowtimes = cinemaScheduleShowtimes
    .map((screening) => ({
      ...screening,
      times: screening.times.filter((showtime) => {
        if (screening.date !== localScheduleToday) return true;
        const [hours, minutes] = showtime.time.split(":").map(Number);
        return hours * 60 + minutes > currentLocalMinutes;
      }),
    }))
    .filter((screening) => screening.times.length > 0);
  window.dispatchEvent(new Event("cinema-schedule-change"));
  return true;
}

refreshScheduleData();
window.setInterval(refreshScheduleData, 10000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshScheduleData();
});
window.addEventListener("focus", refreshScheduleData);

const ticketPrices = [
  { seatType: "Ghế thường", priceVnd: 85000, unit: "đồng/ghế" },
  { seatType: "Ghế VIP", priceVnd: 110000, unit: "đồng/ghế" },
  { seatType: "Ghế đôi", priceVnd: 210000, unit: "đồng/ghế đôi" },
];

function getShowtimesForFilm(filmId) {
  return filmShowtimes
    .filter((screening) => screening.filmId === filmId)
    .map((screening) => ({
      date: screening.date,
      cinema: cinemas.find((cinema) => cinema.id === screening.cinemaId)?.name ?? "Rạp chưa xác định",
      times: screening.times,
    }));
}

function attachFilmImageFallback(imageElement, fallbackImage = "") {
  if (!imageElement) return;
  if (fallbackImage) imageElement.dataset.filmFallbackImage = fallbackImage;
  if (filmImageFallbackElements.has(imageElement)) return;

  filmImageFallbackElements.add(imageElement);
  imageElement.addEventListener("error", () => {
    if (imageElement.dataset.placeholderApplied === "true") {
      imageElement.hidden = true;
      return;
    }

    imageElement.dataset.placeholderApplied = "true";
    imageElement.src = imageElement.dataset.filmFallbackImage || FILM_IMAGE_PLACEHOLDER;
  });
}

function previewSampleData() {
  console.groupCollapsed("Galaxy Cinema — dữ liệu minh họa");
  console.table(
    films.map(({ image, ...film }) => ({
      ...film,
      image: image.startsWith("data:image/svg+xml") ? "Poster SVG minh họa" : image,
    })),
  );
  console.table(cinemas);
  console.log("Ngày chiếu mẫu:", screeningDates);

  console.group("Suất chiếu theo phim");
  films.forEach((film) => {
    console.log(film.title, getShowtimesForFilm(film.id));
  });
  console.groupEnd();

  console.table(ticketPrices);
  console.groupEnd();
}

previewSampleData();
