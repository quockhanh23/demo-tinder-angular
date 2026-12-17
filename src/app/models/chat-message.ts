export interface ChatMessage {
  id?: number;
  content?: string;
  idConversation?: number;
  senderId?: number;
  status?: string;      // SENT / SEEN
  createdAt?: string;
}
