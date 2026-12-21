import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'jotai'
import { I18nextProvider } from 'react-i18next'
import { App } from './app'
import i18n from './i18n'
import './styles.css'

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <Provider>
        <App />
      </Provider>
    </I18nextProvider>
  </StrictMode>
)
