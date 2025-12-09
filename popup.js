// Popup script for SubSpace Minker v1.5
class PopupController {
  constructor() {
    this.currentLanguage = null;
    this.isEnabled = null;
    this.activeTab = 'english';
    
    this.init();
  }

  async init() {
    // Initialize async data
    this.currentLanguage = await WordStorage.getCurrentLanguage();
    this.isEnabled = await WordStorage.isExtensionEnabled();
    this.isWebModeEnabled = await WordStorage.isWebModeEnabled();
    
    this.setupEventListeners();
    this.updateUI();
    this.loadWordLists();
    
    // Set the active tab based on current language
    if (this.currentLanguage === WordStorage.LANGUAGES.IT) {
      this.switchTab('italian');
    } else {
      this.switchTab('english');
    }
    
    // Listen for messages from content script
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'WORDS_UPDATED') {
        console.log('Received WORDS_UPDATED message');
        this.loadWordLists();
      }
    });
    
    // Listen for chrome storage changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local') {
        for (let key in changes) {
          if (key.includes('subspace_known_words') || key.includes('subspace_ignored_words')) {
            console.log('Chrome storage changed, reloading word lists');
            this.loadWordLists();
            break;
          }
        }
      }
    });
  }

  setupEventListeners() {
    // Extension toggle (Pop Corn Mode)
    const toggleSwitch = document.getElementById('extensionToggle');
    const toggleLabel = document.querySelector('.toggle-label');
    
    toggleSwitch.addEventListener('change', async (e) => {
      this.isEnabled = e.target.checked;
      await WordStorage.setExtensionEnabled(this.isEnabled);
      toggleLabel.textContent = this.isEnabled ? 'ON' : 'OFF';
      
      // Notify content script
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'EXTENSION_TOGGLED',
          enabled: this.isEnabled
        });
      });
    });

    // Web Mode toggle (Inmersion Web)
    const webModeToggle = document.getElementById('webModeToggle');
    const webToggleLabel = document.querySelector('.toggle-label-web');
    
    webModeToggle.addEventListener('change', async (e) => {
      this.isWebModeEnabled = e.target.checked;
      await WordStorage.setWebModeEnabled(this.isWebModeEnabled);
      webToggleLabel.textContent = this.isWebModeEnabled ? 'ON' : 'OFF';
      webToggleLabel.style.color = this.isWebModeEnabled ? 'var(--accent-mint)' : 'var(--text-secondary)';
      webToggleLabel.style.textShadow = this.isWebModeEnabled ? '0 0 8px rgba(209, 245, 240, 0.4)' : 'none';
      
      // Notify content script
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'WEB_MODE_TOGGLED',
          enabled: this.isWebModeEnabled
        });
      });
    });

    // Language selection buttons
    const languageButtons = document.querySelectorAll('.language-btn');
    languageButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const language = btn.dataset.language;
        this.setCurrentLanguage(language);
      });
    });

    // Tab navigation
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.switchTab(tab);
      });
    });

    // Clear all buttons
    document.getElementById('clearEnglish').addEventListener('click', () => {
      this.clearAllWords('english');
    });
    
    document.getElementById('clearItalian').addEventListener('click', () => {
      this.clearAllWords('italian');
    });

    // Export button
    document.getElementById('exportBtn').addEventListener('click', () => {
      this.exportWords();
    });

    // Import button and file input
    document.getElementById('importBtn').addEventListener('click', () => {
      document.getElementById('importFileInput').click();
    });

    document.getElementById('importFileInput').addEventListener('change', (e) => {
      this.importWords(e);
    });
  }

  updateUI() {
    // Update extension toggle switch (Pop Corn Mode)
    const toggleSwitch = document.getElementById('extensionToggle');
    const toggleLabel = document.querySelector('.toggle-label');
    toggleSwitch.checked = this.isEnabled;
    toggleLabel.textContent = this.isEnabled ? 'ON' : 'OFF';

    // Update web mode toggle switch (Inmersion Web)
    const webModeToggle = document.getElementById('webModeToggle');
    const webToggleLabel = document.querySelector('.toggle-label-web');
    webModeToggle.checked = this.isWebModeEnabled;
    webToggleLabel.textContent = this.isWebModeEnabled ? 'ON' : 'OFF';
    webToggleLabel.style.color = this.isWebModeEnabled ? 'var(--accent-mint)' : 'var(--text-secondary)';
    webToggleLabel.style.textShadow = this.isWebModeEnabled ? '0 0 8px rgba(209, 245, 240, 0.4)' : 'none';

    // Update language buttons
    this.updateLanguageButtons();
  }

  updateLanguageButtons() {
    const englishBtn = document.getElementById('englishBtn');
    const italianBtn = document.getElementById('italianBtn');
    
    // Reset classes
    englishBtn.classList.remove('active');
    italianBtn.classList.remove('active');
    
    // Update flag images and add active class
    if (this.currentLanguage === WordStorage.LANGUAGES.EN) {
      englishBtn.classList.add('active');
      englishBtn.querySelector('img').src = 'assets/flag-en.png';
      italianBtn.querySelector('img').src = 'assets/flag-it-off.png';
    } else {
      italianBtn.classList.add('active');
      italianBtn.querySelector('img').src = 'assets/flag-it.png';
      englishBtn.querySelector('img').src = 'assets/flag-en-off.png';
    }
  }

  async setCurrentLanguage(language) {
    this.currentLanguage = language;
    await WordStorage.setCurrentLanguage(language);
    this.updateLanguageButtons();
    
    console.log(`Language changed to: ${language}`);
    
    // Notify content script of language change
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'LANGUAGE_CHANGED',
          language: language
        }).catch((error) => {
          console.log('Could not send message to content script:', error);
        });
      }
    });
    
    // Reload word lists to show the correct language
    this.loadWordLists();
  }

  switchTab(tabName) {
    this.activeTab = tabName;
    
    // Update tab buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    // Update tab panes
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabPanes.forEach(pane => {
      pane.classList.toggle('active', pane.id === `${tabName}Tab`);
    });
  }

  loadWordLists() {
    this.loadWordsForLanguage('english');
    this.loadWordsForLanguage('italian');
  }

  async loadWordsForLanguage(language) {
    console.log(`Loading words for language: ${language}`);
    
    // Map language names to storage language codes
    const languageCode = language === 'english' ? WordStorage.LANGUAGES.EN : WordStorage.LANGUAGES.IT;
    const words = await WordStorage.getKnownWords(languageCode);
    console.log(`Found ${words.length} words for ${language} (${languageCode}):`, words);
    
    const container = document.getElementById(`${language}Words`);
    const counter = document.getElementById(`${language}Count`);
    
    if (!container || !counter) {
      console.error(`Container or counter not found for language: ${language}`);
      return;
    }
    
    // Update counter
    counter.textContent = `${words.length} word${words.length !== 1 ? 's' : ''}`;
    
    // Clear container
    container.innerHTML = '';
    
    if (words.length === 0) {
      container.innerHTML = '<div class="empty-state">No words saved yet</div>';
      return;
    }
    
    // Create word items
    words.forEach(word => {
      const wordItem = document.createElement('div');
      wordItem.className = 'word-item';
      wordItem.innerHTML = `
        <span class="word-text">${word}</span>
        <button class="delete-word-btn" data-word="${word}" data-language="${languageCode}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      `;
      
      // Add delete functionality
      const deleteBtn = wordItem.querySelector('.delete-word-btn');
      deleteBtn.addEventListener('click', () => {
        this.deleteWord(word, languageCode);
      });
      
      container.appendChild(wordItem);
    });
  }

  async deleteWord(word, languageCode) {
    await WordStorage.removeKnownWord(word, languageCode);
    
    // Reload the correct display language
    const displayLanguage = languageCode === WordStorage.LANGUAGES.EN ? 'english' : 'italian';
    this.loadWordsForLanguage(displayLanguage);
    
    // Notify content script to update highlights only if it's the current language
    if (languageCode === this.currentLanguage) {
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, {
            type: 'LANGUAGE_CHANGED',
            language: this.currentLanguage
          }).catch((error) => {
            console.log('Could not send message to content script:', error);
          });
        }
      });
    }
  }

  async clearAllWords(language) {
    const languageCode = language === 'english' ? WordStorage.LANGUAGES.EN : WordStorage.LANGUAGES.IT;
    
    if (confirm(`Are you sure you want to clear all ${language} words?`)) {
      await WordStorage.clearKnownWords(languageCode);
      this.loadWordsForLanguage(language);
      
      // Notify content script to update highlights only if it's the current language
      if (languageCode === this.currentLanguage) {
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
          if (tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, {
              type: 'LANGUAGE_CHANGED',
              language: this.currentLanguage
            }).catch((error) => {
              console.log('Could not send message to content script:', error);
            });
          }
        });
      }
    }
  }

  async exportWords() {
    try {
      const knownWordsEnglish = await WordStorage.getKnownWords(WordStorage.LANGUAGES.EN);
      const knownWordsItalian = await WordStorage.getKnownWords(WordStorage.LANGUAGES.IT);
      const ignoredWordsEnglish = await WordStorage.getIgnoredWords(WordStorage.LANGUAGES.EN);
      const ignoredWordsItalian = await WordStorage.getIgnoredWords(WordStorage.LANGUAGES.IT);

      const exportData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        known_words_english: knownWordsEnglish,
        known_words_italian: knownWordsItalian,
        ignored_words_english: ignoredWordsEnglish,
        ignored_words_italian: ignoredWordsItalian
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `subspace-minker-words-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      console.log('Words exported successfully');
    } catch (error) {
      console.error('Error exporting words:', error);
      alert('Error exporting words. Please try again.');
    }
  }

  async importWords(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const importData = JSON.parse(text);

      if (!confirm('This will merge the imported words with your existing words. Continue?')) {
        event.target.value = '';
        return;
      }

      let importedCount = 0;

      // Format 1: New SubSpace Minker v1.5 format (flat structure)
      if (importData.known_words_english && Array.isArray(importData.known_words_english)) {
        for (const word of importData.known_words_english) {
          await WordStorage.addKnownWord(word, WordStorage.LANGUAGES.EN);
          importedCount++;
        }
      }

      if (importData.known_words_italian && Array.isArray(importData.known_words_italian)) {
        for (const word of importData.known_words_italian) {
          await WordStorage.addKnownWord(word, WordStorage.LANGUAGES.IT);
          importedCount++;
        }
      }

      if (importData.ignored_words_english && Array.isArray(importData.ignored_words_english)) {
        for (const word of importData.ignored_words_english) {
          await WordStorage.addIgnoredWord(word, WordStorage.LANGUAGES.EN);
          importedCount++;
        }
      }

      if (importData.ignored_words_italian && Array.isArray(importData.ignored_words_italian)) {
        for (const word of importData.ignored_words_italian) {
          await WordStorage.addIgnoredWord(word, WordStorage.LANGUAGES.IT);
          importedCount++;
        }
      }

      // Format 2: Legacy backup format (nested structure with "words" object)
      if (importData.words) {
        // English known words
        if (importData.words.english?.known && Array.isArray(importData.words.english.known)) {
          for (const word of importData.words.english.known) {
            await WordStorage.addKnownWord(word, WordStorage.LANGUAGES.EN);
            importedCount++;
          }
        }
        // English ignored words
        if (importData.words.english?.ignored && Array.isArray(importData.words.english.ignored)) {
          for (const word of importData.words.english.ignored) {
            await WordStorage.addIgnoredWord(word, WordStorage.LANGUAGES.EN);
            importedCount++;
          }
        }
        // Italian known words
        if (importData.words.italian?.known && Array.isArray(importData.words.italian.known)) {
          for (const word of importData.words.italian.known) {
            await WordStorage.addKnownWord(word, WordStorage.LANGUAGES.IT);
            importedCount++;
          }
        }
        // Italian ignored words
        if (importData.words.italian?.ignored && Array.isArray(importData.words.italian.ignored)) {
          for (const word of importData.words.italian.ignored) {
            await WordStorage.addIgnoredWord(word, WordStorage.LANGUAGES.IT);
            importedCount++;
          }
        }
      }

      this.loadWordLists();

      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, {
            type: 'LANGUAGE_CHANGED',
            language: this.currentLanguage
          }).catch((error) => {
            console.log('Could not send message to content script:', error);
          });
        }
      });

      alert(`Successfully imported ${importedCount} words!`);
      console.log(`Words imported successfully: ${importedCount} words`);
    } catch (error) {
      console.error('Error importing words:', error);
      alert('Error importing words. Please make sure the file is a valid JSON file.');
    }

    event.target.value = '';
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
