import type { HomePageData } from '@/api/home'
import type { PlaylistCreator, PlaylistDetail } from '@/api/playlist'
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

function createAvatar(name: string, colors: ColorSet) {
  const initials = escapeXml(name.slice(0, 2))

  return createSvgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${colors.from}" />
          <stop offset="100%" stop-color="${colors.to}" />
        </linearGradient>
      </defs>
      <rect width="320" height="320" rx="160" fill="url(#bg)" />
      <circle cx="236" cy="74" r="34" fill="#ead9ad" opacity=".2" />
      <path d="M60 240c24-58 68-88 100-88s76 30 100 88" fill="#eee0b8" fill-opacity=".14" />
      <circle cx="160" cy="118" r="54" fill="#eee0b8" fill-opacity=".16" />
      <path d="M54 88c42 22 76 24 120 8 36-13 68-10 98 10" fill="none" stroke="${colors.accent}" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"/>
      <text x="160" y="178" fill="#f6ecd0" font-size="60" text-anchor="middle" font-family="KaiTi, STKaiti, serif" font-weight="700">${initials}</text>
    </svg>`,
  )
}

const imageBase = '/jiangnan'
const generatedCovers = [
  `${imageBase}/jiangnan-cover-bridge-v2.png`,
  `${imageBase}/jiangnan-cover-boat-v2.png`,
  `${imageBase}/jiangnan-cover-alley-v2.png`,
  `${imageBase}/jiangnan-cover-lotus-v2.png`,
]

const cardColors = [
  { accent: '#d6a866', from: '#102b25', to: '#071816' },
  { accent: '#bed1b4', from: '#17352f', to: '#09211d' },
  { accent: '#e0bd7a', from: '#243f39', to: '#0b1d1a' },
  { accent: '#a9c0a0', from: '#20392f', to: '#071613' },
  { accent: '#dac48b', from: '#314139', to: '#0b211d' },
  { accent: '#caa064', from: '#27372f', to: '#061310' },
]

const banners = [
  {
    badge: '月白江南',
    id: 'jiangnan-banner-1',
    imageUrl: `${imageBase}/jiangnan-home-banner-v2.png`,
    subtitle: '雾白水面与远桥，留一处安静给音乐',
    targetType: 'playlist' as const,
    title: '月白江南',
  },
  {
    badge: '柳影轻舟',
    id: 'jiangnan-banner-2',
    imageUrl: `${imageBase}/jiangnan-home-banner-v2.png`,
    subtitle: '淡墨远山与清浅水色，慢慢听一首歌',
    targetType: 'playlist' as const,
    title: '柳影轻舟',
  },
  {
    badge: '桥畔听雨',
    id: 'jiangnan-banner-3',
    imageUrl: `${imageBase}/jiangnan-home-banner-v2.png`,
    subtitle: '白墙、垂柳和一叶小舟，轻轻落在水面',
    targetType: 'playlist' as const,
    title: '桥畔听雨',
  },
]

const playlistSeeds = [
  ['烟雨行舟', '细雨、乌篷船与江南慢板', generatedCovers[0]],
  ['荷塘月色', '月下荷花与清冷弦音', generatedCovers[1]],
  ['人间烟火', '水巷灯笼与温柔小调', generatedCovers[2]],
  ['江南忆', '石桥柳影，最忆是水乡', generatedCovers[3]],
  ['雨巷听笛', '灰青雨幕里的竹笛与箫声', generatedCovers[2]],
  ['诗词入乐', '词牌、古琴与浅唱低吟', generatedCovers[1]],
  ['禅意静心', '茶烟、山水与松风入耳', generatedCovers[3]],
  ['水乡旧梦', '河道灯影与旧时旋律', generatedCovers[2]],
  ['一梦江南', '低饱和国风夜听精选', generatedCovers[0]],
  ['春日江南', '垂柳新绿与明净人声', generatedCovers[3]],
  ['雨打芭蕉', '窗外细雨，室内暖灯', generatedCovers[2]],
  ['青玉案', '词意清冷，声线温润', generatedCovers[1]],
] as const

const recommendedPlaylists = playlistSeeds.map(([title, description, coverUrl], index) => ({
  coverUrl,
  description,
  id: `jiangnan-playlist-${index + 1}`,
  playCount: 163000 + index * 82000,
  title,
  trackCount: 18 + index,
}))

const artistSeeds = [
  '周深',
  '毛不易',
  '李健',
  '银临',
  '河图',
  'HITA',
  '刘珂矣',
  '双笙',
  '许嵩',
  '叶炫清',
] as const

const hotArtists = artistSeeds.map((name, index) => ({
  albumCount: 2 + (index % 4),
  avatarUrl: createAvatar(name, cardColors[index % cardColors.length]),
  id: `jiangnan-artist-${index + 1}`,
  musicCount: 22 + index * 4,
  mvCount: 1 + (index % 3),
  name,
}))

function createArtistRef(id: string, name: string): ArtistRef {
  return { id, name }
}

const hotSongSeeds = [
  {
    albumName: '烟雨江南',
    artist: createArtistRef(hotArtists[0].id, hotArtists[0].name),
    coverUrl: generatedCovers[0],
    duration: 254000,
    name: '烟雨行舟',
  },
  {
    albumName: '人间灯火',
    artist: createArtistRef(hotArtists[1].id, hotArtists[1].name),
    coverUrl: generatedCovers[2],
    duration: 238000,
    name: '人间烟火',
  },
  {
    albumName: '江南忆',
    artist: createArtistRef(hotArtists[2].id, hotArtists[2].name),
    coverUrl: generatedCovers[3],
    duration: 226000,
    name: '江南忆',
  },
  {
    albumName: '荷塘清音',
    artist: createArtistRef(hotArtists[3].id, hotArtists[3].name),
    coverUrl: generatedCovers[1],
    duration: 241000,
    name: '雨巷听笛',
  },
  {
    albumName: '月夜古巷',
    artist: createArtistRef(hotArtists[4].id, hotArtists[4].name),
    coverUrl: generatedCovers[2],
    duration: 216000,
    name: '夜色如水',
  },
  {
    albumName: '青玉案',
    artist: createArtistRef(hotArtists[5].id, hotArtists[5].name),
    coverUrl: generatedCovers[1],
    duration: 232000,
    name: '青玉案',
  },
  {
    albumName: '江南慢',
    artist: createArtistRef(hotArtists[6].id, hotArtists[6].name),
    coverUrl: generatedCovers[2],
    duration: 249000,
    name: '声声慢',
  },
  {
    albumName: '一梦江南',
    artist: createArtistRef(hotArtists[7].id, hotArtists[7].name),
    coverUrl: generatedCovers[0],
    duration: 220000,
    name: '一梦江南',
  },
] as const

export const STATIC_HOME_PAGE_DATA: HomePageData = {
  banners,
  recommendedPlaylists,
  hotArtists,
  hotSongs: hotSongSeeds.map((song, index) => ({
    albumId: `jiangnan-album-${index + 1}`,
    albumName: song.albumName,
    artistNames: [song.artist.name],
    artists: [song.artist],
    coverUrl: song.coverUrl,
    duration: song.duration,
    id: `jiangnan-song-${index + 1}`,
    name: song.name,
    playable: true,
  })),
}

function createPlaylistCreator(index: number): PlaylistCreator {
  const artist = hotArtists[index % hotArtists.length]

  return {
    id: artist.id,
    nickname: artist.name,
    avatarUrl: artist.avatarUrl,
  }
}

export const STATIC_PLAYLIST_DETAILS: Record<string, PlaylistDetail> = Object.fromEntries(
  recommendedPlaylists.map((playlist, index) => {
    const creator = createPlaylistCreator(index)
    const baseTracks = STATIC_HOME_PAGE_DATA.hotSongs
    const tracks = Array.from({ length: 12 }, (_, trackIndex) => {
      const source = baseTracks[(index + trackIndex) % baseTracks.length]

      return {
        id: `${playlist.id}-track-${trackIndex + 1}`,
        name: source.name,
        artists: source.artists,
        artistNames: source.artistNames,
        albumId: source.albumId,
        albumName: source.albumName ?? `${playlist.title} 选集`,
        coverUrl: source.coverUrl,
        duration: source.duration,
        playable: source.playable,
      }
    })

    const detail: PlaylistDetail = {
      id: playlist.id,
      name: playlist.title,
      coverUrl: playlist.coverUrl,
      description:
        playlist.description ||
        '这是一组适合烟雨、夜行和独处时循环播放的国风曲目，保留旋律，也保留一点留白。',
      tags: ['江南水乡', index % 2 === 0 ? '烟雨夜听' : '国风雅集', '静态演示'],
      trackCount: tracks.length,
      playCount: playlist.playCount ?? 0,
      subscribedCount: 26000 + index * 1400,
      commentCount: 680 + index * 26,
      shareCount: 320 + index * 18,
      createTime: Date.now() - (index + 20) * 86400000,
      updateTime: Date.now() - (index + 3) * 86400000,
      trackUpdateTime: Date.now() - (index + 1) * 86400000,
      creator,
      tracks,
    }

    return [playlist.id, detail]
  }),
)
