import { demoAnimeSources } from '../data/demoAnimeSource'

const providers = {
  youtube: {
    getSource({ videoId, anime, episode, channel, channelUrl }) {
      if (!videoId || !/^[\w-]+$/.test(videoId)) return null

      return {
        available: true,
        provider: 'youtube',
        type: 'embed',
        url: `https://www.youtube.com/embed/${videoId}?controls=1&rel=0`,
        label: `${channel} · YouTube`,
        channelUrl,
        title: `${anime.title} episode ${episode}`,
      }
    },
  },
  localDemo: {
    getSource() {
      return {
        available: true,
        provider: 'localDemo',
        type: 'video',
        url: `${import.meta.env.BASE_URL}demo-ambient.webm`,
        label: 'Original abstract preview',
      }
    },
  },
}

export function getEpisodeVideoSource({ animeId, episode }) {
  const configuration = demoAnimeSources[animeId]

  if (!configuration) return providers.localDemo.getSource()

  const videoId = configuration.episodes[episode]
  const provider = providers[configuration.provider]
  const source = provider?.getSource({
    videoId,
    anime: configuration,
    episode,
    channel: configuration.channel,
    channelUrl: configuration.channelUrl,
  })

  return source ?? {
    available: false,
    provider: configuration.provider,
    type: configuration.providerType,
    label: 'Episode unavailable',
  }
}
