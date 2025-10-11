import { Command } from 'commander'
import { ConfigManager } from '../../config'

export function createConfigCommand(): Command {
  return new Command('config')
    .description('Configure application settings')
    .option('-s, --show', 'Show current configuration')
    .option('--set <key=value>', 'Set a configuration value')
    .option('--reset', 'Reset configuration to defaults')
    .option('--path', 'Show configuration file path')
    .action((options: { show?: boolean; set?: string; reset?: boolean; path?: boolean }) => {
      const configManager = new ConfigManager()

      // Show config file path
      if (options.path === true) {
        console.log('Configuration file:', configManager.getConfigPath())
        return
      }

      // Reset configuration
      if (options.reset === true) {
        configManager.reset()
        configManager.save()
        console.log('✓ Configuration reset to defaults')
        console.log('Configuration file:', configManager.getConfigPath())
        return
      }

      // Set a configuration value
      if (options.set !== undefined) {
        const parts = options.set.split('=')
        if (parts.length !== 2) {
          console.error('❌ Invalid format. Use: --set key=value')
          console.log('Examples:')
          console.log('  --set audio.preferredDeviceName="Blue Yeti"')
          console.log('  --set transcription.language=es')
          console.log('  --set vad.enabled=true')
          process.exit(1)
        }

        const [key, rawValue] = parts
        if (key === undefined || rawValue === undefined) {
          console.error('❌ Invalid format. Use: --set key=value')
          process.exit(1)
        }

        let value: string | number | boolean = rawValue

        // Parse boolean values
        if (rawValue === 'true') value = true
        else if (rawValue === 'false') value = false
        // Parse number values
        else if (!isNaN(Number(rawValue)) && rawValue !== '') value = Number(rawValue)

        try {
          configManager.set(key, value)
          configManager.save()
          console.log(`✓ Set ${key} = ${JSON.stringify(value)}`)
          console.log('Configuration file:', configManager.getConfigPath())
        } catch (error) {
          console.error('❌ Error:', (error as Error).message)
          process.exit(1)
        }
        return
      }

      // Show configuration (default or explicit)
      const config = configManager.getConfig()
      console.log('Current configuration:')
      console.log(JSON.stringify(config, null, 2))
      console.log('')
      console.log('Configuration file:', configManager.getConfigPath())
    })
}
