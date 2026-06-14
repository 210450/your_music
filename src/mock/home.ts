import type { HomePageData } from '@/api/home'
import type { ArtistRef } from '@/types/music'

interface ColorSet {
  accent: string
  from: string
  to: string
}

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function createSvgDataUrl(markup: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(markup)}`
}

function createBannerImage(title: string, subtitle: string, colors: ColorSet) {
  const safeTitle = escapeXml(title)
  const safeSubtitle = escapeXml(subtitle)

  return createSvgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 720">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${colors.from}" />
          <stop offset="100%" stop-color="${colors.to}" />
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.34)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <rect width="1600" height="720" rx="42" fill="url(#bg)" />
      <circle cx="1260" cy="148" r="164" fill="${colors.accent}" opacity="0.24" />
      <circle cx="1340" cy="538" r="208" fill="#ffffff" opacity="0.1" />
      <circle cx="248" cy="608" r="180" fill="#ffffff" opacity="0.08" />
      <rect x="96" y="104" width="196" height="36" rx="18" fill="rgba(15,19,40,0.28)" stroke="rgba(255,255,255,0.18)" />
      <text x="126" y="128" fill="#f8f6ff" font-size="18" font-family="Segoe UI, Arial, sans-serif" font-weight="700" letter-spacing="2">FEATURED</text>
      <text x="96" y="294" fill="#ffffff" font-size="78" font-family="Segoe UI, Arial, sans-serif" font-weight="700">${safeTitle}</text>
      <text x="96" y="366" fill="rgba(245,247,255,0.82)" font-size="30" font-family="Segoe UI, Arial, sans-serif">${safeSubtitle}</text>
      <rect x="96" y="432" width="284" height="70" rx="35" fill="rgba(15,19,40,0.26)" stroke="rgba(255,255,255,0.18)" />
      <text x="154" y="477" fill="#ffffff" font-size="28" font-family="Segoe UI, Arial, sans-serif" font-weight="600">Static Preview</text>
      <circle cx="1380" cy="160" r="236" fill="url(#halo)" opacity="0.42" />
    </svg>`,
  )
}

function createSquareCover(title: string, subtitle: string, colors: ColorSet) {
  const safeTitle = escapeXml(title)
  const safeSubtitle = escapeXml(subtitle)

  return createSvgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${colors.from}" />
          <stop offset="100%" stop-color="${colors.to}" />
        </linearGradient>
      </defs>
      <rect width="640" height="640" rx="44" fill="url(#bg)" />
      <circle cx="500" cy="140" r="110" fill="#ffffff" opacity="0.14" />
      <circle cx="146" cy="520" r="150" fill="${colors.accent}" opacity="0.24" />
      <rect x="56" y="56" width="120" height="34" rx="17" fill="rgba(10,14,28,0.22)" />
      <text x="78" y="79" fill="#f4f6ff" font-size="19" font-family="Segoe UI, Arial, sans-serif" font-weight="700">DEMO</text>
      <text x="56" y="436" fill="#ffffff" font-size="54" font-family="Segoe UI, Arial, sans-serif" font-weight="700">${safeTitle}</text>
      <text x="56" y="490" fill="rgba(244,246,255,0.82)" font-size="24" font-family="Segoe UI, Arial, sans-serif">${safeSubtitle}</text>
    </svg>`,
  )
}

function createAvatar(name: string, colors: ColorSet) {
  const initials = escapeXml(name.slice(0, 2).toUpperCase())

  return createSvgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${colors.from}" />
          <stop offset="100%" stop-color="${colors.to}" />
        </linearGradient>
      </defs>
      <rect width="320" height="320" rx="160" fill="url(#bg)" />
      <circle cx="160" cy="124" r="58" fill="rgba(255,255,255,0.18)" />
      <path d="M72 264c16-50 55-78 88-78s72 28 88 78" fill="rgba(255,255,255,0.16)" />
      <circle cx="244" cy="72" r="34" fill="${colors.accent}" opacity="0.32" />
      <text x="160" y="170" fill="#ffffff" font-size="72" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700">${initials}</text>
    </svg>`,
  )
}

const bannerColors: ColorSet[] = [
  { accent: '#f6b2ff', from: '#2f3f8f', to: '#8247cc' },
  { accent: '#83fff2', from: '#183255', to: '#1f6ba1' },
  { accent: '#ffe48b', from: '#4e2352', to: '#d15b74' },
  { accent: '#b8ff98', from: '#1d4c46', to: '#409677' },
  { accent: '#ffd4a3', from: '#503261', to: '#a95b7e' },
]

const cardColors: ColorSet[] = [
  { accent: '#ffb7dd', from: '#4c2f7e', to: '#8f4bd4' },
  { accent: '#8ef4ff', from: '#1b4b67', to: '#2c83b8' },
  { accent: '#ffd680', from: '#6a3353', to: '#d4655f' },
  { accent: '#a6ffd6', from: '#24524f', to: '#4f9b84' },
  { accent: '#c7c8ff', from: '#33416d', to: '#6674d2' },
  { accent: '#ffc89a', from: '#5d3352', to: '#c76374' },
]

