import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'webrepl',
    compatibilityDate: '2025-12-10',
    compatibilityFlags: ['nodejs_compat'],
    observability: {
      enabled: true,
    },
    domains: ['webrepl.teachstack.org'],
    env: {
      ASSETS: bindings.assets(),
    },
  },
})
