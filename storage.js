
// Storage abstraction for managing words by language using Chrome Extension Storage
class WordStorage {
  static LANGUAGES = {
    EN: 'english',
    IT: 'italian'
  };

  static STORAGE_KEYS = {
    KNOWN_WORDS_EN: 'subspace_known_words_english',
    KNOWN_WORDS_IT: 'subspace_known_words_italian',
    IGNORED_WORDS_EN: 'subspace_ignored_words_english',
    IGNORED_WORDS_IT: 'subspace_ignored_words_italian',
    CURRENT_LANGUAGE: 'subspace_current_language',
    EXTENSION_ENABLED: 'subspace_extension_enabled',
    WEB_MODE_ENABLED: 'subspace_web_mode_enabled'
  };

  // Get current active language
  static async getCurrentLanguage() {
    try {
      const result = await chrome.storage.local.get([this.STORAGE_KEYS.CURRENT_LANGUAGE]);
      return result[this.STORAGE_KEYS.CURRENT_LANGUAGE] || this.LANGUAGES.EN;
    } catch (error) {
      console.error('Error getting current language:', error);
      return this.LANGUAGES.EN;
    }
  }

  // Get current active language synchronously (fallback for content script)
  static getCurrentLanguageSync() {
    // For content script compatibility, try localStorage first
    try {
      return localStorage.getItem(this.STORAGE_KEYS.CURRENT_LANGUAGE) || this.LANGUAGES.EN;
    } catch (error) {
      return this.LANGUAGES.EN;
    }
  }

  // Set current active language
  static async setCurrentLanguage(language) {
    try {
      await chrome.storage.local.set({
        [this.STORAGE_KEYS.CURRENT_LANGUAGE]: language
      });
      // Also set in localStorage for content script compatibility
      localStorage.setItem(this.STORAGE_KEYS.CURRENT_LANGUAGE, language);
    } catch (error) {
      console.error('Error setting current language:', error);
    }
  }

  // Get extension enabled state
  static async isExtensionEnabled() {
    try {
      const result = await chrome.storage.local.get([this.STORAGE_KEYS.EXTENSION_ENABLED]);
      const enabled = result[this.STORAGE_KEYS.EXTENSION_ENABLED];
      return enabled === undefined ? true : enabled;
    } catch (error) {
      console.error('Error getting extension enabled state:', error);
      return true;
    }
  }

  // Get extension enabled state synchronously (fallback for content script)
  static isExtensionEnabledSync() {
    try {
      const enabled = localStorage.getItem(this.STORAGE_KEYS.EXTENSION_ENABLED);
      return enabled === null ? true : enabled === 'true';
    } catch (error) {
      return true;
    }
  }

  // Set extension enabled state
  static async setExtensionEnabled(enabled) {
    try {
      await chrome.storage.local.set({
        [this.STORAGE_KEYS.EXTENSION_ENABLED]: enabled
      });
      // Also set in localStorage for content script compatibility
      localStorage.setItem(this.STORAGE_KEYS.EXTENSION_ENABLED, enabled.toString());
    } catch (error) {
      console.error('Error setting extension enabled state:', error);
    }
  }

  // Get web mode enabled state
  static async isWebModeEnabled() {
    try {
      const result = await chrome.storage.local.get([this.STORAGE_KEYS.WEB_MODE_ENABLED]);
      const enabled = result[this.STORAGE_KEYS.WEB_MODE_ENABLED];
      return enabled === undefined ? false : enabled;
    } catch (error) {
      console.error('Error getting web mode enabled state:', error);
      return false;
    }
  }

  // Get web mode enabled state synchronously (fallback for content script)
  static isWebModeEnabledSync() {
    try {
      const enabled = localStorage.getItem(this.STORAGE_KEYS.WEB_MODE_ENABLED);
      return enabled === null ? false : enabled === 'true';
    } catch (error) {
      return false;
    }
  }

