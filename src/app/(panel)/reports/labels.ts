// The reasons the app offers when reporting (same list as the backend).
export const REASONS = ['Harassment or bullying', 'Spam or scam', 'Inappropriate content', 'Impersonation', 'Underage user concern', 'Other'];

export const WHERE: Record<'chat' | 'call' | 'room' | 'settings', string> = {
  chat: 'In chat',
  call: 'In a call',
  room: 'In a voice room',
  settings: 'From app Settings',
};
