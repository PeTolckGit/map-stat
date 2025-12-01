// https://nuxt.com/docs/api/configuration/nuxt-config

export default defineNuxtConfig({
  ssr: false,
  devtools: { enabled: true },
  pages: true,

  modules: ['vue-yandex-maps/nuxt', "vuetify-nuxt-module", '@pinia/nuxt', 'nuxt-toast'],

  yandexMaps: {
      apikey: 'f93d83fa-0279-4a96-a058-4d42fd395a90',
      servicesApikeys: {
          //suggest: '78bc9294-13ad-4d98-b092-220daa9e3373',
          //router: '074076a7-d9eb-488a-9061-1c6ba6e011aa',
      },
  },
    vite: {
        build: {
            chunkSizeWarningLimit: 5000
        }
    },
  vuetify: {
      moduleOptions: {
      },
      vuetifyOptions: {
          icons: {
              defaultSet: 'mdi',
              sets: ['mdi', 'fa']
          }
      }
  },

  compatibilityDate: '2025-04-16'
})