  // Set web mode enabled state
  static async setWebModeEnabled(enabled) {
    try {
      await chrome.storage.local.set({
        [this.STORAGE_KEYS.WEB_MODE_ENABLED]: enabled
      });
      // Also set in localStorage for content script compatibility
      localStorage.setItem(this.STORAGE_KEYS.WEB_MODE_ENABLED, enabled.toString());
    } catch (error) {
      console.error('Error setting web mode enabled state:', error);
    }
  }

  // Get known words for a specific language
  static async getKnownWords(language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.KNOWN_WORDS_IT : 
        this.STORAGE_KEYS.KNOWN_WORDS_EN;
      
      const result = await chrome.storage.local.get([key]);
      return result[key] || [];
    } catch (error) {
      console.error('Error getting known words:', error);
      return [];
    }
  }

  // Get known words synchronously (fallback for content script)
  static getKnownWordsSync(language = null) {
    try {
      const lang = language || this.getCurrentLanguageSync();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.KNOWN_WORDS_IT : 
        this.STORAGE_KEYS.KNOWN_WORDS_EN;
      
      const words = localStorage.getItem(key);
      return words ? JSON.parse(words) : [];
    } catch (error) {
      console.error('Error getting known words sync:', error);
      return [];
    }
  }

  // Get ignored words for a specific language
  static async getIgnoredWords(language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.IGNORED_WORDS_IT : 
        this.STORAGE_KEYS.IGNORED_WORDS_EN;
      
      const result = await chrome.storage.local.get([key]);
      return result[key] || [];
    } catch (error) {
      console.error('Error getting ignored words:', error);
      return [];
    }
  }

  // Get ignored words synchronously (fallback for content script)
  static getIgnoredWordsSync(language = null) {
    try {
      const lang = language || this.getCurrentLanguageSync();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.IGNORED_WORDS_IT : 
        this.STORAGE_KEYS.IGNORED_WORDS_EN;
      
      const words = localStorage.getItem(key);
      return words ? JSON.parse(words) : [];
    } catch (error) {
      console.error('Error getting ignored words sync:', error);
      return [];
    }
  }

  // Add a known word
  static async addKnownWord(word, language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const knownWords = await this.getKnownWords(lang);
      const normalizedWord = word.toLowerCase().trim();
      
      if (!knownWords.includes(normalizedWord)) {
        knownWords.push(normalizedWord);
        const key = lang === this.LANGUAGES.IT ? 
          this.STORAGE_KEYS.KNOWN_WORDS_IT : 
          this.STORAGE_KEYS.KNOWN_WORDS_EN;
        
        await chrome.storage.local.set({
          [key]: knownWords
        });
        
        // Also sync to localStorage for content script
        localStorage.setItem(key, JSON.stringify(knownWords));
      }

      // Remove from ignored if it was there
      await this.removeIgnoredWord(word, lang);
    } catch (error) {
      console.error('Error adding known word:', error);
    }
  }

  // Add an ignored word
  static async addIgnoredWord(word, language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const ignoredWords = await this.getIgnoredWords(lang);
      const normalizedWord = word.toLowerCase().trim();
      
      if (!ignoredWords.includes(normalizedWord)) {
        ignoredWords.push(normalizedWord);
        const key = lang === this.LANGUAGES.IT ? 
          this.STORAGE_KEYS.IGNORED_WORDS_IT : 
          this.STORAGE_KEYS.IGNORED_WORDS_EN;
        
        await chrome.storage.local.set({
          [key]: ignoredWords
        });
        
        // Also sync to localStorage for content script
        localStorage.setItem(key, JSON.stringify(ignoredWords));
      }

      // Remove from known if it was there
      await this.removeKnownWord(word, lang);
    } catch (error) {
      console.error('Error adding ignored word:', error);
    }
  }

  // Remove a known word
  static async removeKnownWord(word, language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const knownWords = await this.getKnownWords(lang);
      const normalizedWord = word.toLowerCase().trim();
      const index = knownWords.indexOf(normalizedWord);
      
      if (index > -1) {
        knownWords.splice(index, 1);
        const key = lang === this.LANGUAGES.IT ? 
          this.STORAGE_KEYS.KNOWN_WORDS_IT : 
          this.STORAGE_KEYS.KNOWN_WORDS_EN;
        
        await chrome.storage.local.set({
          [key]: knownWords
        });
        
        // Also sync to localStorage for content script
        localStorage.setItem(key, JSON.stringify(knownWords));
      }
    } catch (error) {
      console.error('Error removing known word:', error);
    }
  }

  // Remove an ignored word
  static async removeIgnoredWord(word, language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const ignoredWords = await this.getIgnoredWords(lang);
      const normalizedWord = word.toLowerCase().trim();
      const index = ignoredWords.indexOf(normalizedWord);
      
      if (index > -1) {
        ignoredWords.splice(index, 1);
        const key = lang === this.LANGUAGES.IT ? 
          this.STORAGE_KEYS.IGNORED_WORDS_IT : 
          this.STORAGE_KEYS.IGNORED_WORDS_EN;
        
        await chrome.storage.local.set({
          [key]: ignoredWords
        });
        
        // Also sync to localStorage for content script
        localStorage.setItem(key, JSON.stringify(ignoredWords));
      }
    } catch (error) {
      console.error('Error removing ignored word:', error);
    }
  }

  // Check if word is known (sync version for content script)
  static isWordKnownSync(word, language = null) {
    try {
      const lang = language || this.getCurrentLanguageSync();
      const knownWords = this.getKnownWordsSync(lang);
      return knownWords.includes(word.toLowerCase().trim());
    } catch (error) {
      console.error('Error checking if word is known:', error);
      return false;
    }
  }

  // Check if word is ignored (sync version for content script)
  static isWordIgnoredSync(word, language = null) {
    try {
      const lang = language || this.getCurrentLanguageSync();
      const ignoredWords = this.getIgnoredWordsSync(lang);
      return ignoredWords.includes(word.toLowerCase().trim());
    } catch (error) {
      console.error('Error checking if word is ignored:', error);
      return false;
    }
  }

  // Clear all known words for a language
  static async clearKnownWords(language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.KNOWN_WORDS_IT : 
        this.STORAGE_KEYS.KNOWN_WORDS_EN;
      
      await chrome.storage.local.set({
        [key]: []
      });
      
      // Also sync to localStorage
      localStorage.setItem(key, JSON.stringify([]));
    } catch (error) {
      console.error('Error clearing known words:', error);
    }
  }

  // Clear all ignored words for a language
  static async clearIgnoredWords(language = null) {
    try {
      const lang = language || await this.getCurrentLanguage();
      const key = lang === this.LANGUAGES.IT ? 
        this.STORAGE_KEYS.IGNORED_WORDS_IT : 
        this.STORAGE_KEYS.IGNORED_WORDS_EN;
      
      await chrome.storage.local.set({
        [key]: []
      });
      
      // Also sync to localStorage
      localStorage.setItem(key, JSON.stringify([]));
    } catch (error) {
      console.error('Error clearing ignored words:', error);
    }
  }

  // Clear all words for a language
  static async clearAllWords(language = null) {
    await this.clearKnownWords(language);
    await this.clearIgnoredWords(language);
  }

  // Sync data from chrome.storage to localStorage (for content script)
  static async syncToLocalStorage() {
    try {
      const allData = await chrome.storage.local.get(null);
      for (const [key, value] of Object.entries(allData)) {
        if (key.startsWith('subspace_')) {
          if (Array.isArray(value)) {
            localStorage.setItem(key, JSON.stringify(value));
          } else {
            localStorage.setItem(key, value.toString());
          }
        }
      }
    } catch (error) {
      console.error('Error syncing to localStorage:', error);
    }
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WordStorage;
}
