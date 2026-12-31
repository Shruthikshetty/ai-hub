import { ConnectorService } from '../types'
import { telegramBotService } from './telegram/telegram-bot.service'

// Map of all connector services
export const CONNECTOR_SERVICES: Record<string, ConnectorService> = {
  telegram: telegramBotService
}
