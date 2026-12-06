// Web geliştirme için expo-secure-store yerine geçer (metro.config.js yalnızca web'de yönlendirir).
// ponytail: localStorage güvenli depo değildir; yalnızca localhost'ta deneme içindir.
module.exports = {
  getItemAsync: async (key) => localStorage.getItem(key),
  setItemAsync: async (key, value) => localStorage.setItem(key, value),
  deleteItemAsync: async (key) => localStorage.removeItem(key),
};
