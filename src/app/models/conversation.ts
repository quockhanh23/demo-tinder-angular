export interface Conversation {
  id: number;
  senderId: string;
  recipientId: string;
  status?: string;
}