const banners = [
  {
    badge: 'Spotlight',
    id: 'demo-banner-1',
    imageUrl: createBannerImage('Neon Current', 'A bold landing page tuned for static preview.', bannerColors[0]),
    subtitle: 'A bold landing page tuned for static preview.',
    targetType: 'playlist' as const,
    title: 'Neon Current',
  },
  {
    badge: 'Fresh',
    id: 'demo-banner-2',
    imageUrl: createBannerImage('Ocean Echo', 'Cards, motion and spacing stay visible without the API.', bannerColors[1]),
    subtitle: 'Cards, motion and spacing stay visible without the API.',
    targetType: 'playlist' as const,
    title: 'Ocean Echo',
  },
  {
    badge: 'Mood',
    id: 'demo-banner-3',
    imageUrl: createBannerImage('After Hours', 'Use a real backend later to unlock search, login and playback.', bannerColors[2]),
    subtitle: 'Use a real backend later to unlock search, login and playback.',
    targetType: 'playlist' as const,
    title: 'After Hours',
  },
  {
    badge: 'Live',
    id: 'demo-banner-4',
    imageUrl: createBannerImage('Velvet Radio', 'GitHub Pages can host the frontend, but not the Express API.', bannerColors[3]),
    subtitle: 'GitHub Pages can host the frontend, but not the Express API.',
    targetType: 'playlist' as const,
    title: 'Velvet Radio',
  },
  {
    badge: 'Demo',
    id: 'demo-banner-5',
    imageUrl: createBannerImage('Static Nights', 'This homepage now falls back to built-in sample data.', bannerColors[4]),
    subtitle: 'This homepage now falls back to built-in sample data.',
    targetType: 'playlist' as const,
    title: 'Static Nights',
  },
]

const playlistSeeds = [
  ['Afterglow Mix', 'Late beats and warm synths'],
  ['Moonline Drive', 'Night highway pop selection'],
  ['Cloud Arcade', 'Bright hooks and pixel energy'],
  ['Blue Harbor', 'Cool tones for focus hours'],
  ['Prism Sunset', 'Colorful electronic drift'],
  ['Paper Lights', 'Soft indie vocals and guitars'],
  ['Silver Tempo', 'Modern dance pulse'],
  ['Quiet Transit', 'Minimal grooves for work'],
  ['Aurora Tape', 'Dreamy alt-pop textures'],
  ['North Avenue', 'City-pop inspired rotation'],
  ['Signal Bloom', 'Future bass with melody'],
  ['Sunday Stereo', 'Gentle tracks for reset'],
] as const

const recommendedPlaylists = playlistSeeds.map(([title, description], index) => ({
  coverUrl: createSquareCover(title, 'Playlist', cardColors[index % cardColors.length]),
  description,
  id: `demo-playlist-${index + 1}`,
  playCount: 380000 + index * 97000,
  title,
  trackCount: 24 + index,
}))

const artistSeeds = [
  'Nova Lane',
  'Luma Park',
  'Iris Vale',
  'Echo Twin',
  'Milo Wave',
  'Sora Reed',
  'Kite Harbor',
  'Aster Bloom',
  'Rin Atlas',
  'Skye Frame',
] as const

const hotArtists = artistSeeds.map((name, index) => ({
  albumCount: 2 + (index % 4),
  avatarUrl: createAvatar(name, cardColors[index % cardColors.length]),
  id: `demo-artist-${index + 1}`,
  musicCount: 18 + index * 3,
  mvCount: 1 + (index % 3),
  name,
}))

function createArtistRef(id: string, name: string): ArtistRef {
  return { id, name }
}

const hotSongs = [
  {
    albumName: 'Neon Current',
    artist: createArtistRef(hotArtists[0].id, hotArtists[0].name),
    colors: cardColors[0],
    duration: 214000,
    name: 'Gravity Call',
  },
  {
    albumName: 'Blue Harbor',
    artist: createArtistRef(hotArtists[1].id, hotArtists[1].name),
    colors: cardColors[1],
    duration: 198000,
    name: 'Satellite Sleep',
  },
  {
    albumName: 'Signal Bloom',
    artist: createArtistRef(hotArtists[2].id, hotArtists[2].name),
    colors: cardColors[2],
    duration: 231000,
    name: 'Mirage Tape',
  },
  {
    albumName: 'Velvet Radio',
    artist: createArtistRef(hotArtists[3].id, hotArtists[3].name),
    colors: cardColors[3],
    duration: 205000,
    name: 'Paper Skies',
  },
  {
    albumName: 'Static Nights',
    artist: createArtistRef(hotArtists[4].id, hotArtists[4].name),
    colors: cardColors[4],
    duration: 223000,
    name: 'Midnight Relay',
  },
  {
    albumName: 'Aurora Tape',
    artist: createArtistRef(hotArtists[5].id, hotArtists[5].name),
    colors: cardColors[5],
    duration: 247000,
    name: 'Summer Circuit',
  },
  {
    albumName: 'Sunday Stereo',
    artist: createArtistRef(hotArtists[6].id, hotArtists[6].name),
    colors: cardColors[0],
    duration: 193000,
    name: 'Velvet Pulse',
  },
  {
    albumName: 'Moonline Drive',
    artist: createArtistRef(hotArtists[7].id, hotArtists[7].name),
    colors: cardColors[1],
    duration: 218000,
    name: 'Window Glow',
  },
] as const

export const STATIC_HOME_PAGE_DATA: HomePageData = {
  banners,
  recommendedPlaylists,
  hotArtists,
  hotSongs: hotSongs.map((song, index) => ({
    albumId: `demo-album-${index + 1}`,
    albumName: song.albumName,
    artistNames: [song.artist.name],
    artists: [song.artist],
    coverUrl: createSquareCover(song.name, song.albumName, song.colors),
    duration: song.duration,
    id: `demo-song-${index + 1}`,
    name: song.name,
    playable: true,
  })),
}
