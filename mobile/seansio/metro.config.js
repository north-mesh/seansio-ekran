// Ortak mobil arayüz (P:\software\mobile\shared\arayuz, @arayuz/*): bütün uygulamaların tasarım parçaları tek yerde.
// Metro o klasörü izler; oradaki dosyaların paketleri bu uygulamanın node_modules'undan çözülür.
const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [path.resolve(__dirname, '../shared/arayuz')]
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')]
module.exports = config
