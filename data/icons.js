// Emoji to icon map. Content (data files, JS templates, new text) may still contain these emoji; the page swaps each
// one for the matching SVG icon from the sprite at the top of index.html (see ISD_ICONS in js/app.js).
// i = symbol id suffix (#i-<name> in the sprite), c = optional colour class (ic-<c>).
// Icons are from Lucide (https://lucide.dev, ISC license), copied into the sprite. Typographic glyphs such as
// the star in affiliate markers, check marks and arrows are intentionally not mapped.
window.ISD_DATA = window.ISD_DATA || {};
window.ISD_DATA.icons = {
 "map": {
  "🔗": {
   "i": "link"
  },
  "📚": {
   "i": "book-open"
  },
  "📖": {
   "i": "book"
  },
  "🎥": {
   "i": "video"
  },
  "📹": {
   "i": "video"
  },
  "🔥": {
   "i": "flame",
   "c": "orange"
  },
  "🎯": {
   "i": "target"
  },
  "🛡": {
   "i": "shield"
  },
  "📜": {
   "i": "scroll-text"
  },
  "🔴": {
   "i": "circle",
   "c": "red"
  },
  "🔵": {
   "i": "circle",
   "c": "blue"
  },
  "🟡": {
   "i": "circle",
   "c": "yellow"
  },
  "🟠": {
   "i": "circle",
   "c": "orange"
  },
  "🟩": {
   "i": "circle",
   "c": "green"
  },
  "📋": {
   "i": "clipboard-list"
  },
  "✅": {
   "i": "circle-check",
   "c": "green"
  },
  "❌": {
   "i": "circle-x",
   "c": "red"
  },
  "⚠": {
   "i": "triangle-alert",
   "c": "yellow"
  },
  "⚙": {
   "i": "settings"
  },
  "🏆": {
   "i": "trophy",
   "c": "yellow"
  },
  "💼": {
   "i": "briefcase"
  },
  "🔬": {
   "i": "microscope"
  },
  "🚀": {
   "i": "rocket"
  },
  "🔒": {
   "i": "lock"
  },
  "🔐": {
   "i": "lock-keyhole"
  },
  "🔓": {
   "i": "lock-open"
  },
  "🔑": {
   "i": "key-round"
  },
  "🗝": {
   "i": "key-round"
  },
  "💰": {
   "i": "circle-dollar-sign"
  },
  "🎓": {
   "i": "graduation-cap"
  },
  "📄": {
   "i": "file-text"
  },
  "☁": {
   "i": "cloud"
  },
  "🌩": {
   "i": "cloud-lightning"
  },
  "🚨": {
   "i": "siren",
   "c": "red"
  },
  "🖥": {
   "i": "monitor"
  },
  "📊": {
   "i": "chart-column"
  },
  "📈": {
   "i": "trending-up"
  },
  "💡": {
   "i": "lightbulb",
   "c": "yellow"
  },
  "🎤": {
   "i": "mic"
  },
  "🎙": {
   "i": "mic"
  },
  "🎮": {
   "i": "gamepad-2"
  },
  "📡": {
   "i": "radar"
  },
  "👤": {
   "i": "user"
  },
  "👥": {
   "i": "users"
  },
  "🔧": {
   "i": "wrench"
  },
  "🛠": {
   "i": "hammer"
  },
  "🤖": {
   "i": "bot"
  },
  "⭐": {
   "i": "star",
   "c": "yellow"
  },
  "🔍": {
   "i": "search"
  },
  "🔭": {
   "i": "telescope"
  },
  "🔀": {
   "i": "shuffle"
  },
  "✍": {
   "i": "pen-line"
  },
  "💬": {
   "i": "message-square"
  },
  "🗣": {
   "i": "megaphone"
  },
  "🦠": {
   "i": "bug"
  },
  "🐛": {
   "i": "bug"
  },
  "⚡": {
   "i": "zap",
   "c": "yellow"
  },
  "🕵": {
   "i": "user-search"
  },
  "💻": {
   "i": "laptop"
  },
  "🖨": {
   "i": "printer"
  },
  "👔": {
   "i": "user-round"
  },
  "📰": {
   "i": "newspaper"
  },
  "📌": {
   "i": "pin"
  },
  "🔶": {
   "i": "diamond",
   "c": "orange"
  },
  "⚔": {
   "i": "swords"
  },
  "🏗": {
   "i": "hard-hat"
  },
  "🧭": {
   "i": "compass"
  },
  "🪜": {
   "i": "trending-up"
  },
  "🗺": {
   "i": "map"
  },
  "🗂": {
   "i": "folders"
  },
  "📅": {
   "i": "calendar"
  },
  "🚩": {
   "i": "flag",
   "c": "red"
  },
  "🎣": {
   "i": "fish"
  },
  "🏢": {
   "i": "building-2"
  },
  "🌐": {
   "i": "globe"
  },
  "🌍": {
   "i": "globe"
  },
  "📦": {
   "i": "package"
  },
  "⏱": {
   "i": "timer"
  },
  "⏰": {
   "i": "alarm-clock"
  },
  "🏭": {
   "i": "factory"
  },
  "⏳": {
   "i": "hourglass"
  },
  "💪": {
   "i": "dumbbell"
  },
  "👁": {
   "i": "eye"
  },
  "💙": {
   "i": "heart",
   "c": "blue"
  },
  "✨": {
   "i": "sparkles"
  },
  "⚖": {
   "i": "scale"
  },
  "📎": {
   "i": "paperclip"
  },
  "💾": {
   "i": "save"
  },
  "👍": {
   "i": "thumbs-up"
  },
  "👎": {
   "i": "thumbs-down"
  },
  "📧": {
   "i": "mail"
  },
  "🪟": {
   "i": "app-window"
  },
  "📥": {
   "i": "download"
  },
  "🗑": {
   "i": "trash-2"
  },
  "📝": {
   "i": "notebook-pen"
  },
  "🧪": {
   "i": "flask-conical"
  },
  "📞": {
   "i": "phone"
  },
  "🔄": {
   "i": "refresh-cw"
  },
  "🤝": {
   "i": "handshake"
  },
  "🥇": {
   "i": "medal",
   "c": "yellow"
  },
  "🥈": {
   "i": "medal",
   "c": "silver"
  },
  "🥉": {
   "i": "medal",
   "c": "bronze"
  },
  "🎉": {
   "i": "party-popper"
  },
  "📍": {
   "i": "map-pin"
  },
  "💲": {
   "i": "circle-dollar-sign"
  },
  "🍪": {
   "i": "cookie"
  },
  "🙏": {
   "i": "hand-heart"
  },
  "⌨": {
   "i": "keyboard"
  },
  "🆓": {
   "i": "gift"
  },
  "🆕": {
   "i": "sparkles"
  }
 }
};
