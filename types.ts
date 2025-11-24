export enum AppView {
  SMART_CHAT = 'SMART_CHAT',
  IMAGE_EDITOR = 'IMAGE_EDITOR',
  VIDEO_CREATOR = 'VIDEO_CREATOR',
  LIVE_VOICE = 'LIVE_VOICE',
  TEXT_TO_SPEECH = 'TEXT_TO_SPEECH'
}

// Minimal type definition for the aistudio global object
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}